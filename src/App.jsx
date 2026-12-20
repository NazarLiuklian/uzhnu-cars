import { useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { Header } from './components/Header/Header'
import { useAuth } from './hooks/useAuth'
import { AddCarPage } from './pages/AddCarPage'
import { AuthGatePage } from './pages/AuthGatePage'
import { CatalogPage } from './pages/CatalogPage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProfilePage } from './pages/ProfilePage'
import { StatsPage } from './pages/StatsPage'

function ProtectedRoute({ isAuth, isLoading, redirectTo, from, children }) {
  if (isLoading) {
    return (
      <div style={{ padding: '3rem 1rem', textAlign: 'center', color: '#64748b' }}>
        Перевірка сесії...
      </div>
    )
  }

  return isAuth ? children : <Navigate to={redirectTo} replace state={{ from }} />
}

export default function App() {
  const { isAuth, isLoading } = useAuth()

  return (
    <div className="app-container">
      <Header />

      <Routes>
        <Route path="/" element={<CatalogPage />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route
          path="/add-car"
          element={
            <ProtectedRoute
              isAuth={isAuth}
              isLoading={isLoading}
              redirectTo="/auth-gate"
              from="/add-car"
            >
              <AddCarPage />
            </ProtectedRoute>
          }
        />
        <Route path="/auth-gate" element={<AuthGatePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute
              isAuth={isAuth}
              isLoading={isLoading}
              redirectTo="/login"
              from="/profile"
            >
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </div>
  )
}
