import type { Piece } from '../types/piece'
import { jsonRequest, pieceRequest } from './pieces'

const path = '/auth/favorites'

export async function getFavorites(signal: AbortSignal) {
  const response = await fetch(`/api${path}`, { signal })
  if (response.status === 401) return null
  if (!response.ok) throw new Error('Couldn’t load your favorites.')
  const { items }: { items: Piece[] } = await response.json()
  return items
}

export function saveFavorite(id: string) {
  return pieceRequest<{ item: Piece }>(`${path}/${encodeURIComponent(id)}`, jsonRequest('PUT', {}))
}

export function removeFavorite(id: string) {
  return pieceRequest<{ removed: true }>(`${path}/${encodeURIComponent(id)}`, jsonRequest('DELETE', {}))
}
