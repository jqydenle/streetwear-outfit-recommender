import { useEffect, useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { pieceCategories, pieceRequest } from '../api/pieces'
import type { Piece } from '../types/piece'
import './Explore.css'

const categories = ['All', ...pieceCategories]

interface CatalogPage {
  items: Piece[]
  total: number
  page: number
  pageSize: number
}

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

  const [page, setPage] = useState(1)
  const [result, setResult] = useState<{ query: string; data?: CatalogPage; error?: string }>()

  const query = new URLSearchParams({
    search: search.trim(), category: category === 'All' ? '' : category,
    brand: brand.trim(), minPrice, maxPrice, color, style, sort, page: String(page),
  }).toString()

  useEffect(() => {
    const controller = new AbortController()

    async function loadPieces() {
      try {
        const data = await pieceRequest<CatalogPage>(`/pieces/search?${query}`, { signal: controller.signal })
        if (controller.signal.aborted) return
        const lastPage = Math.max(1, Math.ceil(data.total / data.pageSize))
        if (data.page > lastPage) {
          setPage(lastPage)
          return
        }
        setResult({ query, data })
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({ query, error: error instanceof Error ? error.message : 'Couldn’t load pieces.' })
        }
      }
    }

    const timer = window.setTimeout(() => void loadPieces(), 200)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  const currentResult = result?.query === query ? result : undefined
  const catalog = currentResult?.data
  const hasFilters = Boolean(search.trim() || brand.trim() || category !== 'All' || minPrice || maxPrice || color || style)

  function changeFilter(setValue: (value: string) => void, value: string) {
    setValue(value)
    setPage(1)
  }

  function clearFilters() {
    setPage(1)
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
            onChange={(e) => changeFilter(setSearch, e.target.value)}
          />

          {search && (
            <button
              onClick={() => changeFilter(setSearch, '')}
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
              onClick={() => changeFilter(setCategory, item)}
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
          {catalog && <>{catalog.total} {catalog.total === 1 ? 'piece' : 'pieces'}</>}
        </span>

        <select
          aria-label="Sort pieces"
          value={sort}
          onChange={(e) => changeFilter(setSort, e.target.value)}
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
                onChange={(e) => changeFilter(setBrand, e.target.value)}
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
                  onChange={(e) => changeFilter(setMinPrice, e.target.value)}
                />

                <span>–</span>

                <input
                  type="number"
                  min="0"
                  aria-label="Maximum price"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => changeFilter(setMaxPrice, e.target.value)}
                />
              </div>
            </div>

            <div className="filter-group">
              <label htmlFor="color">Color</label>
              <select
                id="color"
                value={color}
                onChange={(e) => changeFilter(setColor, e.target.value)}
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
                onChange={(e) => changeFilter(setStyle, e.target.value)}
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
          {!currentResult && <p role="status">Loading pieces…</p>}
          {currentResult?.error && <p role="alert">{currentResult.error}</p>}
          {catalog && (catalog.items.length === 0 ? (
            <div className="explore-empty">
              <Search size={40} strokeWidth={1.2} />
              <h2>{hasFilters ? 'No pieces match your filters.' : 'No pieces in the catalog yet.'}</h2>
            </div>
          ) : (
            <div className="explore-grid">
              {catalog.items.map((piece) => (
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
          {catalog && catalog.total > catalog.pageSize && (
            <nav className="explore-pagination" aria-label="Catalog pages">
              <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {page} of {Math.ceil(catalog.total / catalog.pageSize)}</span>
              <button disabled={page * catalog.pageSize >= catalog.total} onClick={() => setPage(page + 1)}>Next</button>
            </nav>
          )}
        </section>
      </div>
    </div>
  )
}
