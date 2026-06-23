'use server'

import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { cookies } from 'next/headers'

export type Provider = 'anthropic' | 'openai'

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

export async function saveApiKeys(keys: { anthropic?: string; openai?: string }) {
  const jar = await cookies()
  if (keys.anthropic?.trim()) jar.set('anthropic_api_key', keys.anthropic.trim(), COOKIE_OPTS)
  if (keys.openai?.trim())    jar.set('openai_api_key',    keys.openai.trim(),    COOKIE_OPTS)
}

export async function deleteApiKey(provider: Provider) {
  const jar = await cookies()
  jar.delete(provider === 'anthropic' ? 'anthropic_api_key' : 'openai_api_key')
}

export async function getKeyStatus(): Promise<{ hasAnthropic: boolean; hasOpenai: boolean }> {
  const jar = await cookies()
  return {
    hasAnthropic: !!(jar.get('anthropic_api_key')?.value || process.env.ANTHROPIC_API_KEY),
    hasOpenai:    !!(jar.get('openai_api_key')?.value    || process.env.OPENAI_API_KEY),
  }
}

// 설정된 키 기준 자동 선택 — Anthropic 우선, 없으면 OpenAI
async function getActiveProvider(): Promise<Provider> {
  const jar = await cookies()
  const hasAnthropic = !!(jar.get('anthropic_api_key')?.value || process.env.ANTHROPIC_API_KEY)
  const hasOpenai    = !!(jar.get('openai_api_key')?.value    || process.env.OPENAI_API_KEY)
  if (hasAnthropic) return 'anthropic'
  if (hasOpenai)    return 'openai'
  throw new Error('API 키를 먼저 설정해주세요. 우측 상단 ⚙️를 눌러 입력하세요.')
}

// ── Client factories ────────────────────────────────────────

async function anthropicClient() {
  const jar = await cookies()
  const apiKey = jar.get('anthropic_api_key')?.value || process.env.ANTHROPIC_API_KEY
  if (!apiKey) throw new Error('Anthropic API 키가 없어요.')
  return new Anthropic({ apiKey })
}

async function openaiClient() {
  const jar = await cookies()
  const apiKey = jar.get('openai_api_key')?.value || process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OpenAI API 키가 없어요.')
  return new OpenAI({ apiKey })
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
  const client = await anthropicClient()
  const res = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2048,
    messages: [{ role: 'user', content: recipePrompt(ingredients) }],
  })
  const text = res.content[0].type === 'text' ? res.content[0].text : '[]'
  return parseJsonArray<Recipe>(text)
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
