import { Link, NavLink } from 'react-router-dom'
import { Heart, User, Plus } from 'lucide-react'
import './Navbar.css'

export default function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          piece.
        </Link>

        <nav className="navbar-links">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/explore">Explore</NavLink>
        </nav>

        <div className="navbar-actions">
          <Link to="/profile#favorites" aria-label="Favorites">
            <Heart size={21} />
          </Link>

          <Link to="/profile" aria-label="Profile">
            <User size={21} />
          </Link>

          <Link to="/import" className="import-button">
            <Plus size={16} />
            Import piece
          </Link>
        </div>
      </div>
    </header>
  )
}
