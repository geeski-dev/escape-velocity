interface FilesPanelProps {
  /** The files, in the order of their editor tabs. */
  fileNames: readonly string[]
  /** The file the editor shows. */
  openFile: string
  onPick: (fileName: string) => void
}

/** What the Files tab holds: the problem's files, each a way to its editor tab. */
export function FilesPanel({ fileNames, openFile, onPick }: FilesPanelProps) {
  return (
    <ul className="flex flex-col py-2">
      {fileNames.map((name) => (
        <li key={name}>
          <button
            type="button"
            aria-current={name === openFile || undefined}
            onClick={() => onPick(name)}
            className="w-full px-3 py-1 text-left font-code text-xs wrap-anywhere text-muted hover:text-accent aria-[current]:text-text"
          >
            {name}
          </button>
        </li>
      ))}
    </ul>
  )
}
