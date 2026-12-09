const { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { gzipSync } = require('node:zlib')

const root = join(__dirname, '..')
const distDir = join(root, 'dist')
const bankSource = join(root, 'build', 'bank.db')
const bankTarget = join(distDir, 'bank.db.gz')
const wasmSource = join(root, 'node_modules', 'sql.js', 'dist', 'sql-wasm-browser.wasm')
const wasmTarget = join(distDir, 'sql-wasm.wasm')

if (!existsSync(distDir)) {
  mkdirSync(distDir, { recursive: true })
}

if (!existsSync(bankSource)) {
  throw new Error('Missing build/bank.db; run npm run seed:build first')
}

if (!existsSync(wasmSource)) {
  throw new Error('Missing node_modules/sql.js/dist/sql-wasm-browser.wasm')
}

console.log('[web-assets] compressing build/bank.db -> dist/bank.db.gz ...')
const bankBytes = readFileSync(bankSource)
const gzipped = gzipSync(bankBytes, { level: 9 })
writeFileSync(bankTarget, gzipped)
copyFileSync(wasmSource, wasmTarget)

const MAX_EDGEONE_FILE_BYTES = 25 * 1024 * 1024
function checkSizes(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      checkSizes(full)
    } else {
      const size = statSync(full).size
      if (size > MAX_EDGEONE_FILE_BYTES) {
        throw new Error(`File exceeds EdgeOne 25MB limit: ${full} (${(size / 1024 / 1024).toFixed(2)} MB)`)
      }
    }
  }
}

checkSizes(distDir)
console.log(
  `[web-assets] ready: bank.db.gz (${(gzipped.length / 1024 / 1024).toFixed(2)} MB), sql-wasm.wasm (${(statSync(wasmTarget).size / 1024).toFixed(0)} KB)`
)
