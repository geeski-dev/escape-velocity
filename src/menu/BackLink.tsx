import { Link } from 'react-router'

export interface BackLinkProps {
  /** The path of the screen before this one. */
  to: string
  label: string
}

/** The way back from a screen to the one before it. */
export function BackLink({ to, label }: BackLinkProps) {
  return (
    <Link to={to} className="font-code text-sm text-muted hover:text-accent">
      {label}
    </Link>
  )
}
