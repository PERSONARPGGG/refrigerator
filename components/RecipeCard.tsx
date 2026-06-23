'use client'

import { useState } from 'react'
import { Recipe } from '@/app/actions'

interface Props {
  recipe: Recipe
  rank: number
}

const RANK_EMOJI = ['🥇', '🥈', '🥉']

function matchRateStyle(rate: number) {
  if (rate >= 80) return 'bg-emerald-100 text-emerald-700'
  if (rate >= 60) return 'bg-amber-100 text-amber-700'
  return 'bg-orange-100 text-orange-700'
}

function matchRateBar(rate: number) {
  if (rate >= 80) return 'bg-emerald-400'
  if (rate >= 60) return 'bg-amber-400'
  return 'bg-orange-400'
}

export default function RecipeCard({ recipe, rank }: Props) {
  const [open, setOpen] = useState(rank === 1)

  return (
    <div className="bg-white rounded-2xl shadow-sm mb-4 overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-5 text-left hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl">{RANK_EMOJI[rank - 1] ?? '🍽️'}</span>
          <div>
            <h3 className="font-semibold text-gray-800">{recipe.name}</h3>
            {recipe.missingIngredients.length > 0 ? (
              <p className="text-xs text-gray-400 mt-0.5">
                필요: <span className="text-orange-500">{recipe.missingIngredients.join(', ')}</span>
              </p>
            ) : (
              <p className="text-xs text-emerald-500 mt-0.5">지금 바로 만들 수 있어요!</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className={`px-3 py-1 rounded-full text-sm font-bold ${matchRateStyle(recipe.matchRate)}`}>
            {recipe.matchRate}%
          </span>
          <span className="text-gray-300 text-xs">{open ? '▲' : '▼'}</span>
        </div>
      </button>

      {/* match rate progress bar */}
      <div className="h-1 bg-gray-100 mx-5">
        <div
          className={`h-full rounded-full transition-all duration-500 ${matchRateBar(recipe.matchRate)}`}
          style={{ width: `${recipe.matchRate}%` }}
        />
      </div>

      {open && (
        <div className="px-5 pb-5 pt-4">
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">조리 방법</h4>
          <ol className="space-y-2">
            {recipe.instructions.map((step, i) => (
              <li key={i} className="text-sm text-gray-700 leading-relaxed flex gap-2">
                <span className="text-emerald-500 shrink-0 font-medium">{i + 1}.</span>
                <span>{step.replace(/^\d+\.\s*/, '')}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}
