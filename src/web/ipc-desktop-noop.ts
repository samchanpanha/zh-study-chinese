import type { IpcResponse } from '@shared/types'

export async function invokeWebIpc(): Promise<IpcResponse<unknown>> {
  return { code: 500, message: '当前不在网页环境中运行' }
}
