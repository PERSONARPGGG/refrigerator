'use client'

import { useState, useEffect } from 'react'
import ImageUpload from '@/components/ImageUpload'
import IngredientTags from '@/components/IngredientTags'
import RecipeCard from '@/components/RecipeCard'
import SettingsModal from '@/components/SettingsModal'
import {
  scanIngredients, getRecipes, getKeyStatus, getActiveProviderLabel,
  recordVisit, getVisits, Provider, Recipe,
} from './actions'

type Step = 'upload' | 'scanning' | 'ingredients' | 'loading' | 'recipes'

const STEPS = ['업로드', '재료 확인', '레시피']
const stepIndex: Record<Step, number> = {
  upload: 0, scanning: 0, ingredients: 1, loading: 2, recipes: 2,
}

export default function Home() {
  const [step, setStep]                 = useState<Step>('upload')
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [ingredients, setIngredients]   = useState<string[]>([])
  const [recipes, setRecipes]           = useState<Recipe[]>([])
  const [error, setError]               = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [hasKey, setHasKey]             = useState(false)
  const [providerLabel, setProviderLabel] = useState<string | null>(null)
  const [visits, setVisits]             = useState<{ today: number; total: number } | null>(null)

  useEffect(() => {
    getKeyStatus().then((s) => setHasKey(Object.values(s).some(Boolean)))
    // count visit once per session
    if (!sessionStorage.getItem('_visited')) {
      sessionStorage.setItem('_visited', '1')
      recordVisit().then(setVisits)
    } else {
      getVisits().then(setVisits)
    }
  }, [])

  const handleStatusChange = (s: Record<Provider, boolean>) =>
    setHasKey(Object.values(s).some(Boolean))

  const handleImageSelect = async (file: File, preview: string) => {
    if (!hasKey) { setSettingsOpen(true); return }
    setImagePreview(preview)
    setStep('scanning')
    setError(null)
    getActiveProviderLabel().then(setProviderLabel)
    try {
      const formData = new FormData()
      formData.append('image', file)
      setIngredients(await scanIngredients(formData))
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
      setRecipes(await getRecipes(ingredients))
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
    setError(null)
  }

  const current = stepIndex[step]

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-md mx-auto px-4 pt-6 pb-safe min-h-screen flex flex-col">

        {/* ── Header ── */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-gray-900">냉장고 셰프</h1>
            <p className="text-xs text-gray-400 mt-0.5">사진 한 장으로 오늘의 레시피</p>
          </div>
          <button
            onClick={() => setSettingsOpen(true)}
            className="relative w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-gray-200 text-gray-500 hover:bg-gray-50 active:scale-95 transition-all shadow-sm"
          >
            ⚙️
            <span className={`absolute top-1 right-1 w-2 h-2 rounded-full border-2 border-white ${hasKey ? 'bg-emerald-400' : 'bg-amber-400'}`} />
          </button>
        </div>

        {/* ── Step indicator ── */}
        <div className="flex items-center mb-6">
          {STEPS.map((label, i) => (
            <div key={i} className="flex items-center flex-1 last:flex-none">
              <div className="flex items-center gap-1.5">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  i === current ? 'bg-emerald-600 text-white' :
                  i < current   ? 'bg-emerald-200 text-emerald-700' :
                                  'bg-gray-200 text-gray-400'
                }`}>
                  {i < current ? '✓' : i + 1}
                </div>
                <span className={`text-xs font-medium transition-colors ${
                  i === current ? 'text-emerald-700' :
                  i < current   ? 'text-emerald-500' : 'text-gray-300'
                }`}>{label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-px mx-2 ${i < current ? 'bg-emerald-300' : 'bg-gray-200'}`} />
              )}
            </div>
          ))}
        </div>

        {/* ── Error ── */}
        {error && (
          <div className="bg-red-50 border border-red-100 text-red-600 px-4 py-3 rounded-xl mb-4 text-sm text-center fade-in">
            {error}
          </div>
        )}

        {/* ── No key warning ── */}
        {!hasKey && step === 'upload' && (
          <button
            onClick={() => setSettingsOpen(true)}
            className="w-full mb-4 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl py-3 hover:bg-amber-100 active:scale-[0.99] transition-all fade-in"
          >
            ⚠️ API 키가 없어요 — 탭해서 설정하세요
          </button>
        )}

        {/* ── Main content ── */}
        <div className="flex-1">
          {(step === 'upload' || step === 'scanning') && (
            <ImageUpload
              onImageSelect={handleImageSelect}
              isScanning={step === 'scanning'}
              providerLabel={providerLabel}
            />
          )}

          {step === 'ingredients' && (
            <IngredientTags
              ingredients={ingredients}
              onChange={setIngredients}
              onConfirm={handleGetRecipes}
              imagePreview={imagePreview}
            />
          )}

          {step === 'loading' && (
            <div className="fade-in flex flex-col items-center justify-center py-24 gap-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center text-3xl animate-pulse">
                🍳
              </div>
              <div className="text-center">
                <p className="text-lg font-semibold text-gray-800">레시피를 찾고 있어요...</p>
                {providerLabel && (
                  <p className="text-xs text-emerald-600 mt-1 font-medium">{providerLabel}가 요리를 고르는 중이에요</p>
                )}
              </div>
            </div>
          )}

          {step === 'recipes' && (
            <div className="fade-in">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-gray-500">일치율 높은 순으로 추천했어요</p>
                {providerLabel && (
                  <span className="text-xs bg-emerald-50 text-emerald-600 border border-emerald-100 px-2 py-1 rounded-full font-medium">
                    by {providerLabel}
                  </span>
                )}
              </div>
              {recipes.map((recipe, i) => (
                <RecipeCard key={i} recipe={recipe} rank={i + 1} />
              ))}
              <button
                onClick={reset}
                className="w-full mt-2 border border-gray-200 text-gray-600 py-3.5 rounded-2xl font-medium text-sm hover:bg-gray-100 active:scale-[0.98] transition-all"
              >
                다시 시작하기
              </button>
            </div>
          )}
        </div>

        {/* ── Footer: visit counter ── */}
        <div className="mt-8 mb-2 text-center">
          {visits ? (
            <p className="text-xs text-gray-300">
              오늘 방문 <span className="font-semibold text-gray-400">{visits.today.toLocaleString()}</span>회
              &nbsp;·&nbsp;
              총 <span className="font-semibold text-gray-400">{visits.total.toLocaleString()}</span>회
            </p>
          ) : (
            <p className="text-xs text-gray-200">방문 집계 중...</p>
          )}
        </div>

      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onStatusChange={handleStatusChange}
      />
    </main>
  )
}
