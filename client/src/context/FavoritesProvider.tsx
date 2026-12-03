import { useEffect, useState, type ReactNode } from 'react'
import { getFavorites, removeFavorite, saveFavorite } from '../api/favorites'
import { favoritesContext, type FavoritesState } from './favorites'

export default function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<FavoritesState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    getFavorites(controller.signal).then((items) => {
      if (controller.signal.aborted) return
      setFavorites((current) => {
        if (current.status !== 'loading') return current
        return items === null ? { status: 'signed-out' } : { status: 'ready', items }
      })
    }).catch(() => {
      if (controller.signal.aborted) return
      setFavorites((current) => current.status === 'loading' ? { status: 'error' } : current)
    })
    return () => controller.abort()
  }, [])

  async function toggleFavorite(id: string, saved: boolean) {
    let item = null
    if (saved) {
      await removeFavorite(id)
    } else {
      item = (await saveFavorite(id)).item
    }
    setFavorites((current) => {
      if (current.status !== 'ready') return current
      const others = current.items.filter((piece) => piece.id !== id)
      return { status: 'ready', items: item ? [item, ...others] : others }
    })
  }

  function clearFavorites() {
    setFavorites({ status: 'signed-out' })
  }

  return (
    <favoritesContext.Provider value={{ favorites, toggleFavorite, clearFavorites }}>
      {children}
    </favoritesContext.Provider>
  )
}
