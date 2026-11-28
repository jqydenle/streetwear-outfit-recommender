import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import './NotFound.css'

export default function NotFound() {
  return (
    <div className="not-found">
      <Link to="/" className="not-found-logo">
        piece.
      </Link>

      <main className="not-found-content">
        <span className="not-found-code">404</span>

        <h1>Missing a piece.</h1>

        <p>
          The page you're looking for doesn't exist
          or may have been moved.
        </p>

        <div className="not-found-actions">
          <Link to="/" className="not-found-primary">
            <ArrowLeft size={18} />
            Back to home
          </Link>

          <Link to="/explore" className="not-found-secondary">
            Explore pieces
            <ArrowUpRight size={18} />
          </Link>
        </div>
      </main>
    </div>
  )
}
