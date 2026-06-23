'use client'

import { useRef, useState } from 'react'

interface Props {
  onImageSelect: (file: File, preview: string) => void
  isScanning: boolean
  scanMessage?: string
}

export default function ImageUpload({ onImageSelect, isScanning, scanMessage }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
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
      <div className="flex flex-col items-center justify-center py-20">
        <div className="text-6xl animate-bounce mb-4">🔍</div>
        <p className="text-xl font-semibold text-emerald-700">
          {scanMessage ?? '재료를 인식하는 중...'}
        </p>
        <p className="text-gray-400 mt-2 text-sm">AI가 냉장고 속 재료를 분석하고 있어요</p>
      </div>
    )
  }

  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`border-2 border-dashed rounded-2xl p-14 text-center cursor-pointer transition-all ${
        dragging
          ? 'border-emerald-500 bg-emerald-50 scale-[1.02]'
          : 'border-gray-300 hover:border-emerald-400 hover:bg-emerald-50/50'
      }`}
    >
      <div className="text-5xl mb-4">📸</div>
      <p className="text-lg font-semibold text-gray-700">냉장고 사진을 업로드하세요</p>
      <p className="text-gray-400 mt-1 text-sm">클릭하거나 파일을 드래그해서 놓으세요</p>
      <p className="text-gray-300 mt-3 text-xs">JPG · PNG · WEBP 지원</p>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
      />
    </div>
  )
}
