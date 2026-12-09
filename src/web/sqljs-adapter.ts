import type { BindParams, Database as SqlJsDatabase, SqlValue } from 'sql.js'

export interface StatementLike {
  get: (...params: unknown[]) => unknown
  all: (...params: unknown[]) => unknown[]
  run: (...params: unknown[]) => { changes: number; lastInsertRowid: number }
}

export interface DatabaseLike {
  prepare: (sql: string) => StatementLike
  exec: (sql: string) => void
  pragma: (sql: string) => void
  transaction: <F extends (...args: never[]) => unknown>(fn: F) => F
  close: () => void
}

function normalizeParam(value: unknown): SqlValue {
  if (value === undefined || value === null) return null
  if (typeof value === 'boolean') return value ? 1 : 0
  if (typeof value === 'number' || typeof value === 'string' || value instanceof Uint8Array) {
    return value
  }
  return String(value)
}

function normalizeParams(args: unknown[]): SqlValue[] {
  if (args.length === 1 && Array.isArray(args[0])) {
    return (args[0] as unknown[]).map(normalizeParam)
  }
  return args.map(normalizeParam)
}

export function wrapSqlJsDatabase(
  rawDb: SqlJsDatabase,
  options?: { onMutate?: () => void; noopClose?: boolean }
): DatabaseLike {
  let txDepth = 0
  const onMutate = options?.onMutate

  const wrapper: DatabaseLike = {
    prepare(sql: string): StatementLike {
      return {
        get(...args: unknown[]): unknown {
          const stmt = rawDb.prepare(sql)
          try {
            const params = normalizeParams(args)
            if (params.length > 0) stmt.bind(params as BindParams)
            if (!stmt.step()) return undefined
            return stmt.getAsObject()
          } finally {
            stmt.free()
          }
        },
        all(...args: unknown[]): unknown[] {
          const stmt = rawDb.prepare(sql)
          try {
            const params = normalizeParams(args)
            if (params.length > 0) stmt.bind(params as BindParams)
            const rows: unknown[] = []
            while (stmt.step()) {
              rows.push(stmt.getAsObject())
            }
            return rows
          } finally {
            stmt.free()
          }
        },
        run(...args: unknown[]): { changes: number; lastInsertRowid: number } {
          const stmt = rawDb.prepare(sql)
          try {
            const params = normalizeParams(args)
            stmt.run(params.length > 0 ? (params as BindParams) : undefined)
          } finally {
            stmt.free()
          }
          const changes = rawDb.getRowsModified()
          let lastInsertRowid = 0
          if (/^\s*insert\b/i.test(sql)) {
            const res = rawDb.exec('SELECT last_insert_rowid()')
            const val = res[0]?.values?.[0]?.[0]
            lastInsertRowid = typeof val === 'number' ? val : Number(val ?? 0)
          }
          if (txDepth === 0) onMutate?.()
          return { changes, lastInsertRowid }
        }
      }
    },
    exec(sql: string): void {
      rawDb.exec(sql)
      if (txDepth === 0 && !/^\s*(?:pragma|attach|detach|begin|commit|rollback)\b/i.test(sql)) {
        onMutate?.()
      }
    },
    pragma(pragmaSql: string): void {
      if (/journal_mode\s*=/i.test(pragmaSql)) return
      rawDb.exec(`PRAGMA ${pragmaSql}`)
    },
    transaction<F extends (...args: never[]) => unknown>(fn: F): F {
      return ((...args: never[]) => {
        const depth = txDepth
        txDepth += 1
        rawDb.exec(depth === 0 ? 'BEGIN' : `SAVEPOINT sp_${depth}`)
        try {
          const result = fn(...args)
          rawDb.exec(depth === 0 ? 'COMMIT' : `RELEASE SAVEPOINT sp_${depth}`)
          txDepth -= 1
          if (depth === 0) onMutate?.()
          return result
        } catch (err) {
          try {
            rawDb.exec(depth === 0 ? 'ROLLBACK' : `ROLLBACK TO SAVEPOINT sp_${depth}`)
            if (depth > 0) rawDb.exec(`RELEASE SAVEPOINT sp_${depth}`)
          } catch {
            // ignore rollback error
          }
          txDepth -= 1
          throw err
        }
      }) as F
    },
    close(): void {
      if (!options?.noopClose) {
        rawDb.close()
      }
    }
  }

  return wrapper
}
