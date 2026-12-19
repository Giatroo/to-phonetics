import { useEffect, useState, type ReactNode } from 'react'

/** Longest exit animation in index.css (.drawer-layer[data-state='closing']), plus a little slack. */
const EXIT_MS = 240

/**
 * Keeps its children mounted for the length of the exit animation after `open`
 * turns false. While closing, the layer is inert, so it can't be focused, clicked
 * or read out.
 */
export function DrawerTransition({ open, children }: { open: boolean; children: ReactNode }) {
  const [rendered, setRendered] = useState(open)
  if (open && !rendered) setRendered(true)

  useEffect(() => {
    if (open || !rendered) return
    const timer = setTimeout(() => setRendered(false), EXIT_MS)
    return () => clearTimeout(timer)
  }, [open, rendered])

  if (!rendered) return null
  return (
    <div className="drawer-layer" data-state={open ? 'open' : 'closing'} inert={!open}>
      {children}
    </div>
  )
}
