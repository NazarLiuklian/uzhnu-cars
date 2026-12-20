import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { useAuth } from './hooks/useAuth'

vi.mock('./hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

vi.mock('./pages/CatalogPage', () => ({
  CatalogPage: () => <div>CatalogPageMock</div>,
}))
vi.mock('./pages/StatsPage', () => ({
  StatsPage: () => <div>StatsPageMock</div>,
}))
vi.mock('./pages/AddCarPage', () => ({
  AddCarPage: () => <div>AddCarPageMock</div>,
}))
vi.mock('./pages/ProfilePage', () => ({
  ProfilePage: () => <div>ProfilePageMock</div>,
}))
vi.mock('./pages/AuthGatePage', () => ({
  AuthGatePage: () => <div>AuthGatePageMock</div>,
}))
vi.mock('./pages/LoginPage', () => ({
  LoginPage: () => <div>LoginPageMock</div>,
}))
vi.mock('./pages/NotFoundPage', () => ({
  NotFoundPage: () => <div>NotFoundPageMock</div>,
}))
vi.mock('./components/Header/Header', () => ({
  Header: () => <header>HeaderMock</header>,
}))

describe('App routing', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders CatalogPage on / and NotFoundPage on unknown route', () => {
    useAuth.mockReturnValue({ isAuth: false, user: null })

    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getByText('HeaderMock')).toBeInTheDocument()
    expect(screen.getByText('CatalogPageMock')).toBeInTheDocument()
    unmount()

    render(
      <MemoryRouter initialEntries={['/unknown-route']}>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getByText('NotFoundPageMock')).toBeInTheDocument()
  })

  it('redirects unauthenticated user from /add-car to /auth-gate and from /profile to /login', () => {
    useAuth.mockReturnValue({ isAuth: false, user: null })

    const { unmount } = render(
      <MemoryRouter initialEntries={['/add-car']}>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getByText('AuthGatePageMock')).toBeInTheDocument()
    unmount()

    render(
      <MemoryRouter initialEntries={['/profile']}>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getByText('LoginPageMock')).toBeInTheDocument()
  })

  it('renders protected pages when authenticated', () => {
    useAuth.mockReturnValue({ isAuth: true, user: { id: 1, name: 'Test' } })

    const { unmount } = render(
      <MemoryRouter initialEntries={['/add-car']}>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getByText('AddCarPageMock')).toBeInTheDocument()
    unmount()

    render(
      <MemoryRouter initialEntries={['/profile']}>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getByText('ProfilePageMock')).toBeInTheDocument()
  })

  it('does not redirect from protected routes while auth session is loading', () => {
    useAuth.mockReturnValue({ isAuth: false, isLoading: true, user: null })

    const { unmount } = render(
      <MemoryRouter initialEntries={['/profile']}>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getByText('Перевірка сесії...')).toBeInTheDocument()
    expect(screen.queryByText('LoginPageMock')).not.toBeInTheDocument()
    unmount()

    render(
      <MemoryRouter initialEntries={['/add-car']}>
        <App />
      </MemoryRouter>,
    )
    expect(screen.getByText('Перевірка сесії...')).toBeInTheDocument()
    expect(screen.queryByText('AuthGatePageMock')).not.toBeInTheDocument()
  })
})
