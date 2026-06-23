'use client'

import { useState, useEffect } from 'react'
import ImageUpload from '@/components/ImageUpload'
import IngredientTags from '@/components/IngredientTags'
import RecipeCard from '@/components/RecipeCard'
import SettingsModal from '@/components/SettingsModal'
import { scanIngredients, getRecipes, getKeyStatus, Provider, Recipe } from './actions'

type Step = 'upload' | 'scanning' | 'ingredients' | 'loading' | 'recipes'

const STEPS = ['사진 업로드', '재료 확인', '레시피 추천']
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

  useEffect(() => {
    getKeyStatus().then((s) => setHasKey(Object.values(s).some(Boolean)))
  }, [])

  const handleStatusChange = (s: Record<Provider, boolean>) =>
    setHasKey(Object.values(s).some(Boolean))

  const handleImageSelect = async (file: File, preview: string) => {
    if (!hasKey) { setSettingsOpen(true); return }
    setImagePreview(preview)
    setStep('scanning')
    setError(null)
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
    <main className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
      <div className="max-w-xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-emerald-800">냉장고 셰프</h1>
            <p className="text-gray-400 text-xs mt-0.5">사진 한 장으로 오늘의 레시피</p>
          </div>
          <button
            onClick={() => setSettingsOpen(true)}
            title="API 키 설정"
            className="relative w-10 h-10 flex items-center justify-center rounded-xl bg-white shadow-sm text-gray-500 hover:bg-gray-50 transition-colors"
          >
            ⚙️
            <span className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${hasKey ? 'bg-emerald-400' : 'bg-amber-400'}`} />
          </button>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {STEPS.map((label, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${
                i === current ? 'text-emerald-700' : i < current ? 'text-emerald-500' : 'text-gray-300'
              }`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  i === current ? 'bg-emerald-600 text-white' :
                  i < current   ? 'bg-emerald-200 text-emerald-700' :
                                  'bg-gray-200 text-gray-400'
                }`}>
                  {i < current ? '✓' : i + 1}
                </div>
                <span className="hidden sm:inline">{label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`w-8 h-0.5 ${i < current ? 'bg-emerald-400' : 'bg-gray-200'}`} />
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

        {/* No key warning */}
        {!hasKey && step === 'upload' && (
          <button
            onClick={() => setSettingsOpen(true)}
            className="w-full mb-4 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl py-3 hover:bg-amber-100 transition-colors"
          >
            ⚠️ API 키가 없어요 — 눌러서 설정하세요
          </button>
        )}

        {(step === 'upload' || step === 'scanning') && (
          <ImageUpload
            onImageSelect={handleImageSelect}
            isScanning={step === 'scanning'}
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
          <div className="text-center py-20">
            <div className="text-6xl mb-4 animate-bounce">🍳</div>
            <p className="text-xl font-semibold text-emerald-700">레시피를 찾고 있어요...</p>
            <p className="text-gray-400 mt-2 text-sm">AI가 딱 맞는 요리를 고르는 중이에요</p>
          </div>
        )}

        {step === 'recipes' && (
          <div>
            <p className="text-center text-gray-500 text-sm mb-6">재료 일치율 높은 순으로 추천했어요</p>
            {recipes.map((recipe, i) => (
              <RecipeCard key={i} recipe={recipe} rank={i + 1} />
            ))}
            <button
              onClick={reset}
              className="w-full mt-6 border-2 border-emerald-300 text-emerald-700 py-3 rounded-2xl font-medium hover:bg-emerald-50 transition-colors"
            >
              다시 시작하기
            </button>
          </div>
        )}

      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onStatusChange={handleStatusChange}
      />
    </main>
  )
}
