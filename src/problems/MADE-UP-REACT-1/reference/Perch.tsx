import { useEffect, useState } from 'react'

export interface Lesson {
  word: string
  how: string
}

export function Perch({ name, lesson }: { name: string; lesson: Lesson | null }) {
  const [said, setSaid] = useState<Lesson | null>(null)
  const [startles, setStartles] = useState(0)

  useEffect(() => {
    if (lesson === null) return
    const timer = setTimeout(() => setSaid(lesson), 1_000)
    return () => clearTimeout(timer)
  }, [lesson])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setStartles((count) => count + 1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <section>
      <h1>{name} the parrot</h1>
      <p role="status">{said === null ? 'Nothing yet' : `${said.word}, ${said.how}`}</p>
      <p>Startled: {startles}</p>
    </section>
  )
}
