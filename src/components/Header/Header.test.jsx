import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '../../hooks/useAuth'
import { api } from '../../services/api'
import { Header } from './Header'

vi.mock('../../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../../services/api', () => ({
  api: {
    getPendingCars: vi.fn(),
  },
}))

describe('Header', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.getPendingCars.mockResolvedValue([])
  })

  it('renders login link and lock badge when unauthenticated', () => {
    useAuth.mockReturnValue({ user: null })

    render(
      <MemoryRouter initialEntries={['/']}>
        <Header />
      </MemoryRouter>,
    )

    expect(screen.getByText('Каталог')).toBeInTheDocument()
    expect(screen.getByText('Статистика')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute('href', '/login')
    expect(screen.getByText('🔒')).toBeInTheDocument()
  })

  it('renders user widget and pending count badge for admin', async () => {
    useAuth.mockReturnValue({
      user: {
        name: 'Адмін УжНУ',
        email: 'admin@uzhnu.edu.ua',
        role: 'admin',
      },
    })
    api.getPendingCars.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])

    render(
      <MemoryRouter initialEntries={['/']}>
        <Header />
      </MemoryRouter>,
    )

    expect(screen.getByText('Адмін УжНУ')).toBeInTheDocument()
    expect(screen.getByText('Адміністратор')).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('2')).toBeInTheDocument()
    })
  })

  it('renders simplified header on /login route', () => {
    useAuth.mockReturnValue({ user: null })

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Header />
      </MemoryRouter>,
    )

    expect(screen.getByText('Система автентифікації')).toBeInTheDocument()
    expect(screen.queryByText('Каталог')).not.toBeInTheDocument()
  })
})
