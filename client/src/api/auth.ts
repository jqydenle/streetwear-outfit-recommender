import { jsonRequest, pieceRequest } from './pieces'

export interface Account {
  id: string
  name: string
  email: string
}

export function createAccount(name: string, email: string, password: string) {
  return pieceRequest<{ created: true }>('/auth/signup', jsonRequest('POST', { name, email, password }))
}

export function signIn(email: string, password: string) {
  return pieceRequest<{ user: Account }>('/auth/login', jsonRequest('POST', { email, password }))
}

export function getCurrentAccount(signal?: AbortSignal) {
  return pieceRequest<{ user: Account | null }>('/auth/me', { signal })
}

export function signOut() {
  return pieceRequest<{ user: null }>('/auth/logout', jsonRequest('POST', {}))
}
