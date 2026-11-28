import { useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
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

        <span className="result-count">0 pieces</span>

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
          <div className="explore-empty">
            <Search size={40} strokeWidth={1.2} />
            <h2>Discover your next piece.</h2>
            <p>Search results will appear here.</p>
          </div>
        </section>
      </div>
    </div>
  )
}
