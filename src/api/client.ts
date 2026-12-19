import type { components } from './schema'

type ErrorBody = components['schemas']['ErrorResponse']

export class ApiError extends Error {
  code: string
  status: number

  constructor(message: string, code: string, status: number) {
    super(message)
    this.code = code
    this.status = status
  }
}

/** The connection dropped with no answer, so the server may still be working on the request. */
export class ConnectionLostError extends Error {
  constructor() {
    super('The connection to the app was lost')
  }
}

const BASE = '/api'

export function parseBody<T>(status: number, text: string): T {
  let body: { status: 'success'; data: T } | ErrorBody
  try {
    body = JSON.parse(text)
  } catch {
    // the dev proxy answers with an empty 5xx when the API is down
    throw new ApiError("Can't reach the API. Check that the backend is running.", 'API_UNREACHABLE', status)
  }
  if (body.status === 'success') return body.data
  throw new ApiError(body.error?.message ?? 'Something went wrong', body.error_code ?? 'UNKNOWN', status)
}

export async function request<T>(path: string, init?: { method?: string; json?: unknown }): Promise<T> {
  let status: number
  let text: string
  try {
    const response = await fetch(BASE + path, {
      method: init?.method,
      headers: init?.json === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: init?.json === undefined ? undefined : JSON.stringify(init.json),
    })
    status = response.status
    text = await response.text()
  } catch {
    throw new ConnectionLostError()
  }
  return parseBody<T>(status, text)
}

/** XMLHttpRequest because fetch cannot report upload progress. */
export function upload<T>(path: string, form: FormData, onProgress: (fraction: number) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', BASE + path)
    xhr.upload.onprogress = (event) => event.lengthComputable && onProgress(event.loaded / event.total)
    xhr.onerror = () => reject(new ConnectionLostError())
    xhr.onload = () => {
      try {
        resolve(parseBody<T>(xhr.status, xhr.responseText))
      } catch (error) {
        reject(error)
      }
    }
    xhr.send(form)
  })
}
