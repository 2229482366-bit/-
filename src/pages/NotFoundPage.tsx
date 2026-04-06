import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section>
      <h2>404</h2>
      <p>页面不存在。</p>
      <p>
        <Link to="/">返回首页</Link>
      </p>
    </section>
  )
}
