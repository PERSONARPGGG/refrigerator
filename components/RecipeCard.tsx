'use client'

import { useState } from 'react'
import { Recipe } from '@/app/actions'

interface Props { recipe: Recipe; rank: number }

const RANK_BADGE = ['1st', '2nd', '3rd']
const RANK_COLOR = [
  'bg-amber-100 text-amber-700',
  'bg-gray-100 text-gray-600',
  'bg-orange-50 text-orange-600',
]

function matchColor(rate: number) {
  if (rate >= 80) return { badge: 'bg-emerald-100 text-emerald-700', bar: 'bg-emerald-400' }
  if (rate >= 60) return { badge: 'bg-amber-100 text-amber-700',   bar: 'bg-amber-400'   }
  return              { badge: 'bg-orange-100 text-orange-700',  bar: 'bg-orange-400'  }
}

export default function RecipeCard({ recipe, rank }: Props) {
  const [open, setOpen]       = useState(rank === 1)
  const [copied, setCopied]   = useState(false)
  const color = matchColor(recipe.matchRate)

  const handleShare = async () => {
    const missing = recipe.missingIngredients.length > 0
      ? `\n부족한 재료: ${recipe.missingIngredients.join(', ')}`
      : ''
    const text = `🍳 ${recipe.name} (일치율 ${recipe.matchRate}%)${missing}\n\n조리 방법:\n${recipe.instructions.join('\n')}\n\n냉장고 셰프 앱으로 추천받았어요`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard not available (older mobile browser)
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm mb-3 overflow-hidden border border-gray-100 fade-in">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 p-4 text-left active:bg-gray-50 transition-colors"
      >
        {/* Rank badge */}
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full shrink-0 ${RANK_COLOR[rank - 1] ?? 'bg-gray-100 text-gray-500'}`}>
          {RANK_BADGE[rank - 1] ?? `#${rank}`}
        </span>

        {/* Recipe info */}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-800 truncate">{recipe.name}</p>
          {recipe.missingIngredients.length > 0 ? (
            <p className="text-xs text-gray-400 mt-0.5 truncate">
              부족: <span className="text-orange-500">{recipe.missingIngredients.join(', ')}</span>
            </p>
          ) : (
            <p className="text-xs text-emerald-500 mt-0.5">지금 바로 만들 수 있어요!</p>
          )}
        </div>

        {/* Match rate */}
        <span className={`shrink-0 text-sm font-bold px-2.5 py-1 rounded-full ${color.badge}`}>
          {recipe.matchRate}%
        </span>

        <span className="text-gray-300 text-xs shrink-0">{open ? '▲' : '▼'}</span>
      </button>

      {/* Progress bar */}
      <div className="h-0.5 bg-gray-100 mx-4">
        <div className={`h-full rounded-full transition-all duration-700 ${color.bar}`}
          style={{ width: `${recipe.matchRate}%` }} />
      </div>

      {open && (
        <div className="px-4 pb-4 pt-3">
          <ol className="space-y-2">
            {recipe.instructions.map((step, i) => (
              <li key={i} className="text-sm text-gray-700 leading-relaxed flex gap-2.5">
                <span className="text-emerald-500 shrink-0 font-semibold tabular-nums">{i + 1}.</span>
                <span>{step.replace(/^\d+\.\s*/, '')}</span>
              </li>
            ))}
          </ol>

          <button
            onClick={handleShare}
            className="mt-4 w-full flex items-center justify-center gap-2 border border-gray-200 text-gray-500 py-2.5 rounded-xl text-sm hover:bg-gray-50 active:scale-[0.98] transition-all"
          >
            {copied ? (
              <><span className="text-emerald-500">✓</span> 클립보드에 복사됐어요</>
            ) : (
              <><span>📋</span> 레시피 공유</>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
