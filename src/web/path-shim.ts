export function join(...parts: string[]): string {
  return parts
    .filter((p) => p.length > 0)
    .join('/')
    .replace(/\/+/g, '/')
}

export function resolve(...parts: string[]): string {
  return join(...parts)
}

export default { join, resolve }
