import type { Piece } from '../types/piece'

export const pieceCategories = ['Tops', 'Bottoms', 'Outerwear', 'Footwear', 'Accessories']

export type ProductPreview = Omit<Piece, 'id' | 'source' | 'tags' | 'category'>
export type CatalogPiece = Piece & { createdAt: string }

export async function pieceRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, options)
  const data = await response.json().catch(() => null)
  if (!response.ok || data === null) {
    throw new Error(data?.error ?? 'Could not reach the PIECE server.')
  }
  return data
}

export function jsonRequest(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
}

export function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
  }).format(price)
}

export function readListingForm(form: HTMLFormElement) {
  const fields = Object.fromEntries(new FormData(form))
  return { ...fields, price: fields.price === '' ? null : Number(fields.price) }
}
