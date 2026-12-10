import initSqlJs, { type Database as SqlJsDatabase, type SqlJsStatic } from 'sql.js'
import { BANK_SCHEMA, USER_SCHEMA } from '../../electron/db/schema'
import { wrapSqlJsDatabase, type DatabaseLike } from './sqljs-adapter'

const IDB_NAME = 'zx-study-web'
const IDB_STORE = 'sqlite'
const IDB_USER_KEY = 'study-platform.db'

let sqlModule: SqlJsStatic | null = null
let userRawDb: SqlJsDatabase | null = null
let userDbWrapper: DatabaseLike | null = null
let bankDbWrapper: DatabaseLike | null = null
let initPromise: Promise<DatabaseLike> | null = null
let saveTimer: number | null = null
let freshDb = false

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Cannot open the browser local database'))
  })
}

async function readUserDbBytes(): Promise<Uint8Array | null> {
  try {
    const idb = await openIdb()
    return await new Promise<Uint8Array | null>((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, 'readonly')
      const req = tx.objectStore(IDB_STORE).get(IDB_USER_KEY)
      req.onsuccess = () => {
        const val = req.result
        resolve(val instanceof Uint8Array ? val : null)
      }
      req.onerror = () => reject(req.error)
    })
  } catch {
    return null
  }
}

async function writeUserDbBytes(bytes: Uint8Array): Promise<void> {
  try {
    const idb = await openIdb()
    await new Promise<void>((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).put(bytes, IDB_USER_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch (error) {
    console.warn('[web-db] Failed to save local study records', error)
  }
}

function scheduleSave(): void {
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer)
  }
  saveTimer = window.setTimeout(() => {
    saveTimer = null
    void flushBrowserDb()
  }, 120)
}

export async function flushBrowserDb(): Promise<void> {
  if (!userRawDb) return
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer)
    saveTimer = null
  }
  const exported = userRawDb.export()
  await writeUserDbBytes(exported)
}

async function fetchBankBytes(): Promise<Uint8Array> {
  const gzUrl = new URL('./bank.db.gz', window.location.href).href
  const response = await fetch(gzUrl)
  if (!response.ok) {
    throw new Error(`Failed to load the question bank (HTTP ${response.status})`)
  }
  if (!response.body || typeof DecompressionStream === 'undefined') {
    throw new Error('This browser cannot decompress the question bank. Please use the latest Chrome / Edge / Safari')
  }
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  const buffer = await new Response(stream).arrayBuffer()
  return new Uint8Array(buffer)
}

function prefixBankSchema(sql: string): string {
  return sql
    .replace(/CREATE (?:UNIQUE )?INDEX IF NOT EXISTS [^\n]*\n/g, '')
    .replace(/ REFERENCES \w+\(id\)( ON DELETE CASCADE)?/g, '')
    .replace(/CREATE TABLE IF NOT EXISTS (\w+)/g, 'CREATE TABLE IF NOT EXISTS bank.$1')
}

function migrateUserColumns(target: DatabaseLike): void {
  const columns = target.prepare('PRAGMA table_info(print_template)').all() as { name: string }[]
  if (!columns.some((column) => column.name === 'user_id')) {
    target.exec('ALTER TABLE print_template ADD COLUMN user_id INTEGER')
  }
  target.exec('CREATE INDEX IF NOT EXISTS idx_print_template_user ON print_template(user_id)')
}

function attachBankDatabase(SQL: SqlJsStatic, target: SqlJsDatabase, bankBytes: Uint8Array): void {
  const sourceBankDb = new SQL.Database(bankBytes)
  bankDbWrapper = wrapSqlJsDatabase(sourceBankDb, { noopClose: true })

  target.exec("ATTACH DATABASE ':memory:' AS bank")
  const emscriptenSql = SQL as unknown as {
    cwrap: <R extends (...args: never[]) => number>(
      ident: string,
      returnType: string,
      argTypes: string[]
    ) => R
  }
  const backupInit = emscriptenSql.cwrap<
    (dest: number, destName: string, src: number, srcName: string) => number
  >('sqlite3_backup_init', 'number', ['number', 'string', 'number', 'string'])
  const backupStep = emscriptenSql.cwrap<(backup: number, pages: number) => number>(
    'sqlite3_backup_step',
    'number',
    ['number', 'number']
  )
  const backupFinish = emscriptenSql.cwrap<(backup: number) => number>(
    'sqlite3_backup_finish',
    'number',
    ['number']
  )

  const destPtr = (target as unknown as { db: number }).db
  const srcPtr = (sourceBankDb as unknown as { db: number }).db
  const backup = backupInit(destPtr, 'bank', srcPtr, 'main')
  if (!backup) {
    throw new Error('Failed to mount the question bank in memory')
  }
  try {
    backupStep(backup, -1)
  } finally {
    backupFinish(backup)
  }
}

export function initBrowserDb(): Promise<DatabaseLike> {
  if (userDbWrapper) return Promise.resolve(userDbWrapper)
  if (initPromise) return initPromise

  initPromise = (async () => {
    const wasmUrl = new URL('./sql-wasm.wasm', window.location.href).href
    const [SQL, bankBytes, savedUserBytes] = await Promise.all([
      initSqlJs({ locateFile: () => wasmUrl }),
      fetchBankBytes(),
      readUserDbBytes()
    ])
    sqlModule = SQL
    freshDb = !savedUserBytes

    const rawUser = savedUserBytes ? new SQL.Database(savedUserBytes) : new SQL.Database()
    userRawDb = rawUser
    const wrapper = wrapSqlJsDatabase(rawUser, { onMutate: scheduleSave })

    wrapper.pragma('foreign_keys = ON')
    wrapper.exec(USER_SCHEMA)
    migrateUserColumns(wrapper)

    attachBankDatabase(SQL, rawUser, bankBytes)
    wrapper.pragma('foreign_keys = OFF')
    wrapper.exec(prefixBankSchema(BANK_SCHEMA))
    wrapper.pragma('foreign_keys = ON')

    window.addEventListener('pagehide', () => {
      void flushBrowserDb()
    })

    userDbWrapper = wrapper
    if (freshDb) {
      await flushBrowserDb()
    }
    return wrapper
  })().catch((error) => {
    initPromise = null
    throw error
  })

  return initPromise
}

export function getDb(): DatabaseLike {
  if (!userDbWrapper) throw new Error('Browser database is not initialized')
  return userDbWrapper
}

export function getBankDb(): DatabaseLike {
  if (!bankDbWrapper) throw new Error('Question bank database is not initialized')
  return bankDbWrapper
}

export function getBankPath(): string {
  return ':browser:'
}

export function getUserDbPath(): string {
  return IDB_USER_KEY
}

export function isFreshDatabase(): boolean {
  return freshDb
}

export function closeDb(): void {
  if (userRawDb) {
    try {
      userRawDb.exec('DETACH DATABASE bank')
    } catch {
      // ignore
    }
    userRawDb.close()
    userRawDb = null
    userDbWrapper = null
    initPromise = null
  }
  void sqlModule
}
