import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link2, ArrowRight } from 'lucide-react'
import { jsonRequest, pieceRequest, readListingForm } from '../api/pieces'
import ListingFields from '../components/ListingFields'
import type { ProductPreview } from '../api/pieces'
import './ImportPiece.css'

function emptyPreview(url: string): ProductPreview {
  const productUrl = new URL(url.trim())
  if (!['https:', 'http:'].includes(productUrl.protocol) || productUrl.username || productUrl.password || productUrl.port) {
    throw new Error('Enter a valid product URL.')
  }
  return {
    productUrl: productUrl.href,
    retailer: productUrl.hostname.replace(/^www\./, ''),
    name: '', brand: '', imageUrl: '', currency: '', description: '', price: null,
  }
}

export default function ImportPiece() {
  const [url, setUrl] = useState('')
  const [preview, setPreview] = useState<ProductPreview | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function handleImport(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setMessage('')
    let draft: ProductPreview
    try {
      draft = emptyPreview(url)
    } catch {
      setError('Enter a valid product URL.')
      return
    }

    setBusy(true)
    try {
      draft = await pieceRequest<ProductPreview>('/imports/preview', jsonRequest('POST', { productUrl: draft.productUrl }))
      if (!draft.name || !draft.imageUrl) setMessage('Fill in the missing product details below.')
    } catch {
      setMessage('Autofill is unavailable. Enter the product details below.')
    } finally {
      setPreview(draft)
      setBusy(false)
    }
  }

  async function submitForReview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!preview) return
    const fields = readListingForm(e.currentTarget)
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await pieceRequest('/imports', jsonRequest('POST', {
        ...fields,
        productUrl: preview.productUrl,
      }))
      setPreview(null)
      setUrl('')
      setMessage('Submitted for review. Approved pieces appear in Explore.')
    } catch (error) {
      setError((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="import-page">
      <section className="import-heading">
        <h1>Import a piece.</h1>
        <p>Found something you love? Bring it to PIECE.</p>
      </section>

      {preview ? (
        <form className="import-form import-review" onSubmit={submitForReview}>
          <fieldset disabled={busy}>
            <legend>Review product details</legend>
            <p className="import-hint">{preview.retailer}</p>
            {preview.imageUrl && <img src={preview.imageUrl} alt="Product preview" referrerPolicy="no-referrer" />}
            <ListingFields listing={preview} />
            <button className="import-submit" type="submit">{busy ? 'Submitting…' : 'Submit for review'}</button>
            <button className="import-secondary" type="button" onClick={() => {
              setPreview(null)
              setMessage('')
              setError('')
            }}>Change product link</button>
          </fieldset>
        </form>
      ) : (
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
              onChange={(e) => setUrl(e.target.value)}
              disabled={busy}
              maxLength={2048}
              required
            />
          </div>
          <p className="import-hint">Paste a direct link to a clothing product.</p>
          <button className="import-submit" type="submit" disabled={busy || !url.trim()}>
            {busy ? 'Loading product…' : 'Preview piece'} <ArrowRight size={18} />
          </button>
        </form>
      )}
      {error && <p className="import-error" role="alert">{error}</p>}
      {message && <p className="import-message" role="status">{message}</p>}
    </div>
  )
}
