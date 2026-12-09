const preloadedFiles = new Map<string, string>()

export function setPreloadedFile(pathSuffix: string, content: string): void {
  preloadedFiles.set(pathSuffix, content)
}

function findPreloaded(path: string): string | undefined {
  if (preloadedFiles.has(path)) return preloadedFiles.get(path)
  for (const [key, value] of preloadedFiles.entries()) {
    if (path.endsWith(key)) return value
  }
  return undefined
}

export function existsSync(path: string): boolean {
  return findPreloaded(path) !== undefined
}

export function readFileSync(path: string): string {
  const found = findPreloaded(path)
  if (found === undefined) {
    throw new Error(`File not preloaded in browser: ${path}`)
  }
  return found
}

export function copyFileSync(): void {
  // no-op in browser
}

export function mkdirSync(): void {
  // no-op in browser
}

export function writeFileSync(): void {
  // no-op in browser
}

export function readdirSync(): string[] {
  return []
}

export default {
  existsSync,
  readFileSync,
  copyFileSync,
  mkdirSync,
  writeFileSync,
  readdirSync,
  setPreloadedFile
}
