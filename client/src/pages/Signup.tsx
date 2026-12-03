import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ArrowRight } from 'lucide-react'

import { createAccount } from '../api/auth'

export default function Signup() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSignup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')


    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (!/\p{Lu}/u.test(password) || !/\p{Ll}/u.test(password)
      || !/[0-9]/.test(password) || !/[\p{P}\p{S}]/u.test(password)) {
      setError('Include an uppercase letter, a lowercase letter, a number, and a special character.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setBusy(true)
    try {
      await createAccount(name, email, password)
      navigate('/login', { replace: true, state: { created: true } })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Couldn’t create your account.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-content">
      <Link to="/" className="auth-mobile-logo">
        piece.
      </Link>

      <h2>Make it yours.</h2>
      <p className="auth-description">
        Create an account and start discovering your style.
      </p>

      <form className="auth-form" onSubmit={handleSignup}>
        <div className="auth-field">
          <label htmlFor="name">Full name</label>
          <input
            id="name"
            type="text"
            placeholder="Your name"
            autoComplete="name"
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            maxLength={254}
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
              placeholder="Create a password"
              aria-describedby="password-requirements"
              autoComplete="new-password"
              maxLength={128}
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
          <ul className="auth-password-requirements" id="password-requirements">
            <li>At least 8 characters</li>
            <li>One uppercase letter</li>
            <li>One lowercase letter</li>
            <li>One number</li>
            <li>One special character (e.g. ! or #)</li>
          </ul>
        </div>

        <div className="auth-field">
          <label htmlFor="confirm-password">
            Confirm password
          </label>

          <input
            id="confirm-password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Re-enter your password"
            autoComplete="new-password"
            maxLength={128}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>

        {error && (
          <p className="auth-error" role="alert">{error}</p>
        )}

        <button type="submit" className="auth-submit" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
          <ArrowRight size={18} />
        </button>
      </form>

      <p className="auth-switch">
        Already have an account?{' '}
        <Link to="/login">Sign in</Link>
      </p>

      <Link to="/" className="auth-back">
        Back to home
      </Link>
    </div>
  )
}
