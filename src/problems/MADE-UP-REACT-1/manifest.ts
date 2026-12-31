import type { Manifest } from '../problem'

/** MADE UP: not a practice problem. It is only on the dev-only made-up route. */
export const manifest: Manifest = {
  id: 'MADE-UP-REACT-1',
  title: 'Made-up: teach a parrot',
  type: 'practical',
  format: 'ui',
  stack: 'react-ts',
  files: ['App.tsx', 'Perch.tsx', 'TeachForm.tsx'],
  entryFile: null,
  tailwind: false,
  difficulty: 1,
  target: 10,
  window: 15,
  prompt:
    'Made up, to try the pad with React. Finish `Perch` in `Perch.tsx` and `TeachForm` in `TeachForm.tsx`, and use them in `App.tsx`: teach the parrot a word and how to say it, and it says it a second later.',
  contract: 'export function App({ name }: { name: string })',
  contractNotes: [
    'What the parrot says is in an element with the `status` role. Before its first lesson it says `Nothing yet`.',
    'Taught `Hello` and `loudly`, it says `Hello, loudly`.',
    'The form has two text boxes, labelled `Word` and `How`, and a `Teach` button.',
  ],
  core: [
    'A heading names the parrot, as `Polly the parrot`.',
    'Tab goes from `Word` to `How`, and each keeps what is typed in it.',
    'A click on `Teach` makes the parrot say the lesson **one second** later, and no sooner.',
    'Enter in either text box teaches it too.',
    'Each press of Escape startles the parrot once, and it shows how often, as `Startled: 1`.',
  ],
  requires: ['clock'],
  allowedImports: ['react'],
  pool: 'orbit',
  blockKind: 'practical',
  families: ['Made up'],
  shapes: [],
  timeBox: 10,
  chainsFrom: null,
  hints: [],
}
