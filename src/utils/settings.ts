export type CurrencyCode = 'CNY' | 'USD' | 'EUR'
export type DateFormat = 'yyyy-mm-dd' | 'dd/mm/yyyy' | 'mm/dd/yyyy'

export interface AppSettings {
  currency: CurrencyCode
  dateFormat: DateFormat
}

const SETTINGS_KEY = 'app-settings.v1'

const defaultSettings: AppSettings = {
  currency: 'CNY',
  dateFormat: 'yyyy-mm-dd',
}

function isAppSettings(value: unknown): value is AppSettings {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Record<string, unknown>
  const validCurrency = candidate.currency === 'CNY' || candidate.currency === 'USD' || candidate.currency === 'EUR'
  const validDateFormat =
    candidate.dateFormat === 'yyyy-mm-dd' ||
    candidate.dateFormat === 'dd/mm/yyyy' ||
    candidate.dateFormat === 'mm/dd/yyyy'

  return validCurrency && validDateFormat
}

export function getAppSettings(): AppSettings {
  const stored = localStorage.getItem(SETTINGS_KEY)
  if (!stored) {
    return defaultSettings
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(stored)
  } catch (error) {
    console.error('应用设置解析失败，已恢复默认设置。', error)
    localStorage.removeItem(SETTINGS_KEY)
    return defaultSettings
  }

  if (!isAppSettings(parsed)) {
    console.error('应用设置结构无效，已恢复默认设置。')
    localStorage.removeItem(SETTINGS_KEY)
    return defaultSettings
  }

  return parsed
}

export function saveAppSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

export function formatAmount(value: number, currency: CurrencyCode): string {
  const locale = currency === 'CNY' ? 'zh-CN' : currency === 'USD' ? 'en-US' : 'de-DE'
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatDate(value: string, dateFormat: DateFormat): string {
  if (!value || value.length < 10) {
    return value
  }

  const [year, month, day] = value.split('-')
  if (!year || !month || !day) {
    return value
  }

  if (dateFormat === 'yyyy-mm-dd') {
    return `${year}-${month}-${day}`
  }

  if (dateFormat === 'dd/mm/yyyy') {
    return `${day}/${month}/${year}`
  }

  return `${month}/${day}/${year}`
}
