import { Link } from 'react-router-dom'
import { Heart, ArrowUpRight } from 'lucide-react'
import './Favorites.css'

export default function Favorites() {
  return (
    <div className="favorites-page">
      <section className="favorites-heading">
        <h1>Favorites.</h1>
        <p>A collection of pieces that speak to you.</p>
      </section>

      <div className="favorites-toolbar">
        <span>0 saved pieces</span>
      </div>

      <section className="favorites-empty">
        <div className="favorites-icon">
          <Heart size={36} strokeWidth={1.5} />
        </div>

        <h2>Nothing saved yet.</h2>

        <p>
          Save the pieces you love and build
          a collection that's uniquely yours.
        </p>

        <Link to="/explore" className="favorites-button">
          Discover pieces
          <ArrowUpRight size={18} />
        </Link>
      </section>
    </div>
  )
}
