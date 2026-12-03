import { useState } from 'react'
import type { FormEvent } from 'react'
import { formatPrice, jsonRequest, pieceRequest, readListingForm } from '../api/pieces'
import type { CatalogPiece } from '../api/pieces'
import ListingFields from '../components/ListingFields'
import './ImportPiece.css'

export default function ImportQueue() {
  const [token, setToken] = useState('')
  const [view, setView] = useState<'pending' | 'published'>('pending')
  const [items, setItems] = useState<CatalogPiece[] | null>(null)
  const [appliedSearch, setAppliedSearch] = useState('')
  const [next, setNext] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editError, setEditError] = useState('')

  async function loadQueue(search: string, after?: string) {
    setBusy(true)
    setError('')
    const query = new URLSearchParams({ view })
    if (search) query.set('search', search)
    if (after) query.set('after', after)
    try {
      const result = await pieceRequest<{ items: CatalogPiece[]; next: string | null }>(
        `/admin/imports?${query}`,
        { headers: { Authorization: `Bearer ${token}` } },
      )
      setEditingId(null)
      setItems(result.items)
      setAppliedSearch(search)
      setNext(result.next)
    } catch (error) {
      setError((error as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function handleLoad(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const search = new FormData(e.currentTarget).get('search')
    void loadQueue(typeof search === 'string' ? search.trim() : '')
  }

  async function saveListing(e: FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault()
    const published = view === 'published'
    const options = published
      ? jsonRequest('PATCH', { tags: new FormData(e.currentTarget).get('tags') })
      : jsonRequest('PUT', readListingForm(e.currentTarget))
    setBusy(true)
    setEditError('')
    try {
      const updated = await pieceRequest<CatalogPiece>(`/admin/imports/${id}${published ? '/tags' : ''}`, {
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
        <label>View
          <select value={view} disabled={busy || editingId !== null} onChange={(e) => {
            setView(e.target.value === 'published' ? 'published' : 'pending')
            setItems(null)
            setNext(null)
            setError('')
          }}>
            <option value="pending">Pending imports</option>
            <option value="published">Published catalog</option>
          </select>
        </label>
        <label>Search listings
          <input name="search" type="search" maxLength={2048} placeholder="Name, brand, retailer, or product link" disabled={busy || editingId !== null} />
        </label>
        <button className="import-submit" disabled={busy || editingId !== null}>{busy ? 'Working…' : 'Search listings'}</button>
      </form>
      {error && <p className="import-error" role="alert">{error}</p>}
      {items?.length === 0 && <p className="import-message">{appliedSearch ? `No listings match “${appliedSearch}”.` : `No ${view === 'published' ? 'published listings' : 'pending imports'} on this page.`}</p>}
      {items?.map((item) => editingId === item.id ? (
        <form className="import-form import-review" key={item.id} onSubmit={(e) => void saveListing(e, item.id)}>
          <fieldset disabled={busy}>
            <legend>{view === 'published' ? 'Edit tags' : 'Edit listing'}</legend>
            {view === 'published' ? (
              <label>Tags
                <input name="tags" defaultValue={item.tags?.join(', ')} placeholder="black, streetwear" maxLength={500} />
                <span>Separate colors and styles with commas. Use the same names shown in Explore.</span>
              </label>
            ) : <ListingFields listing={item} />}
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
          {Boolean(item.tags?.length) && <p>{item.tags.join(', ')}</p>}
          <div className="import-review-actions">
            <button className="import-secondary" disabled={busy || editingId !== null} onClick={() => {
              setEditError('')
              setEditingId(item.id)
            }}>{view === 'published' ? 'Edit tags' : 'Edit listing'}</button>
            {view === 'pending' && (
              <>
                <button className="import-submit" disabled={busy || editingId !== null} onClick={() => void review(item.id, 'approved')}>Approve</button>
                <button className="import-secondary" disabled={busy || editingId !== null} onClick={() => void review(item.id, 'rejected')}>Reject</button>
              </>
            )}
          </div>
        </article>
      ))}
      {next && <button className="import-secondary" disabled={busy || editingId !== null} onClick={() => void loadQueue(appliedSearch, next)}>Next page</button>}
    </div>
  )
}
