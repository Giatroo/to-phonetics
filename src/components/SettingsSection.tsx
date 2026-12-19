import type { ReactNode } from 'react'

interface Props {
  id: string
  title: string
  folded: boolean
  onToggle: (id: string, folded: boolean) => void
  children: ReactNode
}

/**
 * A settings section that folds away under its heading. Built on details/summary,
 * so it works with the keyboard and screen readers as is; the summary's click is
 * handled here so the saved setting, not the browser, decides whether it is open.
 */
export function SettingsSection({ id, title, folded, onToggle, children }: Props) {
  return (
    <details className="settings-section" open={!folded}>
      <summary
        onClick={(e) => {
          e.preventDefault()
          onToggle(id, !folded)
        }}
      >
        <h3>{title}</h3>
      </summary>
      <div className="settings-section-body">{children}</div>
    </details>
  )
}
