import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import FavoriteButton from '../components/FavoriteButton'
import type { Piece } from '../types/piece'
import './PieceDetail.css'

type DetailResult =
  | { status: 'ready'; piece: Piece }
  | { status: 'missing' | 'error' }

function PieceContent({ id }: { id: string }) {
  const [result, setResult] = useState<DetailResult | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadPiece() {
      try {
        const response = await fetch(`/api/pieces/${encodeURIComponent(id)}`, {
          signal: controller.signal,
        })
        if (response.status === 400 || response.status === 404) {
          setResult({ status: 'missing' })
          return
        }
        if (!response.ok) throw new Error('Piece request failed')

        const piece: Piece = await response.json()
        if (!controller.signal.aborted) setResult({ status: 'ready', piece })
      } catch {
        if (!controller.signal.aborted) setResult({ status: 'error' })
      }
    }

    void loadPiece()
    return () => controller.abort()
  }, [id])

  if (!result) return <p role="status">Loading piece…</p>
  if (result.status === 'missing') return <p>Piece not found.</p>
  if (result.status !== 'ready') return <p role="alert">Couldn’t load this piece. Refresh to try again.</p>

  const { piece } = result
  const hasShopLink = /^https?:\/\//i.test(piece.productUrl)

  return (
    <section className="piece-content">
      <div className="piece-image">
        {piece.imageUrl && (
          <img src={piece.imageUrl} alt={piece.name}
            onError={(event) => { event.currentTarget.hidden = true }}
          />
        )}
      </div>
      <div className="piece-info">
        <p>{piece.brand} · {piece.category}</p>
        <h1>{piece.name}</h1>
        {piece.price !== null && <p>{piece.currency} {piece.price.toFixed(2)}</p>}
        {piece.description && <p>{piece.description}</p>}
        <FavoriteButton piece={piece} showLabel />
        {hasShopLink && (
          <a className="piece-shop" href={piece.productUrl} target="_blank" rel="noreferrer">
            Shop at {piece.retailer || 'retailer'}
          </a>
        )}
      </div>
    </section>
  )
}

export default function PieceDetail() {
  const { id } = useParams<{ id: string }>()

  return (
    <div className="piece-detail">
      <Link to="/explore" className="piece-back">
        <ArrowLeft size={18} />
        Back to explore
      </Link>
      {id ? <PieceContent key={id} id={id} /> : <p>Piece not found.</p>}
    </div>
  )
}
