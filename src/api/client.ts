import type { IpcResponse } from '@shared/types'

/**
 * 所有数据访问都经过主进程 IPC，渲染层不直接接触数据库。
 * 统一响应结构：{ code, message, data }，non-200 responses throw the error message.
 */
export async function invoke<T>(channel: string, payload?: unknown): Promise<T> {
  // contextBridge 只接受可结构化克隆的数据，Vue 的响应式代理需要先转为普通对象
  const plain = payload === undefined ? undefined : (JSON.parse(JSON.stringify(payload)) as unknown)
  let response: IpcResponse<T>
  if (window.studyAPI) {
    response = (await window.studyAPI.invoke(channel, plain)) as IpcResponse<T>
  } else {
    const { invokeWebIpc } = await import('@web-bridge')
    response = (await invokeWebIpc(channel, plain)) as IpcResponse<T>
  }
  if (!response || response.code !== 200) {
    throw new Error(response?.message || 'Operation failed, please try again')
  }
  return response.data as T
}
