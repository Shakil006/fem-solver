import { useState } from 'react'
import { askAIAboutResult } from '../solver/aiExtractor'

const TYPES = ['note', 'question', 'error']
const TYPE_COLORS = { note: '#22d4a0', question: '#3d7eff', error: '#ff6b35' }
const TYPE_ICONS = { note: '📝', question: '❓', error: '⚠️' }

export default function CommentsPanel({ femData, solverResult, apiKey }) {
  const [comments, setComments] = useState([])
  const [text, setText] = useState('')
  const [type, setType] = useState('note')
  const [author, setAuthor] = useState('')
  const [loading, setLoading] = useState(null)

  const add = () => {
    if (!text.trim()) return
    const c = {
      id: Date.now(),
      author: author.trim() || 'Anonymous',
      text: text.trim(),
      type,
      timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      aiReply: null
    }
    setComments(prev => [c, ...prev])
    setText('')
  }

  const askAI = async (id) => {
    if (!apiKey) { alert('No API key set. Click the key icon in the header to add one.'); return }
    const comment = comments.find(c => c.id === id)
    if (!comment) return
    setLoading(id)
    try {
      const reply = await askAIAboutResult(comment.text, femData, solverResult, apiKey)
      setComments(prev => prev.map(c => c.id === id ? { ...c, aiReply: reply } : c))
    } catch (e) {
      alert('AI request failed: ' + e.message)
    } finally {
      setLoading(null)
    }
  }

  const remove = (id) => setComments(prev => prev.filter(c => c.id !== id))

  // Expose comments for PDF export
  if (typeof window !== 'undefined') window.__femComments = comments

  return (
    <div>
      {/* Input area */}
      <div style={{ background: '#161c2a', border: '1px solid #1e2840', borderRadius: '8px', padding: '20px', marginBottom: '16px' }}>
        <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: '#5a6380', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '14px' }}>
          Add Annotation
        </div>

        <input
          style={{ width: '100%', background: '#0d1117', border: '1px solid #1e2840', borderRadius: '6px', padding: '10px 14px', fontFamily: 'var(--mono)', fontSize: '12px', color: '#e8edf8', outline: 'none', marginBottom: '10px' }}
          placeholder="Your name (optional)"
          value={author}
          onChange={e => setAuthor(e.target.value)}
        />

        <textarea
          style={{ width: '100%', background: '#0d1117', border: '1px solid #1e2840', borderRadius: '6px', padding: '10px 14px', fontFamily: 'var(--mono)', fontSize: '12px', color: '#e8edf8', outline: 'none', resize: 'vertical', minHeight: '80px', marginBottom: '10px' }}
          placeholder="Add a note, question, or flag an error…"
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && e.ctrlKey && add()}
        />

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {TYPES.map(t => (
            <button key={t} onClick={() => setType(t)} style={{
              background: type === t ? TYPE_COLORS[t] + '22' : 'transparent',
              border: `1px solid ${type === t ? TYPE_COLORS[t] : '#1e2840'}`,
              color: type === t ? TYPE_COLORS[t] : '#5a6380',
              borderRadius: '4px', padding: '5px 12px',
              fontFamily: 'var(--mono)', fontSize: '10px', fontWeight: '700',
              textTransform: 'uppercase', letterSpacing: '1px', cursor: 'pointer'
            }}>
              {TYPE_ICONS[t]} {t}
            </button>
          ))}
          <button onClick={add} disabled={!text.trim()} style={{
            marginLeft: 'auto', background: text.trim() ? '#3d7eff' : '#1e2840',
            color: text.trim() ? 'white' : '#5a6380',
            border: 'none', borderRadius: '6px', padding: '8px 20px',
            fontFamily: 'var(--mono)', fontSize: '11px', fontWeight: '700',
            letterSpacing: '1px', cursor: text.trim() ? 'pointer' : 'not-allowed'
          }}>
            Post
          </button>
        </div>
        <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: '#3a4460', marginTop: '6px' }}>
          Ctrl+Enter to post · AI can explain any comment
        </div>
      </div>

      {/* Comment list */}
      {comments.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '32px', fontFamily: 'var(--mono)', fontSize: '12px', color: '#3a4460', border: '1px dashed #1e2840', borderRadius: '8px' }}>
          No annotations yet. Add a note or question above.
        </div>
      ) : (
        comments.map(c => (
          <div key={c.id} style={{ background: '#161c2a', border: `1px solid ${TYPE_COLORS[c.type]}33`, borderRadius: '8px', padding: '16px', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: TYPE_COLORS[c.type] + '22', border: `1px solid ${TYPE_COLORS[c.type]}55`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', flexShrink: 0, marginTop: '2px' }}>
                {c.author.charAt(0).toUpperCase() || '?'}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '13px', fontWeight: '700' }}>{c.author}</span>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: '#5a6380' }}>{c.timestamp}</span>
                  <span style={{ background: TYPE_COLORS[c.type] + '22', color: TYPE_COLORS[c.type], fontFamily: 'var(--mono)', fontSize: '9px', fontWeight: '700', padding: '2px 8px', borderRadius: '3px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                    {TYPE_ICONS[c.type]} {c.type}
                  </span>
                  <button onClick={() => remove(c.id)} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: '#3a4460', cursor: 'pointer', fontSize: '14px', padding: '0 4px' }}>×</button>
                </div>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '12px', color: '#8892b0', lineHeight: '1.6', marginBottom: c.aiReply || apiKey ? '10px' : '0' }}>
                  {c.text}
                </div>
                {c.aiReply && (
                  <div style={{ background: '#0d1117', border: '1px solid #1a3020', borderRadius: '6px', padding: '10px 12px', marginBottom: '8px' }}>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: '#22d4a0', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '6px' }}>✦ Claude AI</div>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: '#8892b0', lineHeight: '1.7' }}>{c.aiReply}</div>
                  </div>
                )}
                {apiKey && !c.aiReply && (
                  <button onClick={() => askAI(c.id)} disabled={loading === c.id} style={{
                    background: 'transparent', border: '1px solid #22d4a033', color: '#22d4a0',
                    borderRadius: '4px', padding: '5px 12px', fontFamily: 'var(--mono)',
                    fontSize: '10px', cursor: 'pointer', fontWeight: '600'
                  }}>
                    {loading === c.id ? '⚙️ Asking AI…' : '✦ Ask AI to explain'}
                  </button>
                )}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  )
}
