import { useState } from 'react'
import { Perch, type Lesson } from './Perch'
import { TeachForm } from './TeachForm'

export function App({ name }: { name: string }) {
  const [lesson, setLesson] = useState<Lesson | null>(null)
  return (
    <main>
      <Perch name={name} lesson={lesson} />
      <TeachForm onTeach={(word, how) => setLesson({ word, how })} />
    </main>
  )
}
