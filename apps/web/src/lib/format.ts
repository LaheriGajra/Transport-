export function formatInr(value: number | string | null | undefined) {
  const num = typeof value === 'number' ? value : Number(value ?? 0)
  if (Number.isNaN(num)) return '₹0'
  return `₹${num.toLocaleString('en-IN')}`
}

export function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
