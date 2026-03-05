export function exportToPDF(femData, solverResult, comments) {
  const now = new Date()
  const dateStr = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) +
    ' at ' + now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })

  const { D_full, FU, eleResults, dofLabels, ud, sfdPoints, bmdPoints } = solverResult

  // Capture chart canvases
  const chartImages = {}
  document.querySelectorAll('canvas[data-chart-id]').forEach(canvas => {
    try { chartImages[canvas.dataset.chartId] = canvas.toDataURL('image/png') } catch (e) {}
  })

  const fmtN = (v, d = 6) => {
    if (Math.abs(v) < 1e-10) return '0'
    return parseFloat(v.toFixed(d)).toString()
  }

  const commentsHTML = comments.length > 0 ? `
    <div style="margin-top:16pt">
      <div style="font-family:monospace;font-size:9pt;text-transform:uppercase;letter-spacing:1pt;color:#666;margin-bottom:8pt;padding-bottom:4pt;border-bottom:1pt solid #ddd">
        Annotations & Comments (${comments.length})
      </div>
      ${comments.map(c => `
        <div style="padding:8pt 10pt;margin-bottom:6pt;border:1pt solid ${c.type === 'question' ? '#3d7eff33' : c.type === 'error' ? '#ff6b3533' : '#22d4a033'};border-radius:4pt;background:${c.type === 'question' ? '#3d7eff08' : c.type === 'error' ? '#ff6b3508' : '#22d4a008'}">
          <div style="display:flex;justify-content:space-between;margin-bottom:4pt">
            <span style="font-family:monospace;font-size:9pt;font-weight:700">${c.author}</span>
            <span style="font-family:monospace;font-size:8pt;color:#999">${c.timestamp} · ${c.type}</span>
          </div>
          <div style="font-family:monospace;font-size:9pt;color:#333;line-height:1.5">${c.text}</div>
          ${c.aiReply ? `<div style="margin-top:6pt;padding:6pt;background:#f5f5f5;border-radius:3pt;font-family:monospace;font-size:8.5pt;color:#444"><strong style="color:#22d4a0">AI:</strong> ${c.aiReply}</div>` : ''}
        </div>
      `).join('')}
    </div>
  ` : ''

  const chartSFD = chartImages['sfd'] ? `<img src="${chartImages['sfd']}" style="width:100%;height:160px;object-fit:contain"/>` : '<p style="color:#aaa;font-size:9pt;text-align:center;padding:20pt">Chart not available</p>'
  const chartBMD = chartImages['bmd'] ? `<img src="${chartImages['bmd']}" style="width:100%;height:160px;object-fit:contain"/>` : '<p style="color:#aaa;font-size:9pt;text-align:center;padding:20pt">Chart not available</p>'
  const chartDefl = chartImages['deflection'] ? `<img src="${chartImages['deflection']}" style="width:100%;height:160px;object-fit:contain"/>` : ''

  const html = `<!DOCTYPE html>
<html><head>
<meta charset="UTF-8"/>
<title>FEM Solution — ${femData.problemTitle || 'Beam Problem'}</title>
<style>
  @page { margin: 15mm 12mm; size: A4; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; font-size: 9.5pt; color: #1a1814; background: white; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  
  .hdr { margin-bottom: 14pt; }
  .hdr-top { display: flex; align-items: stretch; border: 1pt solid #ccc; overflow: hidden; }
  .hdr-bar { width: 6pt; background: #00467f; flex-shrink: 0; }
  .hdr-logo { background: #00467f; padding: 10pt 14pt; display: flex; flex-direction: column; align-items: center; justify-content: center; min-width: 64pt; }
  .hdr-logo-txt { color: white; font-family: Arial; font-size: 5.5pt; font-weight: 900; text-align: center; letter-spacing: 0.8pt; text-transform: uppercase; line-height: 1.4; }
  .hdr-mid { padding: 8pt 12pt; flex: 1; border-right: 1pt solid #ddd; }
  .hdr-uni { font-size: 13pt; font-weight: 900; color: #00467f; text-transform: uppercase; letter-spacing: 0.5pt; line-height: 1.15; }
  .hdr-dept { font-size: 7.5pt; color: #666; margin-top: 3pt; line-height: 1.5; }
  .hdr-rule { width: 22pt; height: 2pt; background: #c8441a; margin: 5pt 0; }
  .hdr-course { font-size: 8pt; font-weight: 700; }
  .hdr-crn { font-size: 7.5pt; color: #777; margin-top: 2pt; }
  .hdr-right { padding: 8pt 12pt; display: flex; flex-direction: column; justify-content: center; min-width: 120pt; }
  .hdr-prof { font-size: 9pt; font-weight: 700; margin-bottom: 3pt; }
  .hdr-contact { font-size: 7pt; color: #666; line-height: 1.7; }
  .hdr-foot { background: #1a1814; color: #f0ede8; padding: 4pt 10pt 4pt 16pt; display: flex; align-items: center; justify-content: space-between; font-size: 7.5pt; }
  .hdr-foot .tag { background: #c8441a; color: white; padding: 2pt 7pt; font-size: 6.5pt; font-weight: 700; letter-spacing: 1pt; text-transform: uppercase; margin-right: 7pt; }
  .hdr-foot .dt { color: #888; font-size: 7pt; }

  .sec { border: 1pt solid #ccc; margin-bottom: 8pt; page-break-inside: avoid; }
  .sec-hdr { background: #1a1814; color: #f0ede8; padding: 5pt 10pt; display: flex; align-items: center; gap: 7pt; }
  .sec-tag { background: #c8441a; color: white; font-family: monospace; font-size: 7pt; font-weight: 700; padding: 2pt 6pt; }
  .sec-hdr h2 { font-family: monospace; font-size: 8.5pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8pt; color: #f0ede8; }
  .sec-body { padding: 8pt 10pt; }

  table { width: 100%; border-collapse: collapse; font-size: 8pt; }
  th { background: #f0ede8; font-family: monospace; font-size: 7pt; text-transform: uppercase; letter-spacing: 0.5pt; padding: 4pt 8pt; text-align: left; border-bottom: 1.5pt solid #ccc; color: #666; }
  td { padding: 4pt 8pt; border-bottom: 0.5pt solid #eee; font-family: monospace; font-size: 8pt; }
  tr:last-child td { border-bottom: none; }

  .pos { color: #1a8a4a; font-weight: 700; }
  .neg { color: #c8441a; font-weight: 700; }
  .blu { color: #1a5fc8; font-weight: 700; }
  .zero { color: #aaa; }

  .disp-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 5pt; }
  .disp-item { background: #f5f5f5; border: 0.5pt solid #ddd; padding: 6pt 8pt; }
  .disp-lbl { font-family: monospace; font-size: 6.5pt; text-transform: uppercase; letter-spacing: 0.5pt; color: #888; margin-bottom: 2pt; }
  .disp-name { font-family: monospace; font-size: 8pt; color: #1a5fc8; margin-bottom: 2pt; }
  .disp-val { font-family: monospace; font-size: 11pt; font-weight: 700; }
  .disp-unit { font-family: monospace; font-size: 7pt; color: #888; margin-left: 2pt; }

  .chart-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8pt; margin-bottom: 8pt; }
  .chart-box { border: 0.5pt solid #ddd; padding: 6pt; }
  .chart-box h3 { font-family: monospace; font-size: 7pt; text-transform: uppercase; letter-spacing: 0.5pt; color: #888; margin-bottom: 5pt; }

  .info-row { display: flex; gap: 6pt; flex-wrap: wrap; margin-bottom: 8pt; }
  .pill { background: #f0ede8; border: 0.5pt solid #ccc; font-family: monospace; font-size: 7.5pt; padding: 2pt 7pt; }
  .pill span { color: #c8441a; font-weight: 700; }
</style>
</head>
<body>

<div class="hdr">
  <div class="hdr-top">
    <div class="hdr-bar"></div>
    <div class="hdr-logo"><div class="hdr-logo-txt">GEORGIA<br/>SOUTHERN<br/>UNIV.</div></div>
    <div class="hdr-mid">
      <div class="hdr-uni">Georgia Southern<br/>University</div>
      <div class="hdr-dept">Department of Civil Engineering &amp; Construction &bull; College of Engineering and Computing</div>
      <div class="hdr-rule"></div>
      <div class="hdr-course">CENG 7895 B &mdash; Finite Elements for Civil Engineers</div>
      <div class="hdr-crn">CRN 15382 &bull; 3 Credit Hours &bull; Spring 2026</div>
    </div>
    <div class="hdr-right">
      <div class="hdr-prof">Dr. Gustavo Maldonado</div>
      <div class="hdr-contact">P.E., LEED&reg; AP<br/>Engineering Building, Rm 1122<br/>GMaldonado@GeorgiaSouthern.edu</div>
    </div>
  </div>
  <div class="hdr-foot">
    <div><span class="tag">FEM &middot; Euler&ndash;Bernoulli</span>${femData.problemTitle || 'Finite Element Method — Solution Report'}</div>
    <div class="dt">${dateStr}</div>
  </div>
</div>

<!-- INPUT SUMMARY -->
<div class="sec">
  <div class="sec-hdr"><div class="sec-tag">INPUT</div><h2>Problem Parameters</h2></div>
  <div class="sec-body">
    <div class="info-row">
      <div class="pill">Nodes <span>${femData.Nn}</span></div>
      <div class="pill">Elements <span>${femData.Ne}</span></div>
      <div class="pill">DOFs <span>${femData.Nn * 2}</span></div>
      <div class="pill">Unknown DOFs <span>${solverResult.ud}</span></div>
      <div class="pill">Known DOFs <span>${femData.kd}</span></div>
    </div>
    <table>
      <thead><tr><th>Elem</th><th>Initial</th><th>Final</th><th>I (in⁴)</th><th>E (ksi)</th><th>L (in)</th><th>EI</th></tr></thead>
      <tbody>${femData.elements.map(el => `<tr>
        <td>${el.e}</td><td>${el.ini}</td><td>${el.fin}</td>
        <td>${el.I}</td><td>${el.E.toLocaleString()}</td><td>${el.L}</td>
        <td>${(el.E * el.I).toLocaleString()}</td>
      </tr>`).join('')}</tbody>
    </table>
  </div>
</div>

<!-- DISPLACEMENTS -->
<div class="sec">
  <div class="sec-hdr"><div class="sec-tag">RESULTS</div><h2>Full Displacement Vector {D}</h2></div>
  <div class="sec-body">
    <div class="disp-grid">
      ${D_full.map((v, i) => {
        const lbl = dofLabels[i]
        const unit = lbl?.name.startsWith('v') ? 'in' : 'rad'
        const cls = Math.abs(v) < 1e-10 ? 'zero' : v > 0 ? 'pos' : 'neg'
        return `<div class="disp-item">
          <div class="disp-lbl">${i >= solverResult.ud ? 'Known' : 'Solved'} · DOF ${i + 1}</div>
          <div class="disp-name">${lbl?.name || 'D' + (i + 1)}</div>
          <div class="disp-val ${cls}">${fmtN(v)}<span class="disp-unit">${unit}</span></div>
        </div>`
      }).join('')}
    </div>
  </div>
</div>

<!-- REACTIONS -->
<div class="sec">
  <div class="sec-hdr"><div class="sec-tag">REACTIONS</div><h2>Support Reactions {FU}</h2></div>
  <div class="sec-body">
    <table>
      <thead><tr><th>DOF</th><th>Label</th><th>Value</th><th>Unit</th></tr></thead>
      <tbody>${FU.map((v, i) => {
        const lbl = dofLabels[solverResult.ud + i]
        const isF = lbl?.name.startsWith('v')
        const cls = Math.abs(v) < 1e-10 ? 'zero' : v > 0 ? 'pos' : 'neg'
        return `<tr><td>${solverResult.ud + i + 1}</td><td class="blu">${lbl?.name || '?'}</td><td class="${cls}">${fmtN(v, 5)}</td><td>${isF ? 'kip' : 'kip·in'}</td></tr>`
      }).join('')}</tbody>
    </table>
  </div>
</div>

<!-- ELEMENT END FORCES -->
<div class="sec">
  <div class="sec-hdr"><div class="sec-tag">FORCES</div><h2>Element End Forces</h2></div>
  <div class="sec-body">
    <table>
      <thead><tr><th>Elem</th><th>f₁y (kip)</th><th>m₁ (kip·in)</th><th>f₂y (kip)</th><th>m₂ (kip·in)</th></tr></thead>
      <tbody>${eleResults.map(el => `<tr>
        <td>Element ${el.e}</td>
        <td class="${el.f1y > 0 ? 'pos' : el.f1y < 0 ? 'neg' : 'zero'}">${fmtN(el.f1y, 5)}</td>
        <td class="${el.m1 > 0 ? 'pos' : el.m1 < 0 ? 'neg' : 'zero'}">${fmtN(el.m1, 4)}</td>
        <td class="${el.f2y > 0 ? 'pos' : el.f2y < 0 ? 'neg' : 'zero'}">${fmtN(el.f2y, 5)}</td>
        <td class="${el.m2 > 0 ? 'pos' : el.m2 < 0 ? 'neg' : 'zero'}">${fmtN(el.m2, 4)}</td>
      </tr>`).join('')}</tbody>
    </table>
  </div>
</div>

<!-- CHARTS -->
<div class="sec">
  <div class="sec-hdr"><div class="sec-tag">DIAGRAMS</div><h2>SFD, BMD &amp; Deflection</h2></div>
  <div class="sec-body">
    <div class="chart-grid">
      <div class="chart-box"><h3>Shear Force Diagram (kip)</h3>${chartSFD}</div>
      <div class="chart-box"><h3>Bending Moment Diagram (kip·in)</h3>${chartBMD}</div>
    </div>
    ${chartDefl ? `<div class="chart-box"><h3>Deflection Profile (in)</h3>${chartDefl}</div>` : ''}
  </div>
</div>

${commentsHTML ? `<div class="sec">
  <div class="sec-hdr"><div class="sec-tag">NOTES</div><h2>Annotations &amp; Comments</h2></div>
  <div class="sec-body">${commentsHTML}</div>
</div>` : ''}

<script>window.onload = function(){ window.print() }<\/script>
</body></html>`

  const w = window.open('', '_blank', 'width=900,height=750')
  if (!w) { alert('Pop-up blocked! Allow pop-ups for this page then try again.'); return }
  w.document.open()
  w.document.write(html)
  w.document.close()
}
