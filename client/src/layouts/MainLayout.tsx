import { Outlet } from 'react-router-dom'
import FavoritesProvider from '../context/FavoritesProvider'
import Navbar from '../components/Navbar'

export default function MainLayout() {
  return (
    <FavoritesProvider>
      <Navbar />

      <main>
        <Outlet />
      </main>
    </FavoritesProvider>
  )
}
