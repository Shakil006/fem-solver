import { useState, useRef } from 'react'

const ACCEPT = '.xlsx,.xls,.pdf,.docx,.doc,.csv,.txt,.png,.jpg,.jpeg,.webp'

const fileIcon = (type) => {
  if (type.includes('sheet') || type.includes('excel') || type.includes('xlsx')) return '📊'
  if (type.includes('pdf')) return '📄'
  if (type.includes('word') || type.includes('doc')) return '📝'
  if (type.includes('csv') || type.includes('text')) return '📋'
  if (type.includes('image')) return '🖼️'
  return '📎'
}

const fileLabel = (type) => {
  if (type.includes('sheet') || type.includes('excel') || type.includes('xlsx')) return 'Excel'
  if (type.includes('pdf')) return 'PDF'
  if (type.includes('word') || type.includes('doc')) return 'Word'
  if (type.includes('csv')) return 'CSV'
  if (type.includes('image')) return 'Image'
  return 'File'
}

export default function UploadZone({ onFile, hasApiKey, isLoading }) {
  const [drag, setDrag] = useState(false)
  const [file, setFile] = useState(null)
  const ref = useRef()

  const handle = (f) => {
    if (!f) return
    setFile(f)
    onFile(f)
  }

  return (
    <div
      onClick={() => !isLoading && ref.current?.click()}
      onDragOver={e => { e.preventDefault(); setDrag(true) }}
      onDragLeave={() => setDrag(false)}
      onDrop={e => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files[0]) }}
      style={{
        border: `2px dashed ${drag ? '#3d7eff' : file ? '#22d4a0' : '#1e2840'}`,
        borderRadius: '12px',
        padding: '48px 32px',
        textAlign: 'center',
        cursor: isLoading ? 'wait' : 'pointer',
        transition: 'all .2s',
        background: drag ? 'rgba(61,126,255,0.05)' : file ? 'rgba(34,212,160,0.04)' : 'rgba(22,28,42,0.6)',
        backdropFilter: 'blur(8px)',
        position: 'relative'
      }}
    >
      <input ref={ref} type="file" accept={ACCEPT} style={{ display: 'none' }}
        onChange={e => handle(e.target.files[0])} />

      {isLoading ? (
        <>
          <div style={{ fontSize: '36px', marginBottom: '16px', animation: 'spin 1s linear infinite' }}>⚙️</div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '13px', color: '#3d7eff' }}>
            AI is reading your file…
          </div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: '#5a6380', marginTop: '6px' }}>
            Extracting FEM data with Claude
          </div>
        </>
      ) : file ? (
        <>
          <div style={{ fontSize: '36px', marginBottom: '12px' }}>{fileIcon(file.type)}</div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: '#22d4a0', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '6px' }}>
            {fileLabel(file.type)} loaded
          </div>
          <div style={{ fontSize: '14px', fontWeight: '700', marginBottom: '4px' }}>{file.name}</div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: '#5a6380' }}>
            {(file.size / 1024).toFixed(1)} KB · Click to change
          </div>
        </>
      ) : (
        <>
          <div style={{ fontSize: '40px', marginBottom: '16px' }}>⬆</div>
          <div style={{ fontSize: '16px', fontWeight: '700', marginBottom: '8px' }}>
            Drop any file here
          </div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: '#5a6380', lineHeight: '1.8' }}>
            Excel · PDF · Word · CSV · Image<br/>
            {hasApiKey
              ? <span style={{ color: '#22d4a0' }}>✓ AI extraction enabled</span>
              : <span style={{ color: '#ff6b35' }}>Excel only (no API key)</span>
            }
          </div>
        </>
      )}

      <style>{`@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }`}</style>
    </div>
  )
}
