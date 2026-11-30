import { useEffect, useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Piece } from '../types/piece'
import './Explore.css'

const categories = [
  'All',
  'Tops',
  'Bottoms',
  'Outerwear',
  'Footwear',
  'Accessories',
]

export default function Explore() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [sort, setSort] = useState('relevance')
  const [brand, setBrand] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [color, setColor] = useState('')
  const [style, setStyle] = useState('')
  const [showFilters, setShowFilters] = useState(true)

  const [pieces, setPieces] = useState<Piece[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    const controller = new AbortController()

    async function loadPieces() {
      try {
        const response = await fetch('/api/pieces', { signal: controller.signal })
        if (!response.ok) throw new Error('Catalog request failed')
        const catalog: Piece[] = await response.json()
        if (!Array.isArray(catalog)) throw new Error('Invalid catalog response')
        if (controller.signal.aborted) return
        setPieces(catalog)
        setStatus('ready')
      } catch {
        if (!controller.signal.aborted) setStatus('error')
      }
    }

    void loadPieces()
    return () => controller.abort()
  }, [])

  const query = search.trim().toLowerCase()
  const brandQuery = brand.trim().toLowerCase()
  const visiblePieces = pieces.filter((piece) => {
    const tags = piece.tags.map((tag) => tag.toLowerCase())
    const searchableFields = [piece.name, piece.brand, piece.category, ...tags]

    return searchableFields.some((field) => field.toLowerCase().includes(query))
      && (category === 'All' || piece.category.toLowerCase() === category.toLowerCase())
      && piece.brand.toLowerCase().includes(brandQuery)
      && (!minPrice || (piece.price !== null && piece.price >= Number(minPrice)))
      && (!maxPrice || (piece.price !== null && piece.price <= Number(maxPrice)))
      && (!color || tags.includes(color))
      && (!style || tags.includes(style))
  })

  if (sort === 'price-asc' || sort === 'price-desc') {
    visiblePieces.sort((a, b) => {
      if (a.price === null) return b.price === null ? 0 : 1
      if (b.price === null) return -1
      return sort === 'price-asc' ? a.price - b.price : b.price - a.price
    })
  }

  function clearFilters() {
    setSearch('')
    setCategory('All')
    setSort('relevance')
    setBrand('')
    setMinPrice('')
    setMaxPrice('')
    setColor('')
    setStyle('')
  }

  return (
    <div className="explore">
      <section className="explore-header">
        <h1>Explore.</h1>
        <p>Find pieces that fit your style.</p>

        <div className="explore-search">
          <Search size={22} />

          <input
            type="search"
            aria-label="Search pieces"
            placeholder="Search pieces, brands, styles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {search && (
            <button
              onClick={() => setSearch('')}
              aria-label="Clear search"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="explore-categories">
          {categories.map((item) => (
            <button
              key={item}
              aria-pressed={category === item}
              className={category === item ? 'active' : ''}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      <div className="explore-toolbar">
        <button
          className="filter-toggle"
          aria-expanded={showFilters}
          onClick={() => setShowFilters(!showFilters)}
        >
          <SlidersHorizontal size={18} />
          Filters
        </button>

        <span className="result-count" aria-live="polite">
          {status === 'ready' && (
            <>{visiblePieces.length} {visiblePieces.length === 1 ? 'piece' : 'pieces'}</>
          )}
        </span>

        <select
          aria-label="Sort pieces"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="relevance">Relevance</option>
          <option value="newest">Newest</option>
          <option value="price-asc">Price: Low to high</option>
          <option value="price-desc">Price: High to low</option>
        </select>
      </div>

      <div className={`explore-body ${showFilters ? '' : 'no-filters'}`}>
        {showFilters && (
          <aside className="explore-filters">
            <div className="filter-heading">
              <h3>Filters</h3>
              <button onClick={clearFilters}>Clear all</button>
            </div>

            <div className="filter-group">
              <label htmlFor="brand">Brand</label>
              <input
                id="brand"
                placeholder="Search brands"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
              />
            </div>

            <div className="filter-group">
              <span>Price range</span>

              <div className="price-inputs">
                <input
                  type="number"
                  min="0"
                  aria-label="Minimum price"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                />

                <span>–</span>

                <input
                  type="number"
                  min="0"
                  aria-label="Maximum price"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                />
              </div>
            </div>

            <div className="filter-group">
              <label htmlFor="color">Color</label>
              <select
                id="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
              >
                <option value="">All colors</option>
                <option value="black">Black</option>
                <option value="white">White</option>
                <option value="gray">Gray</option>
                <option value="blue">Blue</option>
                <option value="brown">Brown</option>
                <option value="green">Green</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="style">Style</label>
              <select
                id="style"
                value={style}
                onChange={(e) => setStyle(e.target.value)}
              >
                <option value="">All styles</option>
                <option value="streetwear">Streetwear</option>
                <option value="minimalist">Minimalist</option>
                <option value="vintage">Vintage</option>
                <option value="techwear">Techwear</option>
                <option value="casual">Casual</option>
              </select>
            </div>
          </aside>
        )}

        <section className="explore-results">
          {status === 'loading' && <p role="status">Loading pieces…</p>}
          {status === 'error' && <p role="alert">Couldn’t load pieces. Refresh to try again.</p>}
          {status === 'ready' && (visiblePieces.length === 0 ? (
            <div className="explore-empty">
              <Search size={40} strokeWidth={1.2} />
              <h2>{pieces.length === 0 ? 'No pieces in the catalog yet.' : 'No pieces match your filters.'}</h2>
            </div>
          ) : (
            <div className="explore-grid">
              {visiblePieces.map((piece) => (
                <Link className="explore-card" key={piece.id} to={`/piece/${piece.id}`}>
                  <div className="explore-card-image">
                    {piece.imageUrl && (
                      <img
                        src={piece.imageUrl}
                        alt=""
                        loading="lazy"
                        onError={(event) => { event.currentTarget.hidden = true }}
                      />
                    )}
                  </div>
                  <p>{piece.brand}</p>
                  <h2>{piece.name}</h2>
                  {piece.price !== null && <p>{piece.currency} {piece.price.toFixed(2)}</p>}
                </Link>
              ))}
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}
