import type { IpcResponse } from '@shared/types'

export async function invokeWebIpc(): Promise<IpcResponse<unknown>> {
  return { code: 500, message: 'Not running in the browser environment' }
}
