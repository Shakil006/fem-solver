import * as XLSX from 'xlsx'

// Convert an Excel workbook to a clean markdown-style text
// that reads exactly like pasting a spreadsheet into a chat
export function excelToText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = e => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'array' })
        const parts = []

        wb.SheetNames.forEach(name => {
          const ws = wb.Sheets[name]
          // Convert sheet to array of arrays (rows × cols)
          const rows = XLSX.utils.sheet_to_json(ws, {
            header: 1,         // raw row arrays
            defval: '',        // empty cells = ''
            blankrows: false   // skip fully blank rows
          })
          if (!rows.length) return

          // Build a readable markdown table
          parts.push(`=== Sheet: ${name} ===`)
          rows.forEach(row => {
            // Filter trailing empty cells, join with tab-like separator
            const cells = row.map(c => (c === null || c === undefined) ? '' : String(c).trim())
            // Trim trailing empty cells
            let last = cells.length - 1
            while (last > 0 && cells[last] === '') last--
            parts.push(cells.slice(0, last + 1).join('\t|\t'))
          })
          parts.push('')
        })

        resolve(parts.join('\n'))
      } catch (err) {
        reject(new Error('Failed to parse Excel file: ' + err.message))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsArrayBuffer(file)
  })
}
