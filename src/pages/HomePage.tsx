import { useEffect, useState } from 'react'
import type { ChangeEvent } from 'react'
import { AddTransaction } from '@/components/AddTransaction'
import { PageSection } from '@/components/PageSection'
import type { AddTransactionPayload } from '@/components/AddTransaction'
import { buildTransactionsCsv, parseTransactionsCsv } from '@/utils/csv'
import { formatAmount, formatDate, getAppSettings } from '@/utils/settings'

interface TransactionRecord extends AddTransactionPayload {
  id: string
}

type TransactionFilter = 'all' | 'expense' | 'income'
interface MonthlySummaryItem {
  month: string
  income: number
  expense: number
}

const STORAGE_KEY = 'transactions.v1'

function isTransactionRecord(value: unknown): value is TransactionRecord {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Record<string, unknown>

  return (
    typeof candidate.id === 'string' &&
    (candidate.type === 'expense' || candidate.type === 'income') &&
    typeof candidate.amount === 'number' &&
    typeof candidate.category === 'string' &&
    typeof candidate.date === 'string' &&
    typeof candidate.note === 'string'
  )
}

export function HomePage() {
  const [transactions, setTransactions] = useState<TransactionRecord[]>(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) {
      return []
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(stored)
    } catch (error) {
      console.error('交易记录解析失败，已清理无效缓存。', error)
      localStorage.removeItem(STORAGE_KEY)
      return []
    }

    if (!Array.isArray(parsed) || !parsed.every(isTransactionRecord)) {
      console.error('交易记录结构无效，已清理无效缓存。')
      localStorage.removeItem(STORAGE_KEY)
      return []
    }

    return parsed
  })
  const [filter, setFilter] = useState<TransactionFilter>('all')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [keyword, setKeyword] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [importError, setImportError] = useState('')
  const [settings, setSettings] = useState(() => getAppSettings())

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions))
  }, [transactions])

  useEffect(() => {
    const syncSettings = () => {
      setSettings(getAppSettings())
    }

    window.addEventListener('storage', syncSettings)
    window.addEventListener('settings-updated', syncSettings)

    return () => {
      window.removeEventListener('storage', syncSettings)
      window.removeEventListener('settings-updated', syncSettings)
    }
  }, [])

  const handleTransactionSubmit = (payload: AddTransactionPayload) => {
    if (editingId) {
      setTransactions((prev) =>
        prev.map((item) => (item.id === editingId ? { ...item, ...payload } : item)),
      )
      setEditingId(null)
      return
    }

    const nextRecord: TransactionRecord = {
      id: crypto.randomUUID(),
      ...payload,
    }
    setTransactions((prev) => [nextRecord, ...prev])
  }

  const handleDelete = (id: string) => {
    setTransactions((prev) => prev.filter((item) => item.id !== id))
    if (editingId === id) {
      setEditingId(null)
    }
  }

  const latestRecord = transactions[0] ?? null
  const incomeTotal = transactions
    .filter((item) => item.type === 'income')
    .reduce((sum, item) => sum + item.amount, 0)
  const expenseTotal = transactions
    .filter((item) => item.type === 'expense')
    .reduce((sum, item) => sum + item.amount, 0)
  const balance = incomeTotal - expenseTotal
  const normalizedKeyword = keyword.trim().toLowerCase()
  const filteredTransactions = transactions.filter((item) => {
    if (filter !== 'all' && item.type !== filter) {
      return false
    }

    if (startDate && item.date < startDate) {
      return false
    }

    if (endDate && item.date > endDate) {
      return false
    }

    if (!normalizedKeyword) {
      return true
    }

    const content = `${item.category} ${item.note}`.toLowerCase()
    return content.includes(normalizedKeyword)
  })
  const monthlySummary = transactions.reduce<Record<string, MonthlySummaryItem>>((acc, item) => {
    const month = item.date.slice(0, 7)
    if (!month) {
      return acc
    }

    if (!acc[month]) {
      acc[month] = {
        month,
        income: 0,
        expense: 0,
      }
    }

    if (item.type === 'income') {
      acc[month].income += item.amount
    } else {
      acc[month].expense += item.amount
    }

    return acc
  }, {})
  const monthlySummaryList = Object.values(monthlySummary).sort((a, b) =>
    a.month > b.month ? -1 : 1,
  )
  const monthlyMaxValue = monthlySummaryList.reduce(
    (max, item) => Math.max(max, item.income, item.expense),
    0,
  )
  const editingRecord =
    editingId === null ? null : transactions.find((item) => item.id === editingId) ?? null

  const handleExportCsv = () => {
    if (filteredTransactions.length === 0) {
      return
    }

    const csv = buildTransactionsCsv(
      filteredTransactions.map((item) => ({
        type: item.type === 'expense' ? '支出' : '收入',
        amount: item.amount.toFixed(2),
        category: item.category,
        date: item.date,
        note: item.note,
      })),
    )

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `transactions-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleClearAll = () => {
    setTransactions([])
    setEditingId(null)
  }

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) {
      return
    }

    let text: string
    try {
      text = await file.text()
    } catch (error) {
      setImportError('读取文件失败，请重试。')
      console.error('读取 CSV 文件失败。', error)
      return
    }

    let rows: ReturnType<typeof parseTransactionsCsv>
    try {
      rows = parseTransactionsCsv(text)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'CSV 解析失败。'
      setImportError(message)
      return
    }

    const nextRecords: TransactionRecord[] = []
    for (const row of rows) {
      const type = row.type === '收入' ? 'income' : row.type === '支出' ? 'expense' : null
      const amount = Number(row.amount)
      if (!type || Number.isNaN(amount) || amount <= 0) {
        setImportError('CSV 包含无效数据，请检查类型与金额。')
        return
      }

      nextRecords.push({
        id: crypto.randomUUID(),
        type,
        amount,
        category: row.category.trim(),
        date: row.date,
        note: row.note.trim(),
      })
    }

    setImportError('')
    setTransactions(nextRecords)
    setEditingId(null)
  }

  return (
    <PageSection title="首页" description="可添加交易记录，数据会自动保存到本地。">

      <div className="stats-grid">
        <article className="stat-card">
          <h3>总收入</h3>
          <p className="stat-value income">{formatAmount(incomeTotal, settings.currency)}</p>
        </article>
        <article className="stat-card">
          <h3>总支出</h3>
          <p className="stat-value expense">{formatAmount(expenseTotal, settings.currency)}</p>
        </article>
        <article className="stat-card">
          <h3>结余</h3>
          <p className={`stat-value ${balance >= 0 ? 'income' : 'expense'}`}>
            {formatAmount(balance, settings.currency)}
          </p>
        </article>
      </div>

      <section className="data-management">
        <h3>数据管理</h3>
        <div className="data-management-actions">
          <label className="import-button">
            导入 CSV
            <input type="file" accept=".csv,text/csv" onChange={handleImportFile} />
          </label>
          <button type="button" className="danger-button" onClick={handleClearAll}>
            清空全部记录
          </button>
        </div>
        {importError ? <p className="form-error">{importError}</p> : null}
      </section>

      <section className="monthly-summary">
        <h3>月度汇总</h3>
        {monthlySummaryList.length === 0 ? (
          <p>暂无月度数据</p>
        ) : (
          <ul>
            {monthlySummaryList.map((item) => {
              const incomeWidth = monthlyMaxValue === 0 ? 0 : (item.income / monthlyMaxValue) * 100
              const expenseWidth =
                monthlyMaxValue === 0 ? 0 : (item.expense / monthlyMaxValue) * 100

              return (
                <li key={item.month}>
                  <div className="monthly-meta">
                    <strong>{item.month}</strong>
                    <span>结余：{formatAmount(item.income - item.expense, settings.currency)}</span>
                  </div>
                  <div className="monthly-bars">
                    <div className="bar-row">
                      <label>收入 {formatAmount(item.income, settings.currency)}</label>
                      <div className="bar-track">
                        <div className="bar-fill income" style={{ width: `${incomeWidth}%` }} />
                      </div>
                    </div>
                    <div className="bar-row">
                      <label>支出 {formatAmount(item.expense, settings.currency)}</label>
                      <div className="bar-track">
                        <div className="bar-fill expense" style={{ width: `${expenseWidth}%` }} />
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <AddTransaction
        key={editingRecord?.id ?? 'new-transaction'}
        initialValues={editingRecord ?? undefined}
        onSubmit={handleTransactionSubmit}
        onCancel={editingRecord ? () => setEditingId(null) : undefined}
        submitLabel={editingRecord ? '保存修改' : '提交记录'}
      />

      {latestRecord ? (
        <div className="record-preview">
          <h3>最近一次提交</h3>
          <p>类型：{latestRecord.type === 'expense' ? '支出' : '收入'}</p>
          <p>金额：{formatAmount(latestRecord.amount, settings.currency)}</p>
          <p>分类：{latestRecord.category}</p>
          <p>日期：{formatDate(latestRecord.date, settings.dateFormat)}</p>
          <p>备注：{latestRecord.note || '无'}</p>
        </div>
      ) : null}

      <div className="transactions-list">
        <div className="transactions-list-head">
          <h3>记录列表（{filteredTransactions.length}）</h3>
          <button
            type="button"
            className="export-button"
            onClick={handleExportCsv}
            disabled={filteredTransactions.length === 0}
          >
            导出 CSV
          </button>
          <div className="list-filters">
            <label>
              筛选类型
              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value as TransactionFilter)}
              >
                <option value="all">全部</option>
                <option value="expense">仅支出</option>
                <option value="income">仅收入</option>
              </select>
            </label>
            <label>
              开始日期
              <input
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />
            </label>
            <label>
              结束日期
              <input
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </label>
            <label>
              关键词
              <input
                type="text"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="分类或备注"
              />
            </label>
          </div>
        </div>
        {filteredTransactions.length === 0 ? (
          <p>暂无记录</p>
        ) : (
          <ul>
            {filteredTransactions.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>{item.type === 'expense' ? '支出' : '收入'}</strong>
                  <span>
                    {' '}
                    · {item.category} · {formatAmount(item.amount, settings.currency)} ·{' '}
                    {formatDate(item.date, settings.dateFormat)}
                  </span>
                  {item.note ? <p>备注：{item.note}</p> : null}
                </div>
                <div className="record-actions">
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => setEditingId(item.id)}
                  >
                    编辑
                  </button>
                  <button type="button" onClick={() => handleDelete(item.id)}>
                    删除
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PageSection>
  )
}
