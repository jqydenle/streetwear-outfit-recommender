import { createContext, useContext } from 'react'
import type { Piece } from '../types/piece'

export type FavoritesState =
  | { status: 'loading' | 'signed-out' | 'error' }
  | { status: 'ready'; items: Piece[] }

interface FavoritesContext {
  favorites: FavoritesState
  toggleFavorite: (id: string, saved: boolean) => Promise<void>
  clearFavorites: () => void
}

export const favoritesContext = createContext<FavoritesContext | null>(null)

export function useFavorites() {
  const context = useContext(favoritesContext)
  if (!context) throw new Error('Favorites require FavoritesProvider.')
  return context
}
