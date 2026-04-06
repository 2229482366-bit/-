import { NavLink } from 'react-router-dom'
import type { PropsWithChildren } from 'react'

export function AppLayout({ children }: PropsWithChildren) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>项目基础框架</h1>
        <nav className="app-nav" aria-label="主导航">
          <NavLink to="/" end>
            首页
          </NavLink>
          <NavLink to="/settings">设置</NavLink>
          <NavLink to="/about">关于</NavLink>
        </nav>
      </header>
      <main className="app-main">{children}</main>
    </div>
  )
}
