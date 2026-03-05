// Claude API-powered extraction from any file type
// Converts PDF, Word, image, CSV, or raw text into FEM problem JSON
// Supports: Spring (Ch.2), Truss (Ch.3), Beam (Ch.4), Frame (Ch.5)

const SYSTEM_PROMPT = `You are a Finite Element Method (FEM) expert assistant using Logan's textbook.
Your job is to read a problem and extract ALL structured data needed to solve it.
You MUST respond ONLY with a valid JSON object — no explanation, no markdown, no code fences.

STEP 1 — Identify the element type:
- "spring"  → Ch. 2: 1D spring assemblage, stiffness k (lb/in or kN/m), 1 DOF/node (axial u)
- "truss"   → Ch. 3: 2D bar/truss, needs A, E, node coordinates (x,y), 2 DOFs/node (u,v)
- "beam"    → Ch. 4: Euler-Bernoulli beam, needs I, E, L, 2 DOFs/node (v, φ)
- "frame"   → Ch. 5: 2D frame, needs A, E, I, node coordinates (x,y), 3 DOFs/node (u, v, φ)

STEP 2 — Apply Logan's DOF numbering convention (CRITICAL):
- Number UNKNOWN DOFs first: 1, 2, 3, ...
- Then number KNOWN DOFs: continuing the sequence
- knownF = known external forces/moments at UNKNOWN DOF positions
- knownD = known displacements at KNOWN DOF positions (include zeros for fixed supports)

STEP 3 — Return the correct JSON schema for the element type:

═══ SPRING (type: "spring") ═══
{
  "type": "spring",
  "Nn": <nodes>, "Ne": <elements>, "kd": <known DOFs count>,
  "elements": [{ "e":1, "ini":1, "fin":2, "k":<stiffness lb/in or kN/m> }],
  "ndof": [{ "node":1, "Dx":<global DOF code> }],
  "knownF": [{ "dof":<code>, "F":<force> }],
  "knownD": [{ "dof":<code>, "D":<displacement> }],
  "problemTitle": "...", "notes": "..."
}

═══ TRUSS (type: "truss") ═══
{
  "type": "truss",
  "Nn": <nodes>, "Ne": <elements>, "kd": <known DOFs count>,
  "elements": [{ "e":1, "ini":1, "fin":2, "A":<in²>, "E":<ksi>,
                 "x1":<ini x>, "y1":<ini y>, "x2":<fin x>, "y2":<fin y> }],
  "ndof": [{ "node":1, "Dx":<DOF code for x>, "Dy":<DOF code for y> }],
  "knownF": [{ "dof":<code>, "F":<force kip> }],
  "knownD": [{ "dof":<code>, "D":<displacement in> }],
  "problemTitle": "...", "notes": "..."
}

═══ BEAM (type: "beam") ═══
{
  "type": "beam",
  "Nn": <nodes>, "Ne": <elements>, "kd": <known DOFs count>,
  "elements": [{ "e":1, "ini":1, "fin":2, "I":<in⁴>, "E":<ksi>, "L":<in> }],
  "ndof": [{ "node":1, "Dy":<DOF code vertical>, "Dphi":<DOF code rotation> }],
  "knownF": [{ "dof":<code>, "F":<force kip or moment kip·in> }],
  "knownD": [{ "dof":<code>, "D":<displacement in or rotation rad> }],
  "problemTitle": "...", "notes": "..."
}

═══ FRAME (type: "frame") ═══
{
  "type": "frame",
  "Nn": <nodes>, "Ne": <elements>, "kd": <known DOFs count>,
  "elements": [{ "e":1, "ini":1, "fin":2, "A":<in²>, "E":<ksi>, "I":<in⁴>,
                 "x1":<ini x>, "y1":<ini y>, "x2":<fin x>, "y2":<fin y> }],
  "ndof": [{ "node":1, "Dx":<DOF x>, "Dy":<DOF y>, "Dphi":<DOF rotation> }],
  "knownF": [{ "dof":<code>, "F":<force or moment> }],
  "knownD": [{ "dof":<code>, "D":<displacement or rotation> }],
  "problemTitle": "...", "notes": "..."
}

Unit conversions (always use kips and inches):
- 1 kip = 1000 lb  |  1 ft = 12 in  |  E in psi → ksi: divide by 1000
- kN/m is acceptable for spring/truss if consistent
- If the problem uses kN and mm, keep those units consistently

If you cannot confidently extract a value, use 0 as default.`

export async function extractFEMFromText(textContent, apiKey) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: `Extract FEM data from this problem:\n\n${textContent}` }]
    })
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error(err.error?.message || `API error ${response.status}`)
  }

  const data = await response.json()
  const raw = data.content[0]?.text || ''
  
  // Strip any accidental markdown fences
  const cleaned = raw.replace(/```json|```/g, '').trim()
  
  try {
    const parsed = JSON.parse(cleaned)
    parsed.source = 'ai'
    return parsed
  } catch {
    throw new Error('AI returned invalid JSON. Try again or use Excel upload.')
  }
}

export async function extractFEMFromImage(base64Data, mimeType, apiKey) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      system: SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: mimeType, data: base64Data }
          },
          { type: 'text', text: 'Extract all FEM problem data from this image/document. Return only JSON.' }
        ]
      }]
    })
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error(err.error?.message || `API error ${response.status}`)
  }

  const data = await response.json()
  const raw = data.content[0]?.text || ''
  const cleaned = raw.replace(/```json|```/g, '').trim()

  try {
    const parsed = JSON.parse(cleaned)
    parsed.source = 'ai'
    return parsed
  } catch {
    throw new Error('AI returned invalid JSON. Try again or use Excel upload.')
  }
}

export async function askAIAboutResult(question, femData, solverResult, apiKey) {
  const context = `
Problem: ${femData.problemTitle || 'FEM Beam Problem'}
Nodes: ${femData.Nn}, Elements: ${femData.Ne}
Elements: ${JSON.stringify(femData.elements)}
Displacements: ${JSON.stringify(solverResult.D_full)}
Reactions: ${JSON.stringify(solverResult.FU)}
Element forces: ${JSON.stringify(solverResult.eleResults)}
`
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 500,
      system: 'You are a FEM teaching assistant. Answer concisely in 2-4 sentences using Logan\'s textbook terminology. Reference specific numbers from the solution.',
      messages: [{
        role: 'user',
        content: `Context:\n${context}\n\nQuestion: ${question}`
      }]
    })
  })

  if (!response.ok) throw new Error('AI request failed')
  const data = await response.json()
  return data.content[0]?.text || 'No response'
}
