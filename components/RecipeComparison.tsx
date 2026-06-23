import RecipeCard from './RecipeCard'
import { Recipe } from '@/app/actions'

interface Props {
  anthropicRecipes: Recipe[]
  openaiRecipes: Recipe[]
}

const PROVIDERS = [
  {
    key: 'anthropic' as const,
    label: 'Claude',
    sub: 'Anthropic',
    dot: 'bg-orange-400',
    badge: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  {
    key: 'openai' as const,
    label: 'GPT-4o',
    sub: 'OpenAI',
    dot: 'bg-green-500',
    badge: 'bg-green-50 text-green-700 border-green-200',
  },
]

export default function RecipeComparison({ anthropicRecipes, openaiRecipes }: Props) {
  const data = { anthropic: anthropicRecipes, openai: openaiRecipes }

  return (
    <div className="space-y-8">
      {PROVIDERS.map((p) => (
        <section key={p.key}>
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border mb-3 ${p.badge}`}>
            <span className={`w-2 h-2 rounded-full ${p.dot}`} />
            {p.label}
            <span className="opacity-60 font-normal">{p.sub}</span>
          </div>
          {data[p.key].length === 0 ? (
            <p className="text-sm text-gray-400 px-1">결과를 불러오지 못했어요.</p>
          ) : (
            data[p.key].map((recipe, i) => (
              <RecipeCard key={i} recipe={recipe} rank={i + 1} />
            ))
          )}
        </section>
      ))}
    </div>
  )
}
