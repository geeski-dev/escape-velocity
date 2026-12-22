/** Resolves with a greeting a moment later, on the real clock. */
export function greet(name: string): Promise<string> {
  return new Promise((resolve) => setTimeout(() => resolve(`Hello, ${name}`), 20))
}
