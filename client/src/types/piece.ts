export interface Piece {
  id: string
  name: string
  brand: string
  price: number | null
  currency: string
  imageUrl: string
  productUrl: string
  retailer: string
  category: string
  description: string
  tags: string[]
  source: 'api' | 'import'
}
