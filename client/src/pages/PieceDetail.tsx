import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, PackageSearch } from 'lucide-react'
import './PieceDetail.css'

export default function PieceDetail() {
  const { id } = useParams<{ id: string }>()

  return (
    <div className="piece-detail">
      <Link to="/explore" className="piece-back">
        <ArrowLeft size={18} />
        Back to explore
      </Link>

      <section className="piece-unavailable">
        <PackageSearch size={48} strokeWidth={1.2} />

        <h1>Piece details.</h1>

        <p>
          Product information will appear here once
          our product service is connected.
        </p>

        <span className="piece-id">
          Piece ID: {id}
        </span>

        <Link to="/explore" className="piece-explore-button">
          Explore pieces
        </Link>
      </section>
    </div>
  )
}
