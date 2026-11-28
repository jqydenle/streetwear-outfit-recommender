import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link2, ArrowRight, Clipboard, ScanSearch, Bookmark } from 'lucide-react'
import './ImportPiece.css'

export default function ImportPiece() {
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  function handleImport(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setMessage('')

    try {
      const parsedUrl = new URL(url.trim())

      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        throw new Error('Invalid protocol')
      }

      setMessage('Valid URL. Product extraction is not connected yet.')
    } catch {
      setError('Please enter a valid product URL.')
    }
  }

  return (
    <div className="import-page">
      <section className="import-heading">
        <h1>Import a piece.</h1>
        <p>Found something you love? Bring it to PIECE.</p>
      </section>

      <form className="import-form" onSubmit={handleImport}>
        <label htmlFor="product-url">Product URL</label>

        <div className="import-input">
          <Link2 size={20} />

          <input
            id="product-url"
            type="text"
            inputMode="url"
            placeholder="https://..."
            value={url}
            onChange={(e) => {
              setUrl(e.target.value)
              setError('')
              setMessage('')
            }}
            required
          />
        </div>

        <p className="import-hint">
          Paste a direct link to a clothing product.
        </p>

        {error && (
          <p className="import-error" role="alert">{error}</p>
        )}

        {message && (
          <p className="import-message" role="status">{message}</p>
        )}

        <button
          className="import-submit"
          type="submit"
          disabled={!url.trim()}
        >
          Import piece
          <ArrowRight size={18} />
        </button>
      </form>

      <section className="import-steps">
        <div className="import-step">
          <Clipboard size={24} strokeWidth={1.5} />
          <h3>Paste a link</h3>
          <p>Copy a product URL from a clothing retailer.</p>
        </div>

        <div className="import-step">
          <ScanSearch size={24} strokeWidth={1.5} />
          <h3>Review details</h3>
          <p>Review the extracted product information.</p>
        </div>

        <div className="import-step">
          <Bookmark size={24} strokeWidth={1.5} />
          <h3>Save your piece</h3>
          <p>Add the piece to your personal collection.</p>
        </div>
      </section>
    </div>
  )
}
