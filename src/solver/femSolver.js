// ── Pure math helpers ──────────────────────────────────────────────
export function zeros(r, c) {
  return Array.from({ length: r }, () => Array(c).fill(0))
}

export function matMul(A, B) {
  const r = A.length, c = B[0].length, k = B.length
  const C = zeros(r, c)
  for (let i = 0; i < r; i++)
    for (let j = 0; j < c; j++)
      for (let l = 0; l < k; l++)
        C[i][j] += A[i][l] * B[l][j]
  return C
}

export function vecToMat(v) { return v.map(x => [x]) }
export function matToVec(m) { return m.map(r => r[0]) }

export function submatrix(K, r1, r2, c1, c2) {
  const res = []
  for (let i = r1; i <= r2; i++) {
    const row = []
    for (let j = c1; j <= c2; j++) row.push(K[i][j])
    res.push(row)
  }
  return res
}

// Gaussian elimination with partial pivoting
export function solveSystem(A, b) {
  const n = A.length
  const M = A.map((r, i) => [...r, b[i]])
  for (let col = 0; col < n; col++) {
    let maxRow = col
    for (let row = col + 1; row < n; row++)
      if (Math.abs(M[row][col]) > Math.abs(M[maxRow][col])) maxRow = row
    ;[M[col], M[maxRow]] = [M[maxRow], M[col]]
    const pivot = M[col][col]
    if (Math.abs(pivot) < 1e-14) throw new Error('Singular system — check boundary conditions')
    for (let j = col; j <= n; j++) M[col][j] /= pivot
    for (let row = 0; row < n; row++) {
      if (row === col) continue
      const f = M[row][col]
      for (let j = col; j <= n; j++) M[row][j] -= f * M[col][j]
    }
  }
  return M.map(r => r[n])
}

// ── Spring element stiffness (Ch. 2) ─────────────────────────────
// [k] = k * [1 -1; -1 1]  (2×2, axial only)
export function kSpring2x2(k) {
  return [[k, -k], [-k, k]]
}

// ── Truss element stiffness in LOCAL coords (Ch. 3) ──────────────
// [k_local] = (AE/L) * [1 -1; -1 1]
export function kTrussLocal(A, E, L) {
  const c = (A * E) / L
  return [[c, -c], [-c, c]]
}

// ── Truss element transformation matrix T (Ch. 3) ────────────────
// T = [C S 0 0; -S C 0 0; 0 0 C S; 0 0 -S C]  (4×4)
// where C = cosθ, S = sinθ
export function tTruss(C, S) {
  return [
    [ C,  S, 0, 0],
    [-S,  C, 0, 0],
    [ 0,  0, C, S],
    [ 0,  0,-S, C]
  ]
}

// ── Truss element stiffness in GLOBAL coords (Ch. 3) ─────────────
// [K_global] = T^T * [k_local_4x4] * T
export function kTrussGlobal(A, E, L, C, S) {
  const c = (A * E) / L
  const C2 = C * C, S2 = S * S, CS = C * S
  return [
    [ c*C2,  c*CS, -c*C2, -c*CS],
    [ c*CS,  c*S2, -c*CS, -c*S2],
    [-c*C2, -c*CS,  c*C2,  c*CS],
    [-c*CS, -c*S2,  c*CS,  c*S2]
  ]
}

// ── Frame element stiffness in LOCAL coords (Ch. 5) ──────────────
// 6×6: combines axial (AE/L) + bending (EI beam terms)
// DOF order per node: [u (axial), v (transverse), φ (rotation)]
export function kFrameLocal(A, E, I, L) {
  const a = (A * E) / L
  const c = (E * I) / (L * L * L)
  return [
    [ a,       0,          0,        -a,       0,          0        ],
    [ 0,  12*c,       6*L*c,         0,  -12*c,       6*L*c        ],
    [ 0,   6*L*c,  4*L*L*c,         0,   -6*L*c,  2*L*L*c        ],
    [-a,       0,          0,         a,       0,          0        ],
    [ 0, -12*c,      -6*L*c,         0,   12*c,      -6*L*c        ],
    [ 0,   6*L*c,  2*L*L*c,         0,   -6*L*c,  4*L*L*c        ]
  ]
}

// ── Frame element transformation matrix (Ch. 5) ──────────────────
// 6×6 transformation: [T] maps local to global
// C=cosθ, S=sinθ (θ = angle from global X to local x')
export function tFrame(C, S) {
  return [
    [ C,  S, 0,  0,  0, 0],
    [-S,  C, 0,  0,  0, 0],
    [ 0,  0, 1,  0,  0, 0],
    [ 0,  0, 0,  C,  S, 0],
    [ 0,  0, 0, -S,  C, 0],
    [ 0,  0, 0,  0,  0, 1]
  ]
}

// ── Frame element stiffness in GLOBAL coords (Ch. 5) ─────────────
// [K_global] = T^T * [k_local] * T
export function kFrameGlobal(A, E, I, L, C, S) {
  const kl = kFrameLocal(A, E, I, L)
  const T  = tFrame(C, S)
  const Tt = T[0].map((_, i) => T.map(r => r[i])) // transpose
  return matMul(matMul(Tt, kl), T)
}

// ── Beam element stiffness (Euler-Bernoulli) ──────────────────────
export function kBeam4x4(I, E, L) {
  const c = (E * I) / (L * L * L)
  return [
    [12 * c,    6 * L * c,  -12 * c,   6 * L * c],
    [6 * L * c, 4 * L * L * c, -6 * L * c, 2 * L * L * c],
    [-12 * c,  -6 * L * c,   12 * c,  -6 * L * c],
    [6 * L * c, 2 * L * L * c, -6 * L * c, 4 * L * L * c]
  ]
}

// ── Main FEM solver ───────────────────────────────────────────────
export function solveBeam(data) {
  const { Nn, Ne, kd, elements, ndof, knownF, knownD } = data
  const ud = 2 * Nn - kd
  const N = 2 * Nn

  // Build ndofMap: node -> { Dy (0-indexed), Dphi (0-indexed) }
  const ndofMap = {}
  ndof.forEach(r => { ndofMap[r.node] = { Dy: r.Dy - 1, Dphi: r.Dphi - 1 } })

  // Assemble global K
  const K = zeros(N, N)
  elements.forEach(el => {
    const k = kBeam4x4(el.I, el.E, el.L)
    const ini = el.ini, fin = el.fin
    const EI = [
      ndofMap[ini].Dy, ndofMap[ini].Dphi,
      ndofMap[fin].Dy, ndofMap[fin].Dphi
    ]
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        K[EI[i]][EI[j]] += k[i][j]
  })

  // Partition
  const K11 = submatrix(K, 0, ud - 1, 0, ud - 1)
  const K12 = submatrix(K, 0, ud - 1, ud, N - 1)
  const K21 = submatrix(K, ud, N - 1, 0, ud - 1)
  const K22 = submatrix(K, ud, N - 1, ud, N - 1)

  const FK = knownF.map(r => r.F)
  const DK = knownD.map(r => r.D)

  // IndTerm = FK - K12*DK
  const K12_DK = matToVec(matMul(K12, vecToMat(DK)))
  const IndTerm = FK.map((v, i) => v - K12_DK[i])

  // Solve
  const DU = solveSystem(K11, IndTerm)

  // Reactions
  const K21_DU = matToVec(matMul(K21, vecToMat(DU)))
  const K22_DK = matToVec(matMul(K22, vecToMat(DK)))
  const FU = K21_DU.map((v, i) => v + K22_DK[i])

  // Full D
  const D_full = new Array(N)
  DU.forEach((v, i) => { D_full[i] = v })
  DK.forEach((v, i) => { D_full[ud + i] = v })

  // Element end forces
  const eleResults = elements.map(el => {
    const k = kBeam4x4(el.I, el.E, el.L)
    const ini = el.ini, fin = el.fin
    const EI = [
      ndofMap[ini].Dy, ndofMap[ini].Dphi,
      ndofMap[fin].Dy, ndofMap[fin].Dphi
    ]
    const d_local = EI.map(i => D_full[i])
    const f_local = matToVec(matMul(k, vecToMat(d_local)))
    return { e: el.e, L: el.L, f1y: f_local[0], m1: f_local[1], f2y: f_local[2], m2: f_local[3] }
  })

  // DOF labels
  const dofLabels = {}
  ndof.forEach(r => {
    dofLabels[r.Dy - 1] = { name: `v${r.node}`, unit: 'in', node: r.node }
    dofLabels[r.Dphi - 1] = { name: `φ${r.node}`, unit: 'rad', node: r.node }
  })

  // SFD / BMD chart data
  const sfdPoints = [], bmdPoints = [], deflPoints = []
  let xOff = 0
  eleResults.forEach(el => {
    const L = el.L
    sfdPoints.push({ x: xOff, y: el.f1y }, { x: xOff + L, y: el.f1y })
    for (let p = 0; p <= 20; p++) {
      const xr = (p / 20) * L
      bmdPoints.push({ x: xOff + xr, y: el.m1 + el.f1y * xr })
    }
    const ini = elements.find(e => e.e === el.e).ini
    const fin = elements.find(e => e.e === el.e).fin
    const v1 = D_full[ndofMap[ini].Dy], phi1 = D_full[ndofMap[ini].Dphi]
    const v2 = D_full[ndofMap[fin].Dy], phi2 = D_full[ndofMap[fin].Dphi]
    for (let p = 0; p <= 30; p++) {
      const xi = p / 30, x = xi * L
      const H1 = 1 - 3 * xi * xi + 2 * xi * xi * xi
      const H2 = L * xi * (1 - xi) * (1 - xi)
      const H3 = 3 * xi * xi - 2 * xi * xi * xi
      const H4 = L * xi * xi * (xi - 1)
      deflPoints.push({ x: xOff + x, y: H1 * v1 + H2 * phi1 + H3 * v2 + H4 * phi2 })
    }
    xOff += L
  })

  // Equilibrium check
  const sumFy = FU.filter((_, i) => dofLabels[ud + i]?.name.startsWith('v'))
    .reduce((a, v) => a + v, 0) + knownF.reduce((a, k) => a + k.F, 0)

  return { K, K11, K12, K21, K22, FK, DK, IndTerm, DU, FU, D_full, eleResults, dofLabels, sfdPoints, bmdPoints, deflPoints, ud, N, sumFy }
}

// ── Spring Assembler / Solver (Ch. 2) ────────────────────────────
// data: { Nn, Ne, kd, elements:[{e,ini,fin,k}], ndof:[{node,Dx}],
//         knownF:[{dof,F}], knownD:[{dof,D}] }
export function solveSpring(data) {
  const { Nn, Ne, kd, elements, ndof, knownF, knownD } = data
  const N  = Nn          // 1 DOF per node
  const ud = N - kd      // unknown DOFs

  // ndofMap: node -> global DOF index (0-based)
  const ndofMap = {}
  ndof.forEach(r => { ndofMap[r.node] = r.Dx - 1 })

  // Assemble global K
  const K = zeros(N, N)
  elements.forEach(el => {
    const k  = kSpring2x2(el.k)
    const EI = [ndofMap[el.ini], ndofMap[el.fin]]
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++)
        K[EI[i]][EI[j]] += k[i][j]
  })

  // Partition & solve (same pattern as beam)
  const K11 = submatrix(K, 0, ud-1, 0, ud-1)
  const K12 = submatrix(K, 0, ud-1, ud, N-1)
  const K21 = submatrix(K, ud, N-1, 0, ud-1)
  const K22 = submatrix(K, ud, N-1, ud, N-1)

  const FK = knownF.map(r => r.F)
  const DK = knownD.map(r => r.D)

  const K12_DK  = matToVec(matMul(K12, vecToMat(DK)))
  const IndTerm = FK.map((v, i) => v - K12_DK[i])
  const DU      = solveSystem(K11, IndTerm)

  const K21_DU = matToVec(matMul(K21, vecToMat(DU)))
  const K22_DK = matToVec(matMul(K22, vecToMat(DK)))
  const FU     = K21_DU.map((v, i) => v + K22_DK[i])

  const D_full = new Array(N)
  DU.forEach((v, i) => { D_full[i] = v })
  DK.forEach((v, i) => { D_full[ud + i] = v })

  // Element end forces: f = k * [u_ini, u_fin]^T
  const eleResults = elements.map(el => {
    const k   = kSpring2x2(el.k)
    const EI  = [ndofMap[el.ini], ndofMap[el.fin]]
    const d   = EI.map(i => D_full[i])
    const f   = matToVec(matMul(k, vecToMat(d)))
    return { e: el.e, ini: el.ini, fin: el.fin, k: el.k,
             uini: d[0], ufin: d[1], fix: f[0], fjx: f[1] }
  })

  // DOF labels
  const dofLabels = {}
  ndof.forEach(r => { dofLabels[r.Dx - 1] = { name: `u${r.node}`, unit: 'm or in', node: r.node } })

  // Equilibrium check
  const sumFx = FU.reduce((a, v) => a + v, 0) + FK.reduce((a, v) => a + v, 0)

  return { K, K11, K12, K21, K22, FK, DK, IndTerm, DU, FU, D_full,
           eleResults, dofLabels, ud, N, sumFx }
}

// ── Truss Solver (Ch. 3) ─────────────────────────────────────────
// data: { Nn, Ne, kd, elements:[{e,ini,fin,A,E,x1,y1,x2,y2}],
//         ndof:[{node,Dx,Dy}], knownF:[{dof,F}], knownD:[{dof,D}] }
export function solveTruss(data) {
  const { Nn, Ne, kd, elements, ndof, knownF, knownD } = data
  const N  = 2 * Nn      // 2 DOFs per node (x,y)
  const ud = N - kd

  // ndofMap: node -> { Dx (0-based), Dy (0-based) }
  const ndofMap = {}
  ndof.forEach(r => { ndofMap[r.node] = { Dx: r.Dx - 1, Dy: r.Dy - 1 } })

  // Compute angle & length for each element
  const eleGeo = elements.map(el => {
    const dx = el.x2 - el.x1
    const dy = el.y2 - el.y1
    const L  = Math.sqrt(dx*dx + dy*dy)
    const C  = dx / L
    const S  = dy / L
    return { ...el, L, C, S }
  })

  // Assemble global K
  const K = zeros(N, N)
  eleGeo.forEach(el => {
    const kg = kTrussGlobal(el.A, el.E, el.L, el.C, el.S)
    const EI = [
      ndofMap[el.ini].Dx, ndofMap[el.ini].Dy,
      ndofMap[el.fin].Dx, ndofMap[el.fin].Dy
    ]
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        K[EI[i]][EI[j]] += kg[i][j]
  })

  // Partition & solve
  const K11 = submatrix(K, 0, ud-1, 0, ud-1)
  const K12 = submatrix(K, 0, ud-1, ud, N-1)
  const K21 = submatrix(K, ud, N-1, 0, ud-1)
  const K22 = submatrix(K, ud, N-1, ud, N-1)

  const FK = knownF.map(r => r.F)
  const DK = knownD.map(r => r.D)

  const K12_DK  = matToVec(matMul(K12, vecToMat(DK)))
  const IndTerm = FK.map((v, i) => v - K12_DK[i])
  const DU      = solveSystem(K11, IndTerm)

  const K21_DU = matToVec(matMul(K21, vecToMat(DU)))
  const K22_DK = matToVec(matMul(K22, vecToMat(DK)))
  const FU     = K21_DU.map((v, i) => v + K22_DK[i])

  const D_full = new Array(N)
  DU.forEach((v, i) => { D_full[i] = v })
  DK.forEach((v, i) => { D_full[ud + i] = v })

  // Element results: local forces, stress, strain
  const eleResults = eleGeo.map(el => {
    const EI = [
      ndofMap[el.ini].Dx, ndofMap[el.ini].Dy,
      ndofMap[el.fin].Dx, ndofMap[el.fin].Dy
    ]
    const d_global = EI.map(i => D_full[i])
    const T  = tTruss(el.C, el.S)
    const d_local = matToVec(matMul(T, vecToMat(d_global)))
    const delta = d_local[2] - d_local[0]           // elongation
    const strain = delta / el.L
    const stress = el.E * strain
    const force  = el.A * stress                     // axial force
    return { e: el.e, ini: el.ini, fin: el.fin,
             L: el.L, C: el.C, S: el.S,
             angle: Math.atan2(el.S, el.C) * 180 / Math.PI,
             delta, strain, stress, force }
  })

  // DOF labels
  const dofLabels = {}
  ndof.forEach(r => {
    dofLabels[r.Dx - 1] = { name: `u${r.node}`, unit: 'in/m', node: r.node, dir: 'x' }
    dofLabels[r.Dy - 1] = { name: `v${r.node}`, unit: 'in/m', node: r.node, dir: 'y' }
  })

  const sumFx = FU.filter((_, i) => dofLabels[ud+i]?.dir === 'x').reduce((a,v) => a+v, 0)
               + FK.filter((_, i) => dofLabels[i]?.dir === 'x').reduce((a,v) => a+v, 0)
  const sumFy = FU.filter((_, i) => dofLabels[ud+i]?.dir === 'y').reduce((a,v) => a+v, 0)
               + FK.filter((_, i) => dofLabels[i]?.dir === 'y').reduce((a,v) => a+v, 0)

  return { K, K11, K12, K21, K22, FK, DK, IndTerm, DU, FU, D_full,
           eleResults, eleGeo, dofLabels, ud, N, sumFx, sumFy }
}

// ── Frame Solver (Ch. 5) ──────────────────────────────────────────
// data: { Nn, Ne, kd, elements:[{e,ini,fin,A,E,I,x1,y1,x2,y2}],
//         ndof:[{node,Dx,Dy,Dphi}], knownF:[{dof,F}], knownD:[{dof,D}] }
export function solveFrame(data) {
  const { Nn, Ne, kd, elements, ndof, knownF, knownD } = data
  const N  = 3 * Nn      // 3 DOFs per node (x, y, rotation)
  const ud = N - kd

  // ndofMap: node -> { Dx, Dy, Dphi } (0-based)
  const ndofMap = {}
  ndof.forEach(r => {
    ndofMap[r.node] = { Dx: r.Dx - 1, Dy: r.Dy - 1, Dphi: r.Dphi - 1 }
  })

  // Geometry
  const eleGeo = elements.map(el => {
    const dx = el.x2 - el.x1
    const dy = el.y2 - el.y1
    const L  = Math.sqrt(dx*dx + dy*dy)
    const C  = dx / L
    const S  = dy / L
    return { ...el, L, C, S }
  })

  // Assemble global K
  const K = zeros(N, N)
  eleGeo.forEach(el => {
    const kg = kFrameGlobal(el.A, el.E, el.I, el.L, el.C, el.S)
    const EI = [
      ndofMap[el.ini].Dx, ndofMap[el.ini].Dy, ndofMap[el.ini].Dphi,
      ndofMap[el.fin].Dx, ndofMap[el.fin].Dy, ndofMap[el.fin].Dphi
    ]
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++)
        K[EI[i]][EI[j]] += kg[i][j]
  })

  // Partition & solve
  const K11 = submatrix(K, 0, ud-1, 0, ud-1)
  const K12 = submatrix(K, 0, ud-1, ud, N-1)
  const K21 = submatrix(K, ud, N-1, 0, ud-1)
  const K22 = submatrix(K, ud, N-1, ud, N-1)

  const FK = knownF.map(r => r.F)
  const DK = knownD.map(r => r.D)

  const K12_DK  = matToVec(matMul(K12, vecToMat(DK)))
  const IndTerm = FK.map((v, i) => v - K12_DK[i])
  const DU      = solveSystem(K11, IndTerm)

  const K21_DU = matToVec(matMul(K21, vecToMat(DU)))
  const K22_DK = matToVec(matMul(K22, vecToMat(DK)))
  const FU     = K21_DU.map((v, i) => v + K22_DK[i])

  const D_full = new Array(N)
  DU.forEach((v, i) => { D_full[i] = v })
  DK.forEach((v, i) => { D_full[ud + i] = v })

  // Element end forces in LOCAL coords
  const eleResults = eleGeo.map(el => {
    const T  = tFrame(el.C, el.S)
    const EI = [
      ndofMap[el.ini].Dx, ndofMap[el.ini].Dy, ndofMap[el.ini].Dphi,
      ndofMap[el.fin].Dx, ndofMap[el.fin].Dy, ndofMap[el.fin].Dphi
    ]
    const d_global = EI.map(i => D_full[i])
    const d_local  = matToVec(matMul(T, vecToMat(d_global)))
    const kl       = kFrameLocal(el.A, el.E, el.I, el.L)
    const f_local  = matToVec(matMul(kl, vecToMat(d_local)))
    return {
      e: el.e, ini: el.ini, fin: el.fin, L: el.L,
      angle: Math.atan2(el.S, el.C) * 180 / Math.PI,
      // local end forces: [N1, V1, M1, N2, V2, M2]
      N1: f_local[0], V1: f_local[1], M1: f_local[2],
      N2: f_local[3], V2: f_local[4], M2: f_local[5]
    }
  })

  // DOF labels
  const dofLabels = {}
  ndof.forEach(r => {
    dofLabels[r.Dx   - 1] = { name: `u${r.node}`,  unit: 'in/m', node: r.node, dir: 'x'   }
    dofLabels[r.Dy   - 1] = { name: `v${r.node}`,  unit: 'in/m', node: r.node, dir: 'y'   }
    dofLabels[r.Dphi - 1] = { name: `φ${r.node}`,  unit: 'rad',  node: r.node, dir: 'phi' }
  })

  return { K, K11, K12, K21, K22, FK, DK, IndTerm, DU, FU, D_full,
           eleResults, eleGeo, dofLabels, ud, N }
}
