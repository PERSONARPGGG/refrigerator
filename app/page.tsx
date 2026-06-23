'use client'

import { useState, useEffect } from 'react'
import ImageUpload from '@/components/ImageUpload'
import IngredientTags from '@/components/IngredientTags'
import RecipeCard from '@/components/RecipeCard'
import RecipeComparison from '@/components/RecipeComparison'
import ProviderToggle, { ProviderMode } from '@/components/ProviderToggle'
import SettingsModal from '@/components/SettingsModal'
import {
  scanIngredients,
  scanIngredientsCompare,
  getRecipes,
  getRecipesCompare,
  getKeyStatus,
  Recipe,
} from './actions'

type Step = 'upload' | 'scanning' | 'ingredients' | 'loading' | 'recipes'

const STEPS = ['사진 업로드', '재료 확인', '레시피 추천']
const stepIndex: Record<Step, number> = {
  upload: 0, scanning: 0, ingredients: 1, loading: 2, recipes: 2,
}

const PROVIDER_BADGE: Record<ProviderMode, { label: string; cls: string }> = {
  anthropic: { label: 'Claude',   cls: 'bg-orange-100 text-orange-700' },
  openai:    { label: 'GPT-4o',   cls: 'bg-green-100 text-green-700'   },
  compare:   { label: '비교 모드', cls: 'bg-blue-100 text-blue-700'    },
}

export default function Home() {
  const [providerMode, setProviderMode]     = useState<ProviderMode>('anthropic')
  const [step, setStep]                     = useState<Step>('upload')
  const [imagePreview, setImagePreview]     = useState<string | null>(null)
  const [ingredients, setIngredients]       = useState<string[]>([])
  const [recipes, setRecipes]               = useState<Recipe[]>([])
  const [compareRecipes, setCompareRecipes] = useState<{ anthropic: Recipe[]; openai: Recipe[] } | null>(null)
  const [scanSummary, setScanSummary]       = useState<{ anthropic: number; openai: number } | null>(null)
  const [error, setError]                   = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen]     = useState(false)
  const [keyStatus, setKeyStatus]           = useState({ hasAnthropic: false, hasOpenai: false })

  useEffect(() => {
    getKeyStatus().then(setKeyStatus)
  }, [])

  const requiredKeyMissing = () => {
    if (providerMode === 'anthropic') return !keyStatus.hasAnthropic
    if (providerMode === 'openai')    return !keyStatus.hasOpenai
    return !keyStatus.hasAnthropic || !keyStatus.hasOpenai
  }

  const handleImageSelect = async (file: File, preview: string) => {
    if (requiredKeyMissing()) {
      setError('API 키를 먼저 설정해주세요.')
      setSettingsOpen(true)
      return
    }
    setImagePreview(preview)
    setStep('scanning')
    setError(null)
    try {
      const formData = new FormData()
      formData.append('image', file)

      if (providerMode === 'compare') {
        const { anthropic, openai } = await scanIngredientsCompare(formData)
        const merged = Array.from(new Set([...anthropic, ...openai]))
        setScanSummary({ anthropic: anthropic.length, openai: openai.length })
        setIngredients(merged)
      } else {
        const detected = await scanIngredients(formData, providerMode)
        setScanSummary(null)
        setIngredients(detected)
      }
      setStep('ingredients')
    } catch (e) {
      setError(e instanceof Error ? e.message : '재료 인식에 실패했어요.')
      setStep('upload')
    }
  }

  const handleGetRecipes = async () => {
    setStep('loading')
    setError(null)
    try {
      if (providerMode === 'compare') {
        const result = await getRecipesCompare(ingredients)
        setCompareRecipes(result)
        setRecipes([])
      } else {
        const result = await getRecipes(ingredients, providerMode)
        setRecipes(result)
        setCompareRecipes(null)
      }
      setStep('recipes')
    } catch (e) {
      setError(e instanceof Error ? e.message : '레시피 추천에 실패했어요.')
      setStep('ingredients')
    }
  }

  const reset = () => {
    setStep('upload')
    setImagePreview(null)
    setIngredients([])
    setRecipes([])
    setCompareRecipes(null)
    setScanSummary(null)
    setError(null)
  }

  const current = stepIndex[step]
  const badge   = PROVIDER_BADGE[providerMode]
  const scanMessage = providerMode === 'compare'
    ? 'Claude & GPT-4o가 동시에 분석 중...'
    : undefined

  // Whether the selected provider is missing a key (for warning display)
  const missingKey = step === 'upload' && requiredKeyMissing()

  return (
    <main className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
      <div className="max-w-xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-emerald-800">냉장고 셰프</h1>
            <p className="text-gray-400 text-xs mt-0.5">사진 한 장으로 오늘의 레시피</p>
          </div>
          <button
            onClick={() => setSettingsOpen(true)}
            title="API 키 설정"
            className={`relative w-10 h-10 flex items-center justify-center rounded-xl transition-colors ${
              missingKey
                ? 'bg-amber-100 text-amber-600 hover:bg-amber-200'
                : 'bg-white text-gray-500 hover:bg-gray-100 shadow-sm'
            }`}
          >
            ⚙️
            {/* dot indicator: amber = key missing, green = all set */}
            <span className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${
              missingKey ? 'bg-amber-400' : 'bg-emerald-400'
            }`} />
          </button>
        </div>

        {/* Provider toggle — only on upload step */}
        {step === 'upload' && (
          <div className="mb-4">
            <p className="text-xs text-gray-400 text-center mb-2">AI 모델 선택</p>
            <ProviderToggle
              value={providerMode}
              onChange={setProviderMode}
              keyStatus={keyStatus}
            />
            {missingKey && (
              <button
                onClick={() => setSettingsOpen(true)}
                className="w-full mt-2 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg py-2 hover:bg-amber-100 transition-colors"
              >
                ⚠️ 선택한 모드에 필요한 API 키가 없어요 — 설정하기
              </button>
            )}
          </div>
        )}

        {/* Provider badge — on other steps */}
        {step !== 'upload' && (
          <div className="flex justify-center mb-4">
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${badge.cls}`}>
              {badge.label}
            </span>
          </div>
        )}

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {STEPS.map((label, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${
                i === current ? 'text-emerald-700' : i < current ? 'text-emerald-500' : 'text-gray-300'
              }`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  i === current ? 'bg-emerald-600 text-white'      :
                  i < current   ? 'bg-emerald-200 text-emerald-700' :
                                  'bg-gray-200 text-gray-400'
                }`}>
                  {i < current ? '✓' : i + 1}
                </div>
                <span className="hidden sm:inline">{label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`w-8 h-0.5 transition-colors ${i < current ? 'bg-emerald-400' : 'bg-gray-200'}`} />
              )}
            </div>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl mb-6 text-sm text-center">
            {error}
          </div>
        )}

        {/* Step content */}
        {(step === 'upload' || step === 'scanning') && (
          <ImageUpload
            onImageSelect={handleImageSelect}
            isScanning={step === 'scanning'}
            scanMessage={scanMessage}
          />
        )}

        {step === 'ingredients' && (
          <IngredientTags
            ingredients={ingredients}
            onChange={setIngredients}
            onConfirm={handleGetRecipes}
            imagePreview={imagePreview}
            scanSummary={scanSummary}
          />
        )}

        {step === 'loading' && (
          <div className="text-center py-20">
            <div className="text-6xl mb-4 animate-bounce">🍳</div>
            <p className="text-xl font-semibold text-emerald-700">
              {providerMode === 'compare' ? '두 AI가 레시피를 찾는 중...' : '레시피를 찾고 있어요...'}
            </p>
            <p className="text-gray-400 mt-2 text-sm">
              {providerMode === 'compare'
                ? 'Claude와 GPT-4o의 추천을 동시에 받고 있어요'
                : 'AI가 딱 맞는 요리를 고르는 중이에요'}
            </p>
          </div>
        )}

        {step === 'recipes' && (
          <div>
            <p className="text-center text-gray-500 text-sm mb-6">
              {compareRecipes ? '두 AI의 레시피 추천을 비교해보세요' : '재료 일치율 높은 순으로 추천했어요'}
            </p>
            {compareRecipes ? (
              <RecipeComparison
                anthropicRecipes={compareRecipes.anthropic}
                openaiRecipes={compareRecipes.openai}
              />
            ) : (
              recipes.map((recipe, i) => <RecipeCard key={i} recipe={recipe} rank={i + 1} />)
            )}
            <button
              onClick={reset}
              className="w-full mt-6 border-2 border-emerald-300 text-emerald-700 py-3 rounded-2xl font-medium hover:bg-emerald-50 transition-colors"
            >
              다시 시작하기
            </button>
          </div>
        )}

      </div>

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onStatusChange={setKeyStatus}
      />
    </main>
  )
}
