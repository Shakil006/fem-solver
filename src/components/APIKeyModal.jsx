import { useState } from 'react'

const s = {
  overlay: { position:'fixed',inset:0,background:'rgba(0,0,0,0.8)',backdropFilter:'blur(6px)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000 },
  modal: { background:'#161c2a',border:'1px solid #1e2840',borderRadius:'12px',padding:'36px',width:'460px',maxWidth:'90vw' },
  tag: { fontFamily:'var(--mono)',fontSize:'10px',letterSpacing:'2px',textTransform:'uppercase',color:'#22d4a0',marginBottom:'16px',display:'block' },
  h2: { fontSize:'22px',fontWeight:'800',marginBottom:'8px' },
  p: { fontSize:'13px',color:'#8892b0',lineHeight:'1.7',marginBottom:'24px' },
  label: { fontFamily:'var(--mono)',fontSize:'11px',color:'#5a6380',textTransform:'uppercase',letterSpacing:'1px',display:'block',marginBottom:'8px' },
  input: { width:'100%',background:'#0d1117',border:'1px solid #1e2840',borderRadius:'6px',padding:'12px 16px',fontFamily:'var(--mono)',fontSize:'13px',color:'#e8edf8',outline:'none',marginBottom:'16px' },
  row: { display:'flex',gap:'12px' },
  btn: { flex:1,background:'#3d7eff',color:'white',border:'none',borderRadius:'6px',padding:'13px',fontFamily:'var(--mono)',fontSize:'12px',fontWeight:'700',letterSpacing:'1px',textTransform:'uppercase',cursor:'pointer' },
  skip: { flex:1,background:'transparent',color:'#5a6380',border:'1px solid #1e2840',borderRadius:'6px',padding:'13px',fontFamily:'var(--mono)',fontSize:'12px',cursor:'pointer' },
  note: { fontFamily:'var(--mono)',fontSize:'10px',color:'#3a4460',lineHeight:'1.6',marginTop:'16px',padding:'10px 12px',background:'#0d1117',borderRadius:'6px',borderLeft:'2px solid #1e2840' }
}

export default function APIKeyModal({ onSave, onSkip }) {
  const [key, setKey] = useState('')
  return (
    <div style={s.overlay}>
      <div style={s.modal}>
        <span style={s.tag}>Claude API</span>
        <h2 style={s.h2}>Enter your API Key</h2>
        <p style={s.p}>
          The AI file reader uses Claude to extract FEM data from any uploaded document.
          Without a key, you can still upload Excel files in the standard format.
        </p>
        <label style={s.label}>Anthropic API Key</label>
        <input
          style={s.input}
          type="password"
          placeholder="sk-ant-api03-..."
          value={key}
          onChange={e => setKey(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && key && onSave(key)}
        />
        <div style={s.row}>
          <button style={s.skip} onClick={onSkip}>Skip — Use Excel Only</button>
          <button style={s.btn} onClick={() => key && onSave(key)} disabled={!key}>
            Save &amp; Continue
          </button>
        </div>
        <div style={s.note}>
          🔒 Your key is stored only in your browser session — never sent to any server except api.anthropic.com directly.
          Get a key at console.anthropic.com
        </div>
      </div>
    </div>
  )
}
