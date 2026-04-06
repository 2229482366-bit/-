import { useState } from 'react'

export type TransactionType = 'expense' | 'income'

export interface AddTransactionPayload {
  type: TransactionType
  amount: number
  category: string
  date: string
  note: string
}

interface AddTransactionProps {
  initialValues?: AddTransactionPayload
  onSubmit: (payload: AddTransactionPayload) => void
  onCancel?: () => void
  submitLabel?: string
}

const initialForm: AddTransactionPayload = {
  type: 'expense',
  amount: 0,
  category: '',
  date: '',
  note: '',
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

const isValidDateString = (date: string) => {
  if (!DATE_PATTERN.test(date)) {
    return false
  }

  const [yearText, monthText, dayText] = date.split('-')
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const parsedDate = new Date(year, month - 1, day)

  return (
    parsedDate.getFullYear() === year &&
    parsedDate.getMonth() === month - 1 &&
    parsedDate.getDate() === day
  )
}

const validateForm = (form: AddTransactionPayload) => {
  if (!Number.isFinite(form.amount)) {
    return '请输入有效金额'
  }

  if (form.amount <= 0) {
    return '金额必须大于 0'
  }

  if (!Number.isInteger(form.amount * 100)) {
    return '金额最多保留 2 位小数'
  }

  if (!form.category.trim()) {
    return '分类不能为空'
  }

  if (!form.date) {
    return '请选择日期'
  }

  if (!isValidDateString(form.date)) {
    return '日期格式不正确'
  }

  return ''
}

export function AddTransaction({
  initialValues,
  onSubmit,
  onCancel,
  submitLabel = '提交记录',
}: AddTransactionProps) {
  const [form, setForm] = useState<AddTransactionPayload>({
    ...initialForm,
    ...initialValues,
  })
  const [error, setError] = useState<string>('')

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextError = validateForm(form)
    if (nextError) {
      setError(nextError)
      return
    }

    setError('')
    onSubmit({
      ...form,
      category: form.category.trim(),
      note: form.note.trim(),
    })
    if (!initialValues) {
      setForm({ ...initialForm, date: form.date })
    }
  }

  return (
    <form className="transaction-form" onSubmit={handleSubmit}>
      <h3>{initialValues ? '编辑记录' : '添加记录'}</h3>

      <label>
        类型
        <select
          value={form.type}
          onChange={(event) =>
            setForm((prev) => ({ ...prev, type: event.target.value as TransactionType }))
          }
        >
          <option value="expense">支出</option>
          <option value="income">收入</option>
        </select>
      </label>

      <label>
        金额
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={form.amount === 0 ? '' : form.amount}
          onChange={(event) =>
            setForm((prev) => ({
              ...prev,
              amount: Number(event.target.value),
            }))
          }
          onBlur={() => setError('')}
          placeholder="请输入金额"
          required
        />
      </label>

      <label>
        分类
        <input
          type="text"
          value={form.category}
          onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))}
          onBlur={() => setError('')}
          placeholder="如：餐饮、交通、工资"
          required
        />
      </label>

      <label>
        日期
        <input
          type="date"
          value={form.date}
          onChange={(event) => setForm((prev) => ({ ...prev, date: event.target.value }))}
          onBlur={() => setError('')}
          required
        />
      </label>

      <label>
        备注
        <textarea
          value={form.note}
          onChange={(event) => setForm((prev) => ({ ...prev, note: event.target.value }))}
          placeholder="可选"
          rows={3}
        />
      </label>

      {error ? <p className="form-error">{error}</p> : null}

      <div className="form-actions">
        <button type="submit">{submitLabel}</button>
        {onCancel ? (
          <button type="button" className="button-secondary" onClick={onCancel}>
            取消
          </button>
        ) : null}
      </div>
    </form>
  )
}
