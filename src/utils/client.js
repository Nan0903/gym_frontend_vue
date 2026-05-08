export async function fetchJson(url, options) {
  const response = await fetch(url, options)
  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await response.json() : await response.text()
  if (!response.ok) {
    const message = typeof data === 'string' ? data : data.detail || JSON.stringify(data)
    throw new Error(message)
  }
  return data
}

export function statusTone(value) {
  const text = String(value || '')
  if (/正常|可用|可达|成功|完成|succeeded|success|在线|已拍摄|真实/.test(text)) return 'is-good'
  if (/失败|异常|不可达|不可用|error|failed|fail|cancel/.test(text)) return 'is-bad'
  if (/等待|未知|未|上传中|正在|中|pending|running|processing|uploaded/.test(text)) return 'is-warn'
  return 'is-neutral'
}
