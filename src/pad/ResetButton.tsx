import { useId, useRef } from 'react'

interface ResetButtonProps {
  disabled: boolean
  /** How many files a reset puts back. */
  fileCount: number
  onConfirm: () => void
}

/** "Reset to starter", which asks before it does anything. */
export function ResetButton({ disabled, fileCount, onConfirm }: ResetButtonProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const headingId = useId()

  function confirm() {
    // Closed first: closing gives the focus back to the button, and a reset then moves it on.
    dialog.current?.close()
    onConfirm()
  }

  const buttonClass = 'rounded border border-border px-3 py-1 text-sm hover:border-accent'
  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => dialog.current?.showModal()}
        className="text-xs text-muted enabled:hover:text-accent"
      >
        Reset to starter
      </button>
      {/* Part of the page, not the browser's own `confirm`. As a modal it takes the focus,
          closes on Escape and gives the focus back, all by itself. */}
      <dialog
        ref={dialog}
        aria-labelledby={headingId}
        className="m-auto max-w-sm rounded border border-border bg-panel p-4 text-text backdrop:bg-surface/70"
      >
        <h3 id={headingId} className="font-semibold">
          Reset to starter?
        </h3>
        <p className="mt-2 text-sm text-muted">
          {fileCount === 1
            ? 'The starter replaces your code. Cmd+Z undoes it.'
            : 'The starter replaces your code in every file. Cmd+Z in a file’s tab brings that file back.'}
        </p>
        {/* Cancel submits, which closes the dialog. It is first, so it has the focus when
            this opens. */}
        <form method="dialog" className="mt-4 flex justify-end gap-3">
          <button className={buttonClass}>Cancel</button>
          <button type="button" onClick={confirm} className={`${buttonClass} text-fail`}>
            Reset
          </button>
        </form>
      </dialog>
    </>
  )
}
