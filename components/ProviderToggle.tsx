'use client'

export type ProviderMode = 'anthropic' | 'openai' | 'compare'

interface KeyStatus {
  hasAnthropic: boolean
  hasOpenai: boolean
}

interface Option {
  value: ProviderMode
  label: string
  sub: string
  dot: string
  needsKey: (ks: KeyStatus) => boolean
}

const OPTIONS: Option[] = [
  {
    value: 'anthropic',
    label: 'Claude',
    sub: 'Anthropic',
    dot: 'bg-orange-400',
    needsKey: (ks) => !ks.hasAnthropic,
  },
  {
    value: 'openai',
    label: 'GPT-4o',
    sub: 'OpenAI',
    dot: 'bg-green-500',
    needsKey: (ks) => !ks.hasOpenai,
  },
  {
    value: 'compare',
    label: '비교',
    sub: '동시 실행',
    dot: 'bg-blue-400',
    needsKey: (ks) => !ks.hasAnthropic || !ks.hasOpenai,
  },
]

const ACTIVE: Record<ProviderMode, string> = {
  anthropic: 'bg-white text-orange-700 shadow-sm',
  openai:    'bg-white text-green-700 shadow-sm',
  compare:   'bg-white text-blue-700 shadow-sm',
}

interface Props {
  value: ProviderMode
  onChange: (mode: ProviderMode) => void
  disabled?: boolean
  keyStatus?: KeyStatus
}

export default function ProviderToggle({ value, onChange, disabled, keyStatus }: Props) {
  return (
    <div className="flex gap-1 p-1 bg-gray-100 rounded-xl">
      {OPTIONS.map((opt) => {
        const isActive   = value === opt.value
        const missingKey = keyStatus ? opt.needsKey(keyStatus) : false
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            disabled={disabled}
            className={`relative flex-1 flex flex-col items-center py-2 px-1 rounded-lg text-xs font-medium transition-all disabled:opacity-40 ${
              isActive ? ACTIVE[opt.value] : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            {/* missing key badge */}
            {missingKey && !disabled && (
              <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-400" />
            )}
            <span className="flex items-center gap-1 font-semibold">
              <span className={`w-1.5 h-1.5 rounded-full transition-opacity ${opt.dot} ${isActive ? 'opacity-100' : 'opacity-0'}`} />
              {opt.label}
            </span>
            <span className={`text-[10px] mt-0.5 transition-opacity ${isActive ? 'opacity-60' : 'opacity-0'}`}>
              {opt.sub}
            </span>
          </button>
        )
      })}
    </div>
  )
}
