export function Pad() {
  return (
    <main className="flex h-screen flex-col gap-3 bg-surface p-3 font-ui text-text">
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="rounded border border-border bg-panel px-4 py-1.5 text-sm text-accent hover:border-accent"
        >
          Run
        </button>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(280px,30%)] gap-3">
        <textarea
          aria-label="Code"
          spellCheck={false}
          className="resize-none rounded border border-border bg-panel p-3 font-code text-sm outline-none focus:border-accent"
        />
        <section className="flex min-h-0 flex-col rounded border border-border bg-panel">
          <h2 className="border-b border-border px-3 py-2 text-xs tracking-wide text-muted uppercase">
            Console
          </h2>
          <div
            role="log"
            aria-label="Console"
            className="min-h-0 flex-1 overflow-auto p-3 font-code text-sm whitespace-pre-wrap"
          />
        </section>
      </div>
    </main>
  )
}
