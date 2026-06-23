'use server'

import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { cookies } from 'next/headers'

export type Provider = 'anthropic' | 'gemini' | 'openai' | 'openrouter'

export interface Recipe {
  name: string
  matchRate: number
  missingIngredients: string[]
  instructions: string[]
}

// ── Key management ──────────────────────────────────────────

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  maxAge: 60 * 60 * 24 * 90,
  path: '/',
}

const COOKIE_NAME: Record<Provider, string> = {
  anthropic:  'anthropic_api_key',
  gemini:     'gemini_api_key',
  openai:     'openai_api_key',
  openrouter: 'openrouter_api_key',
}

const ENV_NAME: Record<Provider, string> = {
  anthropic:  'ANTHROPIC_API_KEY',
  gemini:     'GOOGLE_API_KEY',
  openai:     'OPENAI_API_KEY',
  openrouter: 'OPENROUTER_API_KEY',
}

export async function saveApiKeys(keys: Partial<Record<Provider, string>>) {
  const jar = await cookies()
  for (const [p, key] of Object.entries(keys) as [Provider, string][]) {
    if (key?.trim()) jar.set(COOKIE_NAME[p], key.trim(), COOKIE_OPTS)
  }
}

export async function deleteApiKey(provider: Provider) {
  const jar = await cookies()
  jar.delete(COOKIE_NAME[provider])
}

export async function getKeyStatus(): Promise<Record<Provider, boolean>> {
  const jar = await cookies()
  return {
    anthropic:  !!(jar.get(COOKIE_NAME.anthropic)?.value  || process.env[ENV_NAME.anthropic]),
    gemini:     !!(jar.get(COOKIE_NAME.gemini)?.value     || process.env[ENV_NAME.gemini]),
    openai:     !!(jar.get(COOKIE_NAME.openai)?.value     || process.env[ENV_NAME.openai]),
    openrouter: !!(jar.get(COOKIE_NAME.openrouter)?.value || process.env[ENV_NAME.openrouter]),
  }
}

// Anthropic → Gemini → OpenAI → OpenRouter 순 자동 선택
async function getActiveProvider(): Promise<Provider> {
  const status = await getKeyStatus()
  if (status.anthropic)  return 'anthropic'
  if (status.gemini)     return 'gemini'
  if (status.openai)     return 'openai'
  if (status.openrouter) return 'openrouter'
  throw new Error('API 키를 먼저 설정해주세요. 우측 상단 ⚙️를 눌러 입력하세요.')
}

// ── Client factories ────────────────────────────────────────

async function resolveKey(provider: Provider): Promise<string> {
  const jar = await cookies()
  const key = jar.get(COOKIE_NAME[provider])?.value || process.env[ENV_NAME[provider]]
  if (!key) throw new Error(`${provider} API 키가 없어요.`)
  return key
}

async function anthropicClient() {
  return new Anthropic({ apiKey: await resolveKey('anthropic') })
}

async function openaiClient() {
  return new OpenAI({ apiKey: await resolveKey('openai') })
}

async function geminiClient() {
  return new GoogleGenerativeAI(await resolveKey('gemini'))
}

async function openrouterClient() {
  return new OpenAI({
    apiKey: await resolveKey('openrouter'),
    baseURL: 'https://openrouter.ai/api/v1',
  })
}

// ── Helpers ─────────────────────────────────────────────────

function parseJsonArray<T>(text: string): T[] {
  const match = text.match(/\[[\s\S]*\]/)
  try { return match ? JSON.parse(match[0]) : [] } catch { return [] }
}

const INGREDIENT_PROMPT =
  '이 냉장고/음식 사진에서 보이는 식재료를 모두 한국어로 나열하세요. ' +
  '다른 설명 없이 JSON 배열만 반환하세요.\n예: ["계란", "우유", "당근", "김치", "두부"]'

function recipePrompt(ingredients: string[]) {
  return `보유 재료: ${ingredients.join(', ')}

이 재료들로 만들 수 있는 한국 가정식 레시피 3가지를 추천하세요.
일치율은 해당 요리에 필요한 전체 재료 중 보유한 재료의 비율(%)입니다.
일치율 높은 순으로 정렬하고, 다른 설명 없이 아래 JSON 배열만 반환하세요:

[
  {
    "name": "요리 이름",
    "matchRate": 90,
    "missingIngredients": ["부족한 재료1"],
    "instructions": ["1. 첫 번째 단계", "2. 두 번째 단계", "3. 세 번째 단계", "4. 네 번째 단계"]
  }
]`
}

// ── AI calls ─────────────────────────────────────────────────

async function doScan(base64: string, mediaType: string, provider: Provider): Promise<string[]> {
  if (provider === 'openai') {
    const client = await openaiClient()
    const res = await client.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 1024,
      messages: [{
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: `data:${mediaType};base64,${base64}` } },
          { type: 'text', text: INGREDIENT_PROMPT },
        ],
      }],
    })
    return parseJsonArray<string>(res.choices[0]?.message?.content ?? '[]')
  }
  if (provider === 'openrouter') {
    const client = await openrouterClient()
    const res = await client.chat.completions.create({
      model: 'openai/gpt-4o',
      max_tokens: 1024,
      messages: [{
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: `data:${mediaType};base64,${base64}` } },
          { type: 'text', text: INGREDIENT_PROMPT },
        ],
      }],
    })
    return parseJsonArray<string>(res.choices[0]?.message?.content ?? '[]')
  }
  if (provider === 'gemini') {
    const client = await geminiClient()
    const model = client.getGenerativeModel({ model: 'gemini-2.5-pro' })
    const res = await model.generateContent([
      { inlineData: { data: base64, mimeType: mediaType } },
      INGREDIENT_PROMPT,
    ])
    return parseJsonArray<string>(res.response.text())
  }
  const client = await anthropicClient()
  const res = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    messages: [{
      role: 'user',
      content: [
        {
          type: 'image',
          source: {
            type: 'base64',
            media_type: mediaType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
            data: base64,
          },
        },
        { type: 'text', text: INGREDIENT_PROMPT },
      ],
    }],
  })
  const text = res.content[0].type === 'text' ? res.content[0].text : '[]'
  return parseJsonArray<string>(text)
}

async function doRecipes(ingredients: string[], provider: Provider): Promise<Recipe[]> {
  if (provider === 'openai') {
    const client = await openaiClient()
    const res = await client.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 2048,
      messages: [{ role: 'user', content: recipePrompt(ingredients) }],
    })
    return parseJsonArray<Recipe>(res.choices[0]?.message?.content ?? '[]')
  }
  if (provider === 'openrouter') {
    const client = await openrouterClient()
    const res = await client.chat.completions.create({
      model: 'openai/gpt-4o',
      max_tokens: 2048,
      messages: [{ role: 'user', content: recipePrompt(ingredients) }],
    })
    return parseJsonArray<Recipe>(res.choices[0]?.message?.content ?? '[]')
  }
  if (provider === 'gemini') {
    const client = await geminiClient()
    const model = client.getGenerativeModel({ model: 'gemini-2.5-pro' })
    const res = await model.generateContent(recipePrompt(ingredients))
    return parseJsonArray<Recipe>(res.response.text())
  }
  const client = await anthropicClient()
  const res = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2048,
    messages: [{ role: 'user', content: recipePrompt(ingredients) }],
  })
  const text = res.content[0].type === 'text' ? res.content[0].text : '[]'
  return parseJsonArray<Recipe>(text)
}

// ── Visit counter ────────────────────────────────────────────

interface VisitStore { total: number; todayCount: number; todayDate: string }
const g = globalThis as typeof globalThis & { _visits?: VisitStore }

function visitStore(): VisitStore {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })
  if (!g._visits) g._visits = { total: 0, todayCount: 0, todayDate: today }
  if (g._visits.todayDate !== today) { g._visits.todayDate = today; g._visits.todayCount = 0 }
  return g._visits
}

export async function recordVisit(): Promise<{ today: number; total: number }> {
  const s = visitStore(); s.total++; s.todayCount++
  return { today: s.todayCount, total: s.total }
}

export async function getVisits(): Promise<{ today: number; total: number }> {
  const s = visitStore()
  return { today: s.todayCount, total: s.total }
}

// ── Active provider label ─────────────────────────────────────

const PROVIDER_LABEL: Record<Provider, string> = {
  anthropic: 'Claude', gemini: 'Gemini', openai: 'GPT-4o', openrouter: 'OpenRouter',
}

export async function getActiveProviderLabel(): Promise<string | null> {
  try {
    const p = await getActiveProvider()
    return PROVIDER_LABEL[p]
  } catch { return null }
}

// ── Public Server Actions ────────────────────────────────────

export async function scanIngredients(formData: FormData): Promise<string[]> {
  const provider = await getActiveProvider()
  const file = formData.get('image') as File
  const bytes = await file.arrayBuffer()
  const base64 = Buffer.from(bytes).toString('base64')
  return doScan(base64, file.type, provider)
}

export async function getRecipes(ingredients: string[]): Promise<Recipe[]> {
  const provider = await getActiveProvider()
  return doRecipes(ingredients, provider)
}
