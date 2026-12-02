
import { Routes, Route } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import Home from './pages/Home'
import Explore from './pages/Explore'
import PieceDetail from './pages/PieceDetail'
import Profile from './pages/Profile'
import Login from './pages/Login'
import Signup from './pages/Signup'
import NotFound from './pages/NotFound'
import ImportPiece from './pages/ImportPiece'
import ImportQueue from './pages/ImportQueue'
import Favorites from './pages/Favorites'
import Settings from './pages/Settings'
import AuthLayout from './layouts/AuthLayout'

function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="explore" element={<Explore />} />
        <Route path="piece/:id" element={<PieceDetail />} />
        <Route path="profile" element={<Profile />} />
        <Route path="import" element={<ImportPiece />} />
        <Route path="admin/imports" element={<ImportQueue />} />
        <Route path="favorites" element={<Favorites />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route element={<AuthLayout />}>
      <Route path="login" element={<Login />} />
      <Route path="signup" element={<Signup />} />
    </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
