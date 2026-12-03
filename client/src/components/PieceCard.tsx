import { Link } from 'react-router-dom'
import type { Piece } from '../types/piece'
import FavoriteButton from './FavoriteButton'
import './PieceCard.css'

export default function PieceCard({ piece }: { piece: Piece }) {
  return (
    <article className="piece-card">
      <Link to={`/piece/${encodeURIComponent(piece.id)}`}>
        <div className="piece-card-image">
          {piece.imageUrl && (
            <img src={piece.imageUrl} alt="" loading="lazy"
              onError={(event) => { event.currentTarget.hidden = true }}
            />
          )}
        </div>
        <p>{piece.brand}</p>
        <h2>{piece.name}</h2>
        {piece.price !== null && <p>{piece.currency} {piece.price.toFixed(2)}</p>}
      </Link>
      <FavoriteButton piece={piece} />
    </article>
  )
}
