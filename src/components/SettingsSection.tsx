import type { ReactNode } from 'react'

interface Props {
  id: string
  title: string
  folded: boolean
  onToggle: (id: string, folded: boolean) => void
  children: ReactNode
}

/** A settings section that folds away under its heading. Uses details/summary, so it works with the keyboard and screen readers as is. */
export function SettingsSection({ id, title, folded, onToggle, children }: Props) {
  return (
    <details className="settings-section" open={!folded} onToggle={(e) => {
      const nowFolded = !e.currentTarget.open
      if (nowFolded !== folded) onToggle(id, nowFolded)
    }}>
      <summary>
        <h3>{title}</h3>
      </summary>
      <div className="settings-section-body">{children}</div>
    </details>
  )
}
