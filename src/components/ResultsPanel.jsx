import { useEffect, useRef } from 'react'
import { Chart, registerables } from 'chart.js'
Chart.register(...registerables)

const fmt = (v, d = 6) => {
  if (Math.abs(v) < 1e-10) return '0'
  return parseFloat(v.toFixed(d)).toString()
}

const colorClass = v => Math.abs(v) < 1e-10 ? 'val-zero' : v > 0 ? 'val-pos' : 'val-neg'

const SectionHeader = ({ tag, title, color = '#c8441a' }) => (
  <div style={{ background: '#1a1814', padding: '10px 16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
    <span style={{ background: color, color: 'white', fontFamily: 'var(--mono)', fontSize: '9px', fontWeight: '700', padding: '3px 8px', letterSpacing: '1px' }}>{tag}</span>
    <span style={{ fontFamily: 'var(--mono)', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px', color: '#e8edf8' }}>{title}</span>
  </div>
)

const Section = ({ tag, title, color, children }) => (
  <div style={{ border: '1px solid #1e2840', borderRadius: '6px', overflow: 'hidden', marginBottom: '16px' }}>
    <SectionHeader tag={tag} title={title} color={color} />
    <div style={{ padding: '20px' }}>{children}</div>
  </div>
)

const Pill = ({ label, value }) => (
  <div style={{ background: '#111520', border: '1px solid #1e2840', fontFamily: 'var(--mono)', fontSize: '11px', padding: '5px 12px', borderRadius: '4px' }}>
    {label} <span style={{ color: '#ff6b35', fontWeight: '700' }}>{value}</span>
  </div>
)

const DataTable = ({ headers, rows }) => (
  <div style={{ overflowX: 'auto' }}>
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
      <thead>
        <tr>{headers.map((h, i) => (
          <th key={i} style={{ background: '#111520', fontFamily: 'var(--mono)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '1px', padding: '8px 12px', textAlign: 'left', borderBottom: '2px solid #1e2840', color: '#5a6380' }}>{h}</th>
        ))}</tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} style={{ borderBottom: '1px solid #111520' }}>
            {row.map((cell, j) => (
              <td key={j} style={{ padding: '8px 12px', fontFamily: 'var(--mono)', fontSize: '11px' }}
                dangerouslySetInnerHTML={{ __html: cell }} />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

function ChartCanvas({ id, points, label, color, stepped }) {
  const ref = useRef()
  const chartRef = useRef()
  useEffect(() => {
    if (chartRef.current) chartRef.current.destroy()
    if (!ref.current) return
    chartRef.current = new Chart(ref.current, {
      type: 'line',
      data: {
        datasets: [{
          label, data: points,
          borderColor: color, backgroundColor: color + '22',
          fill: true, tension: stepped ? 0 : 0.3,
          borderWidth: 2, pointRadius: 0,
          stepped: stepped ? 'before' : false
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        parsing: { xAxisKey: 'x', yAxisKey: 'y' },
        plugins: { legend: { display: false }, tooltip: {
          callbacks: { label: ctx => `${ctx.parsed.y.toFixed(4)} ${label === 'Deflection' ? 'in' : label === 'SFD' ? 'kip' : 'kip·in'}` }
        }},
        scales: {
          x: { type: 'linear', title: { display: true, text: 'x (in)', font: { family: 'JetBrains Mono', size: 9 }, color: '#5a6380' }, grid: { color: '#1a2030' }, ticks: { font: { family: 'JetBrains Mono', size: 8 }, color: '#5a6380' } },
          y: { title: { display: true, text: label === 'Deflection' ? 'v (in)' : label === 'SFD' ? 'V (kip)' : 'M (kip·in)', font: { family: 'JetBrains Mono', size: 9 }, color: '#5a6380' }, grid: { color: '#1a2030' }, ticks: { font: { family: 'JetBrains Mono', size: 8 }, color: '#5a6380' } }
        }
      }
    })
    return () => chartRef.current?.destroy()
  }, [points])
  return <canvas ref={ref} id={id} data-chart-id={id} style={{ width: '100%', height: '220px' }} />
}

export default function ResultsPanel({ femData, result }) {
  const { K, K11, DU, FU, D_full, eleResults, dofLabels, ud, N, IndTerm, FK, DK } = result
  const type = result.type || 'beam'
  const Klabels = Array.from({ length: N }, (_, i) => dofLabels[i]?.name || `D${i + 1}`)

  // ── Unit helpers by type ──────────────────────────────────────────
  const dispUnit = (name) => {
    if (name?.startsWith('φ')) return 'rad'
    if (type === 'spring') return 'm/in'
    return 'in'
  }
  const forceUnit = (name) => {
    if (name?.startsWith('φ') || name?.startsWith('M')) return 'kip·in'
    if (type === 'spring') return 'kN/lb'
    return 'kip'
  }

  // ── INPUT section varies by type ──────────────────────────────────
  const InputSection = () => {
    if (type === 'spring') return (
      <Section tag="INPUT" title="Problem Parameters" color="#22d4a0">
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Pill label="Nodes" value={femData.Nn} />
          <Pill label="Elements" value={femData.Ne} />
          <Pill label="Total DOFs" value={N} />
          <Pill label="Unknown DOFs" value={ud} />
          <Pill label="Known DOFs" value={femData.kd} />
        </div>
        <DataTable
          headers={['Elem', 'Initial Node', 'Final Node', 'k (kN/m or lb/in)']}
          rows={femData.elements.map(el => [el.e, el.ini, el.fin, `<span style="color:#3d7eff">${el.k}</span>`])}
        />
      </Section>
    )

    if (type === 'truss') return (
      <Section tag="INPUT" title="Problem Parameters" color="#22d4a0">
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Pill label="Nodes" value={femData.Nn} />
          <Pill label="Elements" value={femData.Ne} />
          <Pill label="Total DOFs" value={N} />
          <Pill label="Unknown DOFs" value={ud} />
          <Pill label="Known DOFs" value={femData.kd} />
        </div>
        <DataTable
          headers={['Elem', 'ini→fin', 'A (in²)', 'E (ksi)', 'x₁,y₁', 'x₂,y₂', 'L (in)', 'θ (°)']}
          rows={result.eleGeo.map(el => [
            el.e, `${el.ini}→${el.fin}`, el.A, el.E.toLocaleString(),
            `(${el.x1}, ${el.y1})`, `(${el.x2}, ${el.y2})`,
            `<span style="color:#3d7eff">${fmt(el.L, 4)}</span>`,
            `<span style="color:#ff6b35">${fmt(el.angle || (Math.atan2(el.S, el.C) * 180 / Math.PI), 2)}°</span>`
          ])}
        />
      </Section>
    )

    if (type === 'frame') return (
      <Section tag="INPUT" title="Problem Parameters" color="#22d4a0">
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Pill label="Nodes" value={femData.Nn} />
          <Pill label="Elements" value={femData.Ne} />
          <Pill label="Total DOFs" value={N} />
          <Pill label="Unknown DOFs" value={ud} />
          <Pill label="Known DOFs" value={femData.kd} />
        </div>
        <DataTable
          headers={['Elem', 'ini→fin', 'A (in²)', 'E (ksi)', 'I (in⁴)', 'L (in)', 'θ (°)']}
          rows={result.eleGeo.map(el => [
            el.e, `${el.ini}→${el.fin}`, el.A, el.E.toLocaleString(), el.I,
            `<span style="color:#3d7eff">${fmt(el.L, 4)}</span>`,
            `<span style="color:#ff6b35">${fmt(el.angle, 2)}°</span>`
          ])}
        />
      </Section>
    )

    // Default: beam
    return (
      <Section tag="INPUT" title="Problem Parameters" color="#22d4a0">
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Pill label="Nodes" value={femData.Nn} />
          <Pill label="Elements" value={femData.Ne} />
          <Pill label="Total DOFs" value={N} />
          <Pill label="Unknown DOFs" value={ud} />
          <Pill label="Known DOFs" value={femData.kd} />
        </div>
        <DataTable
          headers={['Elem', 'Initial Node', 'Final Node', 'I (in⁴)', 'E (ksi)', 'L (in)', 'EI']}
          rows={femData.elements.map(el => [
            el.e, el.ini, el.fin, el.I, el.E.toLocaleString(), el.L,
            `<span style="color:#3d7eff">${(el.E * el.I).toLocaleString()}</span>`
          ])}
        />
      </Section>
    )
  }

  // ── Element end forces section varies by type ─────────────────────
  const EndForcesSection = () => {
    if (type === 'spring') return (
      <Section tag="STEP 6" title="Element End Forces">
        <DataTable
          headers={['Element', 'ini→fin', 'k', 'u_ini', 'u_fin', 'f_ix', 'f_jx', 'Check']}
          rows={eleResults.map(el => [
            `Elem ${el.e}`, `${el.ini}→${el.fin}`, el.k,
            `<span class="${colorClass(el.uini)}">${fmt(el.uini)}</span>`,
            `<span class="${colorClass(el.ufin)}">${fmt(el.ufin)}</span>`,
            `<span class="${colorClass(el.fix)}">${fmt(el.fix, 5)}</span>`,
            `<span class="${colorClass(el.fjx)}">${fmt(el.fjx, 5)}</span>`,
            Math.abs(el.fix + el.fjx) < 1e-6
              ? '<span style="color:#22d4a0">✓</span>'
              : '<span style="color:#ff6b35">⚠</span>'
          ])}
        />
      </Section>
    )

    if (type === 'truss') return (
      <Section tag="STEP 6" title="Element Axial Forces, Stress & Strain">
        <DataTable
          headers={['Element', 'ini→fin', 'L (in)', 'θ (°)', 'δ (in)', 'ε', 'σ (ksi)', 'F (kip)', 'T/C']}
          rows={eleResults.map(el => [
            `Elem ${el.e}`, `${el.ini}→${el.fin}`,
            fmt(el.L, 3),
            fmt(el.angle, 2),
            `<span class="${colorClass(el.delta)}">${fmt(el.delta, 6)}</span>`,
            `<span class="${colorClass(el.strain)}">${fmt(el.strain, 6)}</span>`,
            `<span class="${colorClass(el.stress)}">${fmt(el.stress, 4)}</span>`,
            `<span class="${colorClass(el.force)}" style="font-weight:700">${fmt(el.force, 4)}</span>`,
            el.force > 1e-6
              ? '<span style="color:#22d4a0">T</span>'
              : el.force < -1e-6
              ? '<span style="color:#ff6b35">C</span>'
              : '<span style="color:#5a6380">0</span>'
          ])}
        />
      </Section>
    )

    if (type === 'frame') return (
      <Section tag="STEP 6" title="Element End Forces (Local Coords)">
        <DataTable
          headers={['Element', 'θ (°)', 'N₁ (kip)', 'V₁ (kip)', 'M₁ (kip·in)', 'N₂ (kip)', 'V₂ (kip)', 'M₂ (kip·in)']}
          rows={eleResults.map(el => [
            `Elem ${el.e}`,
            fmt(el.angle, 2),
            `<span class="${colorClass(el.N1)}">${fmt(el.N1, 4)}</span>`,
            `<span class="${colorClass(el.V1)}">${fmt(el.V1, 4)}</span>`,
            `<span class="${colorClass(el.M1)}">${fmt(el.M1, 4)}</span>`,
            `<span class="${colorClass(el.N2)}">${fmt(el.N2, 4)}</span>`,
            `<span class="${colorClass(el.V2)}">${fmt(el.V2, 4)}</span>`,
            `<span class="${colorClass(el.M2)}">${fmt(el.M2, 4)}</span>`
          ])}
        />
      </Section>
    )

    // Default: beam
    return (
      <Section tag="STEP 6" title="Element End Forces">
        <DataTable
          headers={['Element', 'f₁y (kip)', 'm₁ (kip·in)', 'f₂y (kip)', 'm₂ (kip·in)', 'Check']}
          rows={eleResults.map(el => [
            `Element ${el.e}`,
            `<span class="${colorClass(el.f1y)}">${fmt(el.f1y, 5)}</span>`,
            `<span class="${colorClass(el.m1)}">${fmt(el.m1, 4)}</span>`,
            `<span class="${colorClass(el.f2y)}">${fmt(el.f2y, 5)}</span>`,
            `<span class="${colorClass(el.m2)}">${fmt(el.m2, 4)}</span>`,
            Math.abs(el.f1y + el.f2y) < 0.01
              ? '<span style="color:#22d4a0">✓ OK</span>'
              : '<span style="color:#ff6b35">⚠ Check</span>'
          ])}
        />
      </Section>
    )
  }

  return (
    <div>
      <InputSection />

      {/* GLOBAL K */}
      <Section tag="STEP 1" title={`Global Stiffness Matrix [K] (${N}×${N})`}>
        <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: '#5a6380', marginBottom: '12px' }}>
          Assembled from {femData.Ne} element stiffness matrices. Unknown DOFs 1–{ud}, Known DOFs {ud+1}–{N}.
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', fontSize: '10px', fontFamily: 'var(--mono)' }}>
            <thead>
              <tr>
                <th style={{ padding: '4px 8px', color: '#5a6380', background: '#111520' }}></th>
                {Klabels.map((l, i) => <th key={i} style={{ padding: '4px 8px', color: '#3d7eff', background: '#111520', borderBottom: '1px solid #1e2840', whiteSpace: 'nowrap' }}>{l}</th>)}
              </tr>
            </thead>
            <tbody>
              {K.map((row, i) => (
                <tr key={i}>
                  <td style={{ padding: '4px 8px', color: '#3d7eff', fontWeight: '700', background: '#111520', borderRight: '1px solid #1e2840' }}>{Klabels[i]}</td>
                  {row.map((v, j) => (
                    <td key={j} style={{ padding: '4px 8px', textAlign: 'right', color: i === j ? '#3d7eff' : Math.abs(v) < 1e-10 ? '#2a3050' : v > 0 ? '#22d4a0' : '#ff6b35', borderBottom: '1px solid #0d1117' }}>
                      {Math.abs(v) < 1e-3 && v !== 0 ? v.toExponential(2) : parseFloat(v.toFixed(3)).toString()}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* PARTITION */}
      <Section tag="STEP 2" title="Partitioned System — K11, K12">
        <div style={{ background: '#0d1117', border: '1px solid #1e2840', borderLeft: '3px solid #3d7eff', padding: '12px 16px', fontFamily: 'var(--mono)', fontSize: '11px', marginBottom: '16px', lineHeight: '1.8' }}>
          {'{ FK } = [ K11 | K12 ] · { DU }\n{ FU }   [ K21 | K22 ]   { DK }\n\nSolve: DU = K11⁻¹ · (FK − K12·DK)'}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: '#5a6380', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>K11 ({ud}×{ud}) — Unknown × Unknown</div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ borderCollapse: 'collapse', fontSize: '10px', fontFamily: 'var(--mono)', width: '100%' }}>
                <tbody>{K11.map((row, i) => (
                  <tr key={i}>
                    <td style={{ padding: '3px 6px', color: '#3d7eff', background: '#111520', fontSize: '9px' }}>{dofLabels[i]?.name}</td>
                    {row.map((v, j) => <td key={j} style={{ padding: '3px 6px', color: i === j ? '#3d7eff' : '#8892b0', textAlign: 'right' }}>{parseFloat(v.toFixed(2)).toString()}</td>)}
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
          <div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: '#5a6380', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>Independent Term = FK − K12·DK</div>
            <table style={{ borderCollapse: 'collapse', fontSize: '11px', fontFamily: 'var(--mono)', width: '100%' }}>
              <thead><tr>
                {['DOF', 'FK', 'IndTerm'].map(h => <th key={h} style={{ padding: '5px 8px', background: '#111520', color: '#5a6380', fontSize: '9px', textAlign: 'left', borderBottom: '1px solid #1e2840' }}>{h}</th>)}
              </tr></thead>
              <tbody>{FK.map((fk, i) => (
                <tr key={i}>
                  <td style={{ padding: '5px 8px', color: '#3d7eff' }}>{dofLabels[i]?.name}</td>
                  <td style={{ padding: '5px 8px', color: Math.abs(fk) < 1e-10 ? '#3a4460' : fk > 0 ? '#22d4a0' : '#ff6b35' }}>{fmt(fk, 4)}</td>
                  <td style={{ padding: '5px 8px', color: Math.abs(IndTerm[i]) < 1e-10 ? '#3a4460' : IndTerm[i] > 0 ? '#22d4a0' : '#ff6b35', fontWeight: '700' }}>{fmt(IndTerm[i], 4)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      </Section>

      {/* UNKNOWN DISPLACEMENTS */}
      <Section tag="STEP 3" title="Unknown Displacements {DU}" color="#22d4a0">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px' }}>
          {DU.map((v, i) => {
            const lbl = dofLabels[i]
            return (
              <div key={i} style={{ background: '#111520', border: '1px solid #1e2840', borderRadius: '6px', padding: '14px 16px' }}>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '1px', color: '#5a6380', marginBottom: '4px' }}>Unknown DOF {i + 1}</div>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: '#3d7eff', marginBottom: '6px' }}>{lbl?.name || `D${i + 1}`}</div>
                <span style={{ fontFamily: 'var(--mono)', fontSize: '16px', fontWeight: '700', color: Math.abs(v) < 1e-10 ? '#3a4460' : v > 0 ? '#22d4a0' : '#ff6b35' }}>{fmt(v)}</span>
                <span style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: '#5a6380', marginLeft: '4px' }}>{dispUnit(lbl?.name)}</span>
              </div>
            )
          })}
        </div>
      </Section>

      {/* REACTIONS */}
      <Section tag="STEP 4" title="Reactions {FU} = K21·DU + K22·DK" color="#ff6b35">
        <DataTable
          headers={['DOF Code', 'Label', 'Value', 'Unit']}
          rows={FU.map((v, i) => {
            const lbl = dofLabels[ud + i]
            return [
              `<span style="color:#5a6380">${ud + i + 1}</span>`,
              `<span style="color:#3d7eff">${lbl?.name || '?'}</span>`,
              `<span class="${colorClass(v)}">${fmt(v, 5)}</span>`,
              forceUnit(lbl?.name)
            ]
          })}
        />
        {result.sumFy !== undefined && (
          <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: Math.abs(result.sumFy) < 0.001 ? '#22d4a0' : '#ff6b35', marginTop: '12px' }}>
            ΣFy check: {fmt(result.sumFy, 5)} {Math.abs(result.sumFy) < 0.001 ? '✓ Equilibrium satisfied' : '⚠ Check boundary conditions'}
          </div>
        )}
        {result.sumFx !== undefined && type !== 'beam' && (
          <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: Math.abs(result.sumFx) < 0.001 ? '#22d4a0' : '#ff6b35', marginTop: '6px' }}>
            ΣFx check: {fmt(result.sumFx, 5)} {Math.abs(result.sumFx) < 0.001 ? '✓ Equilibrium satisfied' : '⚠ Check boundary conditions'}
          </div>
        )}
      </Section>

      {/* FULL D */}
      <Section tag="STEP 5" title="Full Displacement Vector {D}">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px' }}>
          {D_full.map((v, i) => {
            const lbl = dofLabels[i]
            const known = i >= ud
            return (
              <div key={i} style={{ background: '#111520', border: `1px solid ${known ? '#253050' : '#1e2840'}`, borderRadius: '6px', padding: '14px 16px' }}>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '1px', color: known ? '#3d7eff' : '#5a6380', marginBottom: '4px' }}>{known ? 'Known' : 'Solved'} · DOF {i + 1}</div>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: '#3d7eff', marginBottom: '6px' }}>{lbl?.name || `D${i + 1}`}</div>
                <span style={{ fontFamily: 'var(--mono)', fontSize: '16px', fontWeight: '700', color: Math.abs(v) < 1e-10 ? '#3a4460' : v > 0 ? '#22d4a0' : '#ff6b35' }}>{fmt(v)}</span>
                <span style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: '#5a6380', marginLeft: '4px' }}>{dispUnit(lbl?.name)}</span>
              </div>
            )
          })}
        </div>
      </Section>

      <EndForcesSection />

      {/* CHARTS — beam only */}
      {type === 'beam' && result.sfdPoints && (
        <Section tag="STEP 7" title="SFD · BMD · Deflection Diagrams">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div style={{ background: '#111520', border: '1px solid #1e2840', borderRadius: '6px', padding: '16px' }}>
              <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: '#5a6380', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>Shear Force Diagram (kip)</div>
              <div style={{ height: '220px' }}>
                <ChartCanvas id="sfd" points={result.sfdPoints} label="SFD" color="#ff6b35" stepped={true} />
              </div>
            </div>
            <div style={{ background: '#111520', border: '1px solid #1e2840', borderRadius: '6px', padding: '16px' }}>
              <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: '#5a6380', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>Bending Moment Diagram (kip·in)</div>
              <div style={{ height: '220px' }}>
                <ChartCanvas id="bmd" points={result.bmdPoints} label="BMD" color="#3d7eff" stepped={false} />
              </div>
            </div>
          </div>
          <div style={{ background: '#111520', border: '1px solid #1e2840', borderRadius: '6px', padding: '16px' }}>
            <div style={{ fontFamily: 'var(--mono)', fontSize: '9px', color: '#5a6380', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>Deflection Profile — Hermite Interpolation (in)</div>
            <div style={{ height: '220px' }}>
              <ChartCanvas id="deflection" points={result.deflPoints} label="Deflection" color="#22d4a0" stepped={false} />
            </div>
          </div>
        </Section>
      )}
    </div>
  )
}
