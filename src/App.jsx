import { useState, useCallback } from 'react'
import APIKeyModal from './components/APIKeyModal'
import UploadZone from './components/UploadZone'
import ResultsPanel from './components/ResultsPanel'
import CommentsPanel from './components/CommentsPanel'
import { excelToText } from './solver/excelParser'
import { extractFEMFromText, extractFEMFromImage } from './solver/aiExtractor'
import { solveBeam, solveSpring, solveTruss, solveFrame } from './solver/femSolver'
import { exportToPDF } from './solver/pdfExport'

const TAB_STYLE = (active) => ({
  background: active ? '#161c2a' : 'transparent',
  border: `1px solid ${active ? '#1e2840' : 'transparent'}`,
  borderBottom: active ? '1px solid #161c2a' : '1px solid #1e2840',
  color: active ? '#e8edf8' : '#5a6380',
  padding: '10px 20px',
  fontFamily: 'var(--mono)',
  fontSize: '11px',
  fontWeight: '700',
  textTransform: 'uppercase',
  letterSpacing: '1px',
  cursor: 'pointer',
  borderRadius: '6px 6px 0 0',
  marginBottom: '-1px',
  zIndex: active ? 1 : 0,
  position: 'relative'
})

export default function App() {
  const [apiKey, setApiKey] = useState(null)
  const [showKeyModal, setShowKeyModal] = useState(true)
  const [femData, setFemData] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState('results')
  const [showKeyEdit, setShowKeyEdit] = useState(false)

  const handleFile = useCallback(async (file) => {
    setError(null)
    setResult(null)
    setFemData(null)
    setLoading(true)

    try {
      let data

      if (!apiKey) throw new Error('An API key is required. Click the 🔑 icon to add yours.')

      // Excel — convert to readable text, then Claude reads it like a chat
      if (file.name.match(/\.(xlsx|xls)$/i)) {
        const text = await excelToText(file)
        data = await extractFEMFromText(text, apiKey)

      // Image — Claude vision
      } else if (file.type.startsWith('image/')) {
        const base64 = await fileToBase64(file)
        data = await extractFEMFromImage(base64, file.type, apiKey)

      // PDF / Word / CSV / plain text
      } else {
        const text = await fileToText(file)
        data = await extractFEMFromText(text, apiKey)
      }

      data.problemTitle = data.problemTitle || file.name.replace(/\.[^.]+$/, '')

      // Validate extracted data
      if (!data.Nn || !data.Ne || !data.elements?.length) {
        throw new Error('Could not extract valid FEM data from this file. Try a different file or use the standard Excel format.')
      }

      // Route to the correct solver based on element type
      const type = (data.type || 'beam').toLowerCase()
      let solved
      if      (type === 'spring') solved = solveSpring(data)
      else if (type === 'truss')  solved = solveTruss(data)
      else if (type === 'frame')  solved = solveFrame(data)
      else                        solved = solveBeam(data)
      solved.type = type
      setFemData(data)
      setResult(solved)
      setTab('results')

    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [apiKey])

  const handleExport = () => {
    if (!femData || !result) return
    const comments = window.__femComments || []
    exportToPDF(femData, result, comments)
  }

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* API Key Modal */}
      {showKeyModal && (
        <APIKeyModal
          onSave={(k) => { setApiKey(k); setShowKeyModal(false) }}
          onSkip={() => setShowKeyModal(false)}
        />
      )}

      {showKeyEdit && (
        <APIKeyModal
          onSave={(k) => { setApiKey(k); setShowKeyEdit(false) }}
          onSkip={() => setShowKeyEdit(false)}
        />
      )}

      {/* Header */}
      <header style={{ background: '#0d1117', borderBottom: '1px solid #1e2840', padding: '0 32px', display: 'flex', alignItems: 'center', height: '60px', position: 'sticky', top: 0, zIndex: 100 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
          <div style={{ background: '#3d7eff', width: '4px', height: '28px', borderRadius: '2px' }} />
          <div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: '#5a6380', letterSpacing: '2px', textTransform: 'uppercase' }}>Georgia Southern University · CENG 7895 B</div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: '14px', fontWeight: '700', lineHeight: '1.2' }}>FEM Solver</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {apiKey && (
            <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: '#22d4a0', background: 'rgba(34,212,160,0.1)', border: '1px solid rgba(34,212,160,0.2)', padding: '4px 10px', borderRadius: '4px' }}>
              ✓ AI enabled
            </div>
          )}
          <button onClick={() => setShowKeyEdit(true)} title="Set API Key" style={{ background: '#161c2a', border: '1px solid #1e2840', color: '#8892b0', borderRadius: '6px', padding: '7px 12px', cursor: 'pointer', fontSize: '14px' }}>🔑</button>
          {result && (
            <button onClick={handleExport} style={{ background: '#3d7eff', color: 'white', border: 'none', borderRadius: '6px', padding: '8px 18px', fontFamily: 'var(--mono)', fontSize: '11px', fontWeight: '700', letterSpacing: '1px', textTransform: 'uppercase', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
              ↓ Export PDF
            </button>
          )}
        </div>
      </header>

      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '32px 24px' }}>

        {/* Upload area */}
        {!result && (
          <div style={{ maxWidth: '560px', margin: '0 auto 40px' }}>
            <div style={{ textAlign: 'center', marginBottom: '32px' }}>
              <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: '#3d7eff', letterSpacing: '3px', textTransform: 'uppercase', marginBottom: '12px' }}>Upload to Solve</div>
              <h1 style={{ fontSize: 'clamp(28px,4vw,48px)', fontWeight: '800', letterSpacing: '-1.5px', lineHeight: '1.1', marginBottom: '12px' }}>
                Drop your<br/><span style={{ color: '#3d7eff' }}>FEM problem</span>
              </h1>
              <p style={{ color: '#5a6380', fontSize: '14px', lineHeight: '1.7' }}>
                Excel · PDF · Word · Image · CSV<br/>
                {apiKey ? 'Claude reads any format — no special layout required' : 'Add your API key to get started'}
              </p>
            </div>
            <UploadZone onFile={handleFile} hasApiKey={!!apiKey} isLoading={loading} />
            {error && (
              <div style={{ background: 'rgba(255,107,53,0.08)', border: '1px solid rgba(255,107,53,0.3)', borderRadius: '8px', padding: '14px 16px', marginTop: '16px', fontFamily: 'var(--mono)', fontSize: '12px', color: '#ff6b35', lineHeight: '1.6' }}>
                ⚠ {error}
              </div>
            )}
          </div>
        )}

        {/* Results area */}
        {result && femData && (
          <div>
            {/* Problem info bar */}
            <div style={{ background: '#161c2a', border: '1px solid #1e2840', borderRadius: '8px', padding: '14px 20px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: '#5a6380', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '3px' }}>
                  {femData.source === 'ai' ? '✦ Claude Extracted' : '✦ Claude Extracted'} · {
                    { spring: 'Spring Assemblage · Ch.2', truss: '2D Truss · Ch.3', beam: 'Euler–Bernoulli Beam · Ch.4', frame: '2D Frame · Ch.5' }[result.type || 'beam']
                  }
                </div>
                <div style={{ fontSize: '16px', fontWeight: '700' }}>{femData.problemTitle || 'FEM Beam Problem'}</div>
                {femData.notes && <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: '#5a6380', marginTop: '3px' }}>{femData.notes}</div>}
              </div>
              <button onClick={() => { setResult(null); setFemData(null); setError(null) }}
                style={{ background: 'transparent', border: '1px solid #1e2840', color: '#5a6380', borderRadius: '6px', padding: '7px 14px', fontFamily: 'var(--mono)', fontSize: '11px', cursor: 'pointer' }}>
                ← New Problem
              </button>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid #1e2840', marginBottom: '0', gap: '4px' }}>
              {[['results', '📐 Solution'], ['comments', `💬 Notes${window.__femComments?.length ? ` (${window.__femComments.length})` : ''}`]].map(([id, label]) => (
                <button key={id} onClick={() => setTab(id)} style={TAB_STYLE(tab === id)}>{label}</button>
              ))}
            </div>

            <div style={{ border: '1px solid #1e2840', borderTop: 'none', borderRadius: '0 6px 6px 6px', padding: '24px', background: '#161c2a' }}>
              {tab === 'results' && <ResultsPanel femData={femData} result={result} />}
              {tab === 'comments' && <CommentsPanel femData={femData} solverResult={result} apiKey={apiKey} />}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid #1e2840', padding: '20px 32px', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: '10px', color: '#3a4460', marginTop: '40px' }}>
        CENG 7895 B · Georgia Southern University · Dr. Gustavo Maldonado, P.E., LEED® AP · Spring 2026
        <span style={{ marginLeft: '16px', color: '#1e2840' }}>|</span>
        <span style={{ marginLeft: '16px' }}>Spring · Truss · Beam · Frame · Logan's Method · Powered by Claude API</span>
      </footer>
    </div>
  )
}

// ── Helpers ──────────────────────────────────────────────────────
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = e => resolve(e.target.result.split(',')[1])
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

function fileToText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = e => resolve(e.target.result)
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsText(file)
  })
}
