/**
 * Splits what a failed assertion threw into its message and its detail.
 *
 * chai throws one string: the assertion's own message, then `: `, then its
 * account of what was expected and found. The noted message, the one given to
 * the latest `expect` call, says where to cut. When the text doesn't start with
 * it, the whole text is the message.
 */
export function failedAssertion(
  text: string,
  notedMessage: string | undefined,
): { message: string; detail: string | null } {
  const ownMessage = `${notedMessage}: `
  if (notedMessage && text.startsWith(ownMessage)) {
    return { message: notedMessage, detail: text.slice(ownMessage.length) }
  }
  return { message: text, detail: null }
}
