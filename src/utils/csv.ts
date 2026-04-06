export interface CsvRow {
  type: string
  amount: string
  category: string
  date: string
  note: string
}

const CSV_HEADERS = ['类型', '金额', '分类', '日期', '备注']

function escapeCsvCell(value: string): string {
  const escaped = value.replaceAll('"', '""')
  return `"${escaped}"`
}

export function buildTransactionsCsv(rows: CsvRow[]): string {
  const lines = [CSV_HEADERS.map(escapeCsvCell).join(',')]

  rows.forEach((row) => {
    lines.push(
      [
        escapeCsvCell(row.type),
        escapeCsvCell(row.amount),
        escapeCsvCell(row.category),
        escapeCsvCell(row.date),
        escapeCsvCell(row.note),
      ].join(','),
    )
  })

  return `\uFEFF${lines.join('\n')}`
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = []
  let current = ''
  let inQuotes = false

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]
    const nextChar = line[index + 1]

    if (char === '"' && inQuotes && nextChar === '"') {
      current += '"'
      index += 1
      continue
    }

    if (char === '"') {
      inQuotes = !inQuotes
      continue
    }

    if (char === ',' && !inQuotes) {
      cells.push(current)
      current = ''
      continue
    }

    current += char
  }

  cells.push(current)
  return cells
}

export function parseTransactionsCsv(content: string): CsvRow[] {
  const normalized = content.replace(/^\uFEFF/, '').trim()
  if (!normalized) {
    return []
  }

  const lines = normalized
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  if (lines.length === 0) {
    return []
  }

  const header = parseCsvLine(lines[0])
  if (header.length < CSV_HEADERS.length || !CSV_HEADERS.every((item, idx) => header[idx] === item)) {
    throw new Error('CSV 表头不符合预期格式。')
  }

  return lines.slice(1).map((line, rowIndex) => {
    const cells = parseCsvLine(line)
    if (cells.length < CSV_HEADERS.length) {
      throw new Error(`第 ${rowIndex + 2} 行字段数不足。`)
    }

    return {
      type: cells[0],
      amount: cells[1],
      category: cells[2],
      date: cells[3],
      note: cells[4],
    }
  })
}
