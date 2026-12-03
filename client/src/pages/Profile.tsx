import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { User, Heart, Bookmark, Settings, ChevronRight } from 'lucide-react'
import { getCurrentAccount, signOut, type Account } from '../api/auth'
import { useFavorites } from '../context/favorites'
import './Profile.css'

export default function Profile() {
  const { clearFavorites } = useFavorites()
  const [account, setAccount] = useState<Account | null>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    getCurrentAccount(controller.signal).then(({ user }) => {
      if (!controller.signal.aborted) setAccount(user)
    }).catch(() => {
      if (!controller.signal.aborted) setError('Couldn’t load your profile. Refresh to try again.')
    })
    return () => controller.abort()
  }, [])

  async function handleSignOut() {
    setBusy(true)
    setError('')
    try {
      await signOut()
      clearFavorites()
      setAccount(null)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Couldn’t sign out.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="profile-page">
      <section className="profile-heading">
        <h1>Profile.</h1>
        <p>Your style. Your space.</p>
      </section>

      <section className="profile-account">
        <div className="profile-avatar">
          <User size={40} strokeWidth={1.5} />
        </div>

        <div className="profile-info">
          {account === undefined && !error && <p role="status">Loading profile…</p>}
          {account && (
            <>
              <h2>{account.name}</h2>
              <p>{account.email}</p>
              <div className="profile-auth-actions">
                <button type="button" className="profile-secondary" disabled={busy} onClick={handleSignOut}>
                  {busy ? 'Signing out…' : 'Sign out'}
                </button>
              </div>
            </>
          )}
          {account === null && (
            <>
              <h2>Make it yours.</h2>
              <div className="profile-auth-actions">
                <Link to="/login" className="profile-primary">Sign in</Link>
                <Link to="/signup" className="profile-secondary">Create account</Link>
              </div>
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </div>
      </section>

      <section className="profile-menu">
        <h2>Your space</h2>

        <Link to="/favorites" className="profile-menu-item">
          <Heart size={22} />

          <div>
            <h3>Favorites</h3>
            <p>Discover your saved pieces.</p>
          </div>

          <ChevronRight size={20} />
        </Link>

        <Link to="/import" className="profile-menu-item">
          <Bookmark size={22} />

          <div>
            <h3>Import a piece</h3>
            <p>Add clothing from your favorite retailers.</p>
          </div>

          <ChevronRight size={20} />
        </Link>

        <Link to="/settings" className="profile-menu-item">
          <Settings size={22} />

          <div>
            <h3>Settings</h3>
            <p>Manage your account and preferences.</p>
          </div>

          <ChevronRight size={20} />
        </Link>
      </section>
    </div>
  )
}
