'use client'

import { useState, KeyboardEvent } from 'react'

interface ScanSummary {
  anthropic: number
  openai: number
}

interface Props {
  ingredients: string[]
  onChange: (ingredients: string[]) => void
  onConfirm: () => void
  imagePreview: string | null
  scanSummary?: ScanSummary | null
}

export default function IngredientTags({
  ingredients,
  onChange,
  onConfirm,
  imagePreview,
  scanSummary,
}: Props) {
  const [input, setInput] = useState('')

  const remove = (index: number) => onChange(ingredients.filter((_, i) => i !== index))

  const add = () => {
    const trimmed = input.trim()
    if (trimmed && !ingredients.includes(trimmed)) {
      onChange([...ingredients, trimmed])
      setInput('')
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') add()
  }

  return (
    <div className="space-y-4">
      {imagePreview && (
        <div className="rounded-xl overflow-hidden shadow-md">
          {/* data URL from user device — Next.js <Image> doesn't support data: URLs */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imagePreview} alt="냉장고 사진" className="w-full max-h-48 object-cover" />
        </div>
      )}

      <div className="bg-white rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="font-semibold text-gray-800">인식된 재료</h2>
            <p className="text-xs text-gray-400 mt-0.5">태그를 탭하면 삭제돼요</p>
          </div>
          <span className="bg-emerald-100 text-emerald-700 text-sm font-semibold px-3 py-1 rounded-full">
            {ingredients.length}개
          </span>
        </div>

        {/* compare mode scan summary */}
        {scanSummary && (
          <div className="flex items-center gap-3 text-xs mb-3 pb-3 border-b border-gray-100">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-orange-400 inline-block" />
              <span className="text-gray-500">Claude {scanSummary.anthropic}개</span>
            </span>
            <span className="text-gray-300">+</span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
              <span className="text-gray-500">GPT-4o {scanSummary.openai}개</span>
            </span>
            <span className="text-gray-300">→</span>
            <span className="text-emerald-600 font-medium">병합 {ingredients.length}개</span>
          </div>
        )}

        <div className="flex flex-wrap gap-2 min-h-[56px] mb-4">
          {ingredients.length === 0 && (
            <p className="text-gray-300 text-sm self-center">재료를 추가해주세요</p>
          )}
          {ingredients.map((ing, i) => (
            <button
              key={`${ing}-${i}`}
              onClick={() => remove(i)}
              className="group flex items-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1.5 rounded-full text-sm font-medium hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-colors"
            >
              {ing}
              <span className="text-emerald-300 group-hover:text-red-400 transition-colors font-bold text-xs">✕</span>
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="재료 직접 추가..."
            className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-100"
          />
          <button
            onClick={add}
            className="bg-emerald-100 text-emerald-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-emerald-200 transition-colors"
          >
            추가
          </button>
        </div>
      </div>

      <button
        onClick={onConfirm}
        disabled={ingredients.length === 0}
        className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-semibold text-lg hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
      >
        레시피 추천받기 🍳
      </button>
    </div>
  )
}
