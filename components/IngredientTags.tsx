'use client'

import { useState, KeyboardEvent } from 'react'

interface Props {
  ingredients: string[]
  onChange: (ingredients: string[]) => void
  onConfirm: () => void
  imagePreview: string | null
}

export default function IngredientTags({ ingredients, onChange, onConfirm, imagePreview }: Props) {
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
    if (e.key === 'Enter') { e.preventDefault(); add() }
  }

  return (
    <div className="fade-in space-y-3">
      {imagePreview && (
        <div className="rounded-2xl overflow-hidden shadow-sm h-36">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imagePreview} alt="업로드 이미지" className="w-full h-full object-cover" />
        </div>
      )}

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold text-gray-700">인식된 재료</p>
          <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-2.5 py-1 rounded-full">
            {ingredients.length}개
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 min-h-[52px] mb-3">
          {ingredients.length === 0 && (
            <p className="text-gray-300 text-sm self-center w-full text-center">재료가 없어요</p>
          )}
          {ingredients.map((ing, i) => (
            <button
              key={`${ing}-${i}`}
              onClick={() => remove(i)}
              className="group flex items-center gap-1 bg-emerald-50 border border-emerald-100 text-emerald-800 px-3 py-1.5 rounded-full text-sm active:scale-95 hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-all"
            >
              {ing}
              <span className="text-emerald-300 group-hover:text-red-400 text-xs leading-none">✕</span>
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="재료 추가..."
            className="flex-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-100"
          />
          <button
            onClick={add}
            className="bg-emerald-50 text-emerald-700 px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-emerald-100 active:scale-95 transition-all"
          >추가</button>
        </div>
      </div>

      <p className="text-xs text-gray-400 text-center">태그를 탭하면 삭제돼요</p>

      <button
        onClick={onConfirm}
        disabled={ingredients.length === 0}
        className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-semibold text-base hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
      >
        레시피 추천받기
      </button>
    </div>
  )
}
