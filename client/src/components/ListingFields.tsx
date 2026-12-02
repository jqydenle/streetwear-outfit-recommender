import { pieceCategories } from '../api/pieces'
import type { Piece } from '../types/piece'

type Listing = Pick<Piece, 'name' | 'brand' | 'imageUrl' | 'price' | 'currency' | 'description'>
  & Partial<Pick<Piece, 'category' | 'tags'>>

export default function ListingFields({ listing }: { listing: Listing }) {
  return (
    <>
      <label>Product name<input name="name" defaultValue={listing.name} required maxLength={250} /></label>
      <label>Brand<input name="brand" defaultValue={listing.brand} maxLength={250} /></label>
      <label>Image URL<input name="imageUrl" type="url" defaultValue={listing.imageUrl} required maxLength={2048} /></label>
      <label>Price<input name="price" type="number" min="0" step="any" defaultValue={listing.price ?? ''} /></label>
      <label>Currency code<input name="currency" defaultValue={listing.currency} placeholder="USD" maxLength={3} pattern="[A-Za-z]{3}" /></label>
      <label>Category
        <select name="category" required defaultValue={listing.category ?? ''}>
          <option value="" disabled>Choose a category</option>
          {pieceCategories.map((category) => <option key={category}>{category}</option>)}
        </select>
      </label>
      <label>Description<textarea name="description" defaultValue={listing.description} maxLength={2000} /></label>
      <label>Tags<input name="tags" defaultValue={listing.tags?.join(', ')} placeholder="black, streetwear" maxLength={500} /></label>
    </>
  )
}
