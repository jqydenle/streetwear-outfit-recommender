import { Link } from 'react-router-dom'
import { Heart, ArrowUpRight } from 'lucide-react'
import PieceCard from '../components/PieceCard'
import { useFavorites } from '../context/favorites'
import './Favorites.css'

export default function Favorites() {
  const { favorites } = useFavorites()
  const items = favorites.status === 'ready' ? favorites.items : []
  const signedOut = favorites.status === 'signed-out'

  return (
    <div className="favorites-page">
      <section className="favorites-heading">
        <h1>Favorites.</h1>
        <p>A collection of pieces that speak to you.</p>
      </section>

      {favorites.status === 'loading' && <p className="favorites-toolbar" role="status">Loading favorites…</p>}
      {favorites.status === 'error' && <p className="favorites-toolbar" role="alert">Couldn’t load favorites. Refresh to try again.</p>}
      {favorites.status === 'ready' && (
        <div className="favorites-toolbar" aria-live="polite">
          {items.length} saved {items.length === 1 ? 'piece' : 'pieces'}
        </div>
      )}
      {items.length > 0 && (
        <section className="piece-grid favorites-grid" aria-label="Saved pieces">
          {items.map((piece) => <PieceCard key={piece.id} piece={piece} />)}
        </section>
      )}
      {(signedOut || (favorites.status === 'ready' && items.length === 0)) && (
        <section className="favorites-empty">
          <div className="favorites-icon">
            <Heart size={36} strokeWidth={1.5} aria-hidden="true" />
          </div>
          <h2>{signedOut ? 'Sign in to see your favorites.' : 'Nothing saved yet.'}</h2>
          {!signedOut && <p>Tap the heart on any piece to save it here.</p>}
          <Link
            to={signedOut ? '/login' : '/explore'}
            state={signedOut ? { signInForFavorites: true } : undefined}
            className="favorites-button"
          >
            {signedOut ? 'Sign in' : 'Discover pieces'}
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </section>
      )}
    </div>
  )
}
