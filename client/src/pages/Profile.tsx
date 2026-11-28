import { Link } from 'react-router-dom'
import { User, Heart, Bookmark, Settings, ChevronRight } from 'lucide-react'
import './Profile.css'

export default function Profile() {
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
          <h2>Make it yours.</h2>
          <p>
            Sign in to save pieces, build collections,
            and personalize your experience.
          </p>

          <div className="profile-auth-actions">
            <Link to="/login" className="profile-primary">
              Sign in
            </Link>

            <Link to="/signup" className="profile-secondary">
              Create account
            </Link>
          </div>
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
