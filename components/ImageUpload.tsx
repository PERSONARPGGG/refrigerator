'use client'

import { useRef, useState } from 'react'

interface Props {
  onImageSelect: (file: File, preview: string) => void
  isScanning: boolean
  providerLabel?: string | null
}

export default function ImageUpload({ onImageSelect, isScanning, providerLabel }: Props) {
  const inputRef    = useRef<HTMLInputElement>(null)
  const cameraRef   = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = (e) => onImageSelect(file, e.target?.result as string)
    reader.readAsDataURL(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  if (isScanning) {
    return (
      <div className="fade-in flex flex-col items-center justify-center py-24 gap-4">
        <div className="relative">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center text-3xl animate-pulse">
            🔍
          </div>
        </div>
        <div className="text-center">
          <p className="text-lg font-semibold text-gray-800">재료를 인식하는 중...</p>
          {providerLabel && (
            <p className="text-xs text-emerald-600 mt-1 font-medium">{providerLabel}가 분석하고 있어요</p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="fade-in space-y-3">
      {/* Camera button — prominent on mobile */}
      <button
        onClick={() => cameraRef.current?.click()}
        className="w-full flex items-center justify-center gap-3 bg-emerald-600 text-white py-4 rounded-2xl font-semibold text-base active:scale-[0.98] transition-transform shadow-sm"
      >
        <span className="text-xl">📷</span>
        사진 찍기
      </button>

      {/* Gallery / drag-drop */}
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${
          dragging
            ? 'border-emerald-400 bg-emerald-50 scale-[1.01]'
            : 'border-gray-200 hover:border-emerald-300 hover:bg-gray-50'
        }`}
      >
        <p className="text-gray-500 font-medium text-sm">앨범에서 선택 또는 드래그</p>
        <p className="text-gray-300 mt-1 text-xs">JPG · PNG · WEBP</p>
      </div>

      {/* Camera input (mobile capture) */}
      <input ref={cameraRef} type="file" accept="image/*" capture="environment"
        className="hidden" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
      {/* Gallery input */}
      <input ref={inputRef} type="file" accept="image/*"
        className="hidden" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
    </div>
  )
}
