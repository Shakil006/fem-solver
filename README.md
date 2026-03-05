# FEM Solver — Georgia Southern University
### CENG 7895 B · Finite Elements for Civil Engineers · Spring 2026
**Dr. Gustavo Maldonado, P.E., LEED® AP**

A browser-based Finite Element Method solver powered by Claude AI. Upload any file — Excel, PDF, Word, image — and get a complete FEM solution with SFD, BMD, deflection diagrams, and PDF export.

🔗 **Live App:** `https://YOUR-USERNAME.github.io/fem-solver`

---

## Features

| Feature | Status |
|---|---|
| Excel file parsing (standard format) | ✅ Done |
| AI extraction from PDF / Word / Image | ✅ Done |
| Euler-Bernoulli beam solver | ✅ Done |
| Global stiffness assembly & partitioning | ✅ Done |
| SFD, BMD, Deflection diagrams | ✅ Done |
| PDF export with GSU header | ✅ Done |
| Annotations & AI-explained comments | ✅ Done |
| 2D Truss elements | 🔜 Next |
| 2D Frame elements | 🔜 Next |
| Plane stress (CST, Q4) | 🔮 Future |

---

## Deploy to GitHub (5 minutes)

### 1. Fork or create repo
```bash
git clone https://github.com/YOUR-USERNAME/fem-solver
cd fem-solver
```

### 2. Push to GitHub
```bash
git add .
git commit -m "Initial deploy"
git push origin main
```

### 3. Enable GitHub Pages
- Go to your repo → **Settings** → **Pages**
- Source: **GitHub Actions**
- The workflow in `.github/workflows/deploy.yml` handles everything automatically

### 4. Done!
Your app will be live at `https://YOUR-USERNAME.github.io/fem-solver`

---

## Local Development

```bash
npm install
npm run dev
```
Open `http://localhost:5173`

---

## Using the App

### With Excel (no API key needed)
Upload any Excel file that follows the standard format:
- Rows 3-5: `# of Nodes`, `# of Elements`, `# of known displ.` with values in column D
- Rows 8+: Element table (e#, initial node, final node, I, E, L)
- Node DOF mapping (Along Y, Rot About Z)
- Known Forces and Known Displacements tables

### With AI (requires Claude API key)
1. Get a free API key at [console.anthropic.com](https://console.anthropic.com)
2. Click the 🔑 icon when the app loads and paste your key
3. Upload any PDF, Word doc, image, or CSV of a FEM problem
4. Claude reads it and extracts the data automatically

> **Security:** Your API key is stored only in your browser session memory — never sent to any server except `api.anthropic.com` directly.

---

## Excel Format Reference

```
Row 3:  # of Nodes = Nn =        [D3: value]
Row 4:  # of Elements = Ne =     [D4: value]
Row 5:  # of known displ. = kd = [D5: value]

Row 6-9: Element table
  B: e#, C: Initial Node, D: Final Node, E: I (in4), F: E (ksi), G: L (in)

Row 11-14: Node DOF mapping
  B: Node#, C: Along Y (Dy code), D: Rot About Z (Dphi code)

Row 16-19: Known Forces
  B: DOF code, C: Force (kip)

Row 21-24: Known Displacements
  B: DOF code, C: Displacement (in)
```

---

## Tech Stack
- **React + Vite** — frontend
- **Chart.js** — SFD/BMD/deflection plots
- **XLSX.js** — client-side Excel parsing
- **Claude API** (claude-sonnet-4-6) — AI file extraction & comment explanations
- **GitHub Pages** — free hosting, no server needed

---

## Textbook Reference
Logan, D.L. *A First Course in the Finite Element Method*, 6th Edition.

---

*Built for CENG 7895 B · Georgia Southern University · Spring 2026*
