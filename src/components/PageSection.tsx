import type { PropsWithChildren, ReactNode } from 'react'

interface PageSectionProps extends PropsWithChildren {
  title: string
  description?: string
  actions?: ReactNode
}

export function PageSection({ title, description, actions, children }: PageSectionProps) {
  return (
    <section>
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
      {actions ? <div>{actions}</div> : null}
      {children}
    </section>
  )
}
