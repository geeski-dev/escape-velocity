import { useState } from 'react'

export function TeachForm({ onTeach }: { onTeach: (word: string, how: string) => void }) {
  const [word, setWord] = useState('')
  const [how, setHow] = useState('')
  return (
    <div>
      <label>
        Word <input value={word} onChange={(event) => setWord(event.target.value)} />
      </label>
      <label>
        How <input value={how} onChange={(event) => setHow(event.target.value)} />
      </label>
      <button onClick={() => onTeach(word, how)}>Teach</button>
    </div>
  )
}
