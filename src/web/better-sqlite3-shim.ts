import { getBankDb } from './db-connection'
import type { DatabaseLike } from './sqljs-adapter'

export default class BrowserDatabaseShim {
  private readonly inner: DatabaseLike

  constructor(_path?: string, _options?: unknown) {
    this.inner = getBankDb()
  }

  prepare(sql: string) {
    return this.inner.prepare(sql)
  }

  exec(sql: string) {
    return this.inner.exec(sql)
  }

  pragma(sql: string) {
    return this.inner.pragma(sql)
  }

  transaction<F extends (...args: never[]) => unknown>(fn: F): F {
    return this.inner.transaction(fn)
  }

  close() {
    this.inner.close()
  }
}
