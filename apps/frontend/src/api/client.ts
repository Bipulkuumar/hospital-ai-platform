import type { ApiErrorBody } from '../types/api'

const BASE_URL = '/api'

export class ApiError extends Error {
  readonly statusCode: number
  readonly details: string[]
  readonly errorName: string

  constructor(statusCode: number, message: string, details: string[] = [], errorName = 'Error') {
    super(message)
    this.name = 'ApiError'
    this.statusCode = statusCode
    this.details = details
    this.errorName = errorName
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.details.length > 0 ? error.details.join(' • ') : error.message
  }
  if (error instanceof Error) {
    return error.message
  }
  return 'An unexpected error occurred. Please try again.'
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options
  const headers: Record<string, string> = {
    Accept: 'application/json',
  }

  let serializedBody: string | undefined
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    serializedBody = JSON.stringify(body)
  }

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: serializedBody,
      signal,
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err
    }
    throw new ApiError(
      0,
      'Unable to reach the hospital backend API at http://localhost:3001. Verify the NestJS server is running.',
      [],
      'NetworkError',
    )
  }

  if (!response.ok) {
    let parsed: Partial<ApiErrorBody> | null
    const text = await response.text()
    try {
      parsed = JSON.parse(text) as Partial<ApiErrorBody>
    } catch {
      parsed = null
    }

    const rawMessage = parsed?.message
    const details = Array.isArray(rawMessage)
      ? rawMessage.filter((m): m is string => typeof m === 'string')
      : []
    const message =
      typeof rawMessage === 'string'
        ? rawMessage
        : details.length > 0
          ? details[0]
          : `Request failed with status ${response.status}`

    throw new ApiError(response.status, message, details, parsed?.error ?? response.statusText)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const contentType = response.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    return (await response.json()) as T
  }
  return (await response.text()) as T
}
