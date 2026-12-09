import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

const ELECTRON_CONNECTION_PATH = resolve('electron/db/connection')
const ELECTRON_CONFIG_PATH = resolve('electron/config')
const ELECTRON_RUNTIME_PATH = resolve('electron/db/generators/runtime')

function normalizeId(id: string): string {
  return id.replace(/\\/g, '/').replace(/\.(ts|js|mjs|cjs)$/, '')
}

function webBridgePlugin(): Plugin {
  const exactMap = new Map<string, string>([
    [normalizeId(ELECTRON_CONNECTION_PATH), resolve('src/web/db-connection.ts')],
    [normalizeId(ELECTRON_CONFIG_PATH), resolve('src/web/config-shim.ts')],
    [normalizeId(ELECTRON_RUNTIME_PATH), resolve('src/web/runtime-shim.ts')]
  ])

  const moduleMap: Record<string, string> = {
    'better-sqlite3': resolve('src/web/better-sqlite3-shim.ts'),
    electron: resolve('src/web/electron-shim.ts'),
    'node:crypto': resolve('src/web/crypto-shim.ts'),
    crypto: resolve('src/web/crypto-shim.ts'),
    'node:fs': resolve('src/web/fs-shim.ts'),
    fs: resolve('src/web/fs-shim.ts'),
    'node:path': resolve('src/web/path-shim.ts'),
    path: resolve('src/web/path-shim.ts')
  }

  return {
    name: 'web-bridge-shims',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source in moduleMap) {
        return moduleMap[source]
      }
      if (importer && (source.startsWith('.') || source.startsWith('/'))) {
        const cleanImporter = importer.split('?')[0]
        const resolved = normalizeId(resolve(cleanImporter, '..', source))
        const hit = exactMap.get(resolved)
        if (hit) return hit
      }
      return null
    }
  }
}

export default defineConfig({
  root: '.',
  base: './',
  plugins: [vue(), webBridgePlugin()],
  resolve: {
    alias: {
      '@': resolve('src'),
      '@shared': resolve('shared'),
      '@web-bridge': resolve('src/web/ipc.ts')
    }
  },
  optimizeDeps: {
    exclude: ['better-sqlite3', 'electron']
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: resolve('index.html')
    }
  }
})
