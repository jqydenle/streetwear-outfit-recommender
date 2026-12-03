import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ArrowRight } from 'lucide-react'

import { signIn } from '../api/auth'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await signIn(email, password)
      navigate('/profile', { replace: true })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Couldn’t sign in.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-content">
      <Link to="/" className="auth-mobile-logo">
        piece.
      </Link>

      <h2>Welcome back.</h2>
      <p className="auth-description">
        {location.state?.signInForFavorites ? 'Sign in to save pieces to your favorites.' : 'Sign in to your PIECE account.'}
      </p>

      <form className="auth-form" onSubmit={handleLogin}>
        <div className="auth-field">
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="password">Password</label>

          <div className="auth-password">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {error && <p className="auth-error" role="alert">{error}</p>}
        {location.state?.created && !error && <p className="auth-message" role="status">Account created. Sign in to continue.</p>}

        <button type="submit" className="auth-submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
          <ArrowRight size={18} />
        </button>
      </form>

      <p className="auth-switch">
        Don't have an account?{' '}
        <Link to="/signup">Create one</Link>
      </p>

      <Link to="/" className="auth-back">
        Back to home
      </Link>
    </div>
  )
}
