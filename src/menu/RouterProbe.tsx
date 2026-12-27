import { useLayoutEffect } from 'react'
import { useLocation, useNavigate, type NavigateFunction } from 'react-router'

interface RouterProbeProps {
  onLocation: (path: string, navigate: NavigateFunction) => void
}

/** Tells a test where the router is, and hands it the way to move it. Only tests use this. */
export function RouterProbe({ onLocation }: RouterProbeProps) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  // A layout effect, so the test has heard by the time the new screen is in the document.
  useLayoutEffect(() => onLocation(pathname, navigate), [onLocation, pathname, navigate])
  return null
}
