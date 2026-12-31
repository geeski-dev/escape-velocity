import { Perch } from './Perch'
import { TeachForm } from './TeachForm'

export function App({ name }: { name: string }) {
  // Your code here.
  return (
    <main>
      <Perch name={name} lesson={null} />
      <TeachForm onTeach={() => {}} />
    </main>
  )
}
