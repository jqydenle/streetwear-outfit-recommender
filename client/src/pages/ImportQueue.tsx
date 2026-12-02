import { useState } from 'react'
import type { FormEvent } from 'react'
import { formatPrice, jsonRequest, pieceRequest, readListingForm } from '../api/pieces'
import type { CatalogPiece } from '../api/pieces'
import ListingFields from '../components/ListingFields'
import './ImportPiece.css'

export default function ImportQueue() {
  const [token, setToken] = useState('')
  const [items, setItems] = useState<CatalogPiece[] | null>(null)
  const [next, setNext] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editError, setEditError] = useState('')

  async function loadQueue(after?: string) {
    setBusy(true)
    setError('')
    try {
      const result = await pieceRequest<{ items: CatalogPiece[]; next: string | null }>(
        `/admin/imports${after ? `?after=${encodeURIComponent(after)}` : ''}`,
        { headers: { Authorization: `Bearer ${token}` } },
      )
      setEditingId(null)
      setItems(result.items)
      setNext(result.next)
    } catch (error) {
      setError((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function handleLoad(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    void loadQueue()
  }

  async function saveListing(e: FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault()
    const options = jsonRequest('PUT', readListingForm(e.currentTarget))
    setBusy(true)
    setEditError('')
    try {
      const updated = await pieceRequest<CatalogPiece>(`/admin/imports/${id}`, {
        ...options,
        headers: { ...options.headers, Authorization: `Bearer ${token}` },
      })
      setItems((current) => current?.map((item) => item.id === id ? updated : item) ?? [])
      setEditingId(null)
    } catch (error) {
      setEditError((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function review(id: string, status: 'approved' | 'rejected') {
    setBusy(true)
    setError('')
    try {
      const options = jsonRequest('PATCH', { status })
      await pieceRequest(`/admin/imports/${id}`, {
        ...options,
        headers: { ...options.headers, Authorization: `Bearer ${token}` },
      })
      setItems((current) => current?.filter((item) => item.id !== id) ?? [])
    } catch (error) {
      setError((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="import-page">
      <section className="import-heading"><h1>Review imports.</h1></section>
      <form className="import-form import-review" onSubmit={handleLoad}>
        <label>Admin token<input type="password" value={token} disabled={busy || editingId !== null} required onChange={(e) => {
          setToken(e.target.value)
          setEditingId(null)
          setItems(null)
          setNext(null)
        }} /></label>
        <button className="import-submit" disabled={busy || editingId !== null}>Load pending imports</button>
      </form>
      {error && <p className="import-error" role="alert">{error}</p>}
      {items?.length === 0 && <p className="import-message">No pending imports on this page.</p>}
      {items?.map((item) => editingId === item.id ? (
        <form className="import-form import-review" key={item.id} onSubmit={(e) => void saveListing(e, item.id)}>
          <fieldset disabled={busy}>
            <legend>Edit listing</legend>
            <ListingFields listing={item} />
            {editError && <p className="import-error" role="alert">{editError}</p>}
            <div className="import-review-actions">
              <button className="import-submit" type="submit">{busy ? 'Saving…' : 'Save changes'}</button>
              <button className="import-secondary" type="button" onClick={() => setEditingId(null)}>Cancel</button>
            </div>
          </fieldset>
        </form>
      ) : (
        <article className="import-form import-review" key={item.id}>
          <h2>{item.name}</h2>
          <p>{[item.brand, item.category, item.price === null ? '' : formatPrice(item.price, item.currency)].filter(Boolean).join(' · ')}</p>
          <a href={item.productUrl} target="_blank" rel="noreferrer">{item.retailer}</a>
          <img src={item.imageUrl} alt={item.name} loading="lazy" referrerPolicy="no-referrer" />
          {item.description && <p>{item.description}</p>}
          {item.tags.length > 0 && <p>{item.tags.join(', ')}</p>}
          <div className="import-review-actions">
            <button className="import-secondary" disabled={busy || editingId !== null} onClick={() => {
              setEditError('')
              setEditingId(item.id)
            }}>Edit listing</button>
            <button className="import-submit" disabled={busy} onClick={() => void review(item.id, 'approved')}>Approve</button>
            <button className="import-secondary" disabled={busy} onClick={() => void review(item.id, 'rejected')}>Reject</button>
          </div>
        </article>
      ))}
      {next && <button className="import-secondary" disabled={busy || editingId !== null} onClick={() => void loadQueue(next)}>Next page</button>}
    </div>
  )
}
