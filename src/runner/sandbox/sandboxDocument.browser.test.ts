import { expect, it } from 'vitest'
import { buildSandboxDocument } from './sandboxDocument'

// Chromium's HTML parser is the judge here, which is why this isn't a Node test.
it('runs a runtime whose source holds text that would end or swallow an inline script', async () => {
  const trouble = 'a </script> b </SCRIPT> c <!-- <script> d'
  const runtimeSource = `parent.postMessage(${JSON.stringify(trouble)}, '*')`

  const iframe = document.createElement('iframe')
  iframe.setAttribute('sandbox', 'allow-scripts')
  iframe.srcdoc = buildSandboxDocument(runtimeSource)
  const received: unknown[] = []
  const record = (message: MessageEvent) => {
    if (message.source === iframe.contentWindow) received.push(message.data)
  }
  window.addEventListener('message', record)
  const loaded = new Promise((resolve) => iframe.addEventListener('load', resolve))
  document.body.append(iframe)

  try {
    await loaded
    await expect.poll(() => received, { timeout: 500 }).toEqual([trouble])
  } finally {
    window.removeEventListener('message', record)
    iframe.remove()
  }
})
