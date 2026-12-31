import { useState } from 'react'

export function TeachForm({ onTeach }: { onTeach: (word: string, how: string) => void }) {
  const [word, setWord] = useState('')
  const [how, setHow] = useState('')
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onTeach(word, how)
      }}
    >
      <label>
        Word <input value={word} onChange={(event) => setWord(event.target.value)} />
      </label>
      <label>
        How <input value={how} onChange={(event) => setHow(event.target.value)} />
      </label>
      <button>Teach</button>
    </form>
  )
}
