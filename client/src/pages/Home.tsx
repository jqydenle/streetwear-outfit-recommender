import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import './Home.css'

export default function Home() {
  return (
    <div className="home">
      <section className="home-hero">
        <div className="hero-content">
          <span className="hero-eyebrow">
            STYLE IS PERSONAL.
          </span>

          <h1>
            Find your<br />
            next piece.
          </h1>

          <p>
            Discover clothing that speaks to you.
            Build a wardrobe that's yours.
          </p>

          <Link to="/explore" className="hero-button">
            Explore pieces
            <ArrowUpRight size={18} />
          </Link>
        </div>

        <div className="hero-collage">
          <div className="collage-item collage-one" />
          <div className="collage-item collage-two" />
          <div className="collage-item collage-three" />
          <div className="collage-item collage-four" />
        </div>
      </section>

      <section className="featured-section">
        <div className="section-heading">
          <h2>Featured pieces</h2>

          <Link to="/explore">
            View all <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="featured-grid">
          {[1, 2, 3, 4].map((id) => (
            <div className="featured-placeholder" key={id} />
          ))}
        </div>
      </section>
    </div>
  )
}
