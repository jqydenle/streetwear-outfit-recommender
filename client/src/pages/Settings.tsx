import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  User,
  SlidersHorizontal,
  Shield,
  Bell,
  ChevronRight,
} from 'lucide-react'
import './Settings.css'

export default function Settings() {
  return (
    <div className="settings-page">
      <Link to="/profile" className="settings-back">
        <ArrowLeft size={18} />
        Back to profile
      </Link>

      <section className="settings-heading">
        <h1>Settings.</h1>
        <p>Make PIECE work for you.</p>
      </section>

      <section className="settings-section">
        <h2>Account</h2>

        <Link to="/login" className="settings-item">
          <User size={22} />

          <div>
            <h3>Account information</h3>
            <p>Manage your name, email, and password.</p>
          </div>

          <ChevronRight size={18} />
        </Link>
      </section>

      <section className="settings-section">
        <h2>Preferences</h2>

        <div className="settings-item">
          <SlidersHorizontal size={22} />

          <div>
            <h3>Style preferences</h3>
            <p>Personalize your clothing recommendations.</p>
          </div>

          <span className="settings-status">Coming soon</span>
        </div>

        <div className="settings-item">
          <Bell size={22} />

          <div>
            <h3>Notifications</h3>
            <p>Manage product and account updates.</p>
          </div>

          <span className="settings-status">Coming soon</span>
        </div>
      </section>

      <section className="settings-section">
        <h2>Privacy & security</h2>

        <div className="settings-item">
          <Shield size={22} />

          <div>
            <h3>Privacy settings</h3>
            <p>Manage your personal data and account security.</p>
          </div>

          <span className="settings-status">Coming soon</span>
        </div>
      </section>

      <footer className="settings-footer">
        <span>piece.</span>
        <p>Version 0.1.0</p>
      </footer>
    </div>
  )
}
