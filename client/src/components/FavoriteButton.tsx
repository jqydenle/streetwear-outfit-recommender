import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { useFavorites } from '../context/favorites'
import type { Piece } from '../types/piece'
import './FavoriteButton.css'

export default function FavoriteButton({
  piece, showLabel = false,
}: { piece: Pick<Piece, 'id' | 'name'>; showLabel?: boolean }) {
  const { favorites, toggleFavorite } = useFavorites()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const saved = favorites.status === 'ready' && favorites.items.some((item) => item.id === piece.id)

  async function handleClick() {
    if (favorites.status === 'signed-out') {
      navigate('/login', { state: { signInForFavorites: true } })
      return
    }
    setBusy(true)
    setError('')
    try {
      await toggleFavorite(piece.id, saved)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Couldn’t update your favorites.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="favorite-control">
      <button
        type="button"
        className="favorite-toggle"
        aria-label={`Favorite ${piece.name}`}
        aria-pressed={saved}
        title={saved ? 'Remove from favorites' : 'Save to favorites'}
        disabled={busy || favorites.status === 'loading' || favorites.status === 'error'}
        onClick={handleClick}
      >
        <Heart size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
        {showLabel && (saved ? 'Saved' : 'Save')}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
