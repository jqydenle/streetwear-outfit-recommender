import { Link, Outlet } from 'react-router-dom'
import '../styles/auth.css'

export default function AuthLayout() {
  return (
    <div className="auth-layout">
      <div className="auth-brand">
        <Link to="/" className="auth-logo">
          piece.
        </Link>

        <div className="auth-brand-content">
          <span>STYLE IS PERSONAL.</span>
          <h1>
            Your style.<br />
            Your pieces.
          </h1>
          <p>
            Discover, collect, and curate clothing
            that feels like you.
          </p>
        </div>

        <span className="auth-brand-footer">
          Made for the people.
        </span>
      </div>

      <main className="auth-main">
        <Outlet />
      </main>
    </div>
  )
}
