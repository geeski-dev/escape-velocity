import { useEffect, useState } from 'react'

export interface Lesson {
  word: string
  how: string
}

export function Perch({ name, lesson }: { name: string; lesson: Lesson | null }) {
  const [startles, setStartles] = useState(0)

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
      <p role="status">{lesson === null ? 'Nothing yet' : `${lesson.word}, ${lesson.how}`}</p>
      <p>Startled: {startles}</p>
    </section>
  )
}
