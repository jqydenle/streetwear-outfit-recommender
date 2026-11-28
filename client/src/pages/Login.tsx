import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, ArrowRight } from 'lucide-react'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')

  function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage('Authentication is not connected yet.')
  }

  return (
    <div className="auth-content">
      <Link to="/" className="auth-mobile-logo">
        piece.
      </Link>

      <h2>Welcome back.</h2>
      <p className="auth-description">
        Sign in to your PIECE account.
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

        {message && (
          <p className="auth-message" role="status">{message}</p>
        )}

        <button type="submit" className="auth-submit">
          Sign in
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
