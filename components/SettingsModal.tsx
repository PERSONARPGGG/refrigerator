'use client'

import { useState, useEffect, useTransition } from 'react'
import { saveApiKeys, deleteApiKey, getKeyStatus } from '@/app/actions'

interface KeyStatus { hasAnthropic: boolean; hasOpenai: boolean }
interface Props {
  open: boolean
  onClose: () => void
  onStatusChange: (status: KeyStatus) => void
}

const PROVIDERS = [
  {
    key: 'anthropic' as const,
    label: 'Anthropic',
    model: 'Claude Sonnet',
    placeholder: 'sk-ant-...',
    dot: 'bg-orange-400',
    ring: 'focus:border-orange-300 focus:ring-orange-100',
    isSet: (s: KeyStatus) => s.hasAnthropic,
  },
  {
    key: 'openai' as const,
    label: 'OpenAI',
    model: 'GPT-4o',
    placeholder: 'sk-...',
    dot: 'bg-green-500',
    ring: 'focus:border-green-300 focus:ring-green-100',
    isSet: (s: KeyStatus) => s.hasOpenai,
  },
]

export default function SettingsModal({ open, onClose, onStatusChange }: Props) {
  const [values, setValues] = useState({ anthropic: '', openai: '' })
  const [status, setStatus] = useState<KeyStatus>({ hasAnthropic: false, hasOpenai: false })
  const [flash, setFlash]   = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    if (!open) return
    getKeyStatus().then((s) => { setStatus(s); onStatusChange(s) })
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = async () => {
    const next = await getKeyStatus()
    setStatus(next)
    onStatusChange(next)
  }

  const handleSave = () => {
    startTransition(async () => {
      await saveApiKeys({ anthropic: values.anthropic, openai: values.openai })
      await refresh()
      setValues({ anthropic: '', openai: '' })
      setFlash('저장됐어요!')
      setTimeout(() => setFlash(null), 2000)
    })
  }

  const handleDelete = (provider: 'anthropic' | 'openai') => {
    startTransition(async () => {
      await deleteApiKey(provider)
      await refresh()
    })
  }

  // 현재 사용될 모델 표시
  const activeLabel = status.hasAnthropic
    ? '현재 Claude (Anthropic) 사용 중'
    : status.hasOpenai
    ? '현재 GPT-4o (OpenAI) 사용 중'
    : null

  const canSave = !!(values.anthropic.trim() || values.openai.trim())

  if (!open) return null

  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">

        <div className="flex items-center justify-between mb-1">
          <h2 className="text-lg font-semibold text-gray-800">API 키 설정</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 transition-colors"
          >✕</button>
        </div>

        {/* 현재 활성 모델 */}
        {activeLabel ? (
          <div className="mt-3 mb-5 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-medium px-3 py-2 rounded-lg">
            ✓ {activeLabel}
          </div>
        ) : (
          <div className="mt-3 mb-5 bg-amber-50 border border-amber-100 text-amber-700 text-xs font-medium px-3 py-2 rounded-lg">
            ⚠️ API 키를 입력해야 앱을 사용할 수 있어요. 둘 중 하나만 있어도 돼요.
          </div>
        )}

        <div className="space-y-5">
          {PROVIDERS.map((p) => {
            const isSet = p.isSet(status)
            return (
              <div key={p.key}>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    <span className={`w-2 h-2 rounded-full ${p.dot}`} />
                    {p.label}
                    <span className="text-gray-400 font-normal text-xs">{p.model}</span>
                  </label>
                  {isSet ? (
                    <button
                      onClick={() => handleDelete(p.key)}
                      disabled={isPending}
                      className="text-xs text-red-400 hover:text-red-600 transition-colors disabled:opacity-40"
                    >삭제</button>
                  ) : (
                    <span className="text-xs text-gray-300">미설정</span>
                  )}
                </div>
                <div className="relative">
                  <input
                    type="password"
                    autoComplete="off"
                    value={values[p.key]}
                    onChange={(e) => setValues((v) => ({ ...v, [p.key]: e.target.value }))}
                    placeholder={isSet ? '새 키로 교체하려면 입력' : p.placeholder}
                    className={`w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-1 pr-20 ${p.ring}`}
                  />
                  {isSet && !values[p.key] && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-emerald-500 font-semibold pointer-events-none">
                      설정됨 ✓
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        <p className="text-xs text-gray-400 mt-4">
          키는 브라우저 쿠키에만 저장되며 서버에서만 사용돼요.
        </p>

        <div className="flex gap-3 mt-5">
          <button
            onClick={onClose}
            className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50"
          >닫기</button>
          <button
            onClick={handleSave}
            disabled={isPending || !canSave}
            className="flex-1 bg-emerald-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-emerald-700 disabled:opacity-40 transition-colors"
          >
            {flash ?? (isPending ? '저장 중...' : '저장')}
          </button>
        </div>
      </div>
    </div>
  )
}
