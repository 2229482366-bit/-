import { useEffect, useState } from 'react'
import type { AppSettings, CurrencyCode, DateFormat } from '@/utils/settings'
import { getAppSettings, saveAppSettings } from '@/utils/settings'

export function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(() => getAppSettings())

  useEffect(() => {
    saveAppSettings(settings)
    window.dispatchEvent(new Event('settings-updated'))
  }, [settings])

  return (
    <section>
      <h2>设置</h2>
      <p>可配置全局币种与日期展示格式，保存后立即生效。</p>

      <form className="settings-form">
        <label>
          币种
          <select
            value={settings.currency}
            onChange={(event) =>
              setSettings((prev) => ({
                ...prev,
                currency: event.target.value as CurrencyCode,
              }))
            }
          >
            <option value="CNY">人民币 (CNY)</option>
            <option value="USD">美元 (USD)</option>
            <option value="EUR">欧元 (EUR)</option>
          </select>
        </label>

        <label>
          日期格式
          <select
            value={settings.dateFormat}
            onChange={(event) =>
              setSettings((prev) => ({
                ...prev,
                dateFormat: event.target.value as DateFormat,
              }))
            }
          >
            <option value="yyyy-mm-dd">YYYY-MM-DD</option>
            <option value="dd/mm/yyyy">DD/MM/YYYY</option>
            <option value="mm/dd/yyyy">MM/DD/YYYY</option>
          </select>
        </label>
      </form>
    </section>
  )
}
