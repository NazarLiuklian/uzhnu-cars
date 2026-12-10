import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { useAuth } from '../hooks/useAuth'
import { AuthPage } from './AuthPage'

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

describe('AuthPage', () => {
  it('re-exports LoginPage and renders login heading', () => {
    useAuth.mockReturnValue({
      login: vi.fn(),
      register: vi.fn(),
      forgotPassword: vi.fn(),
      resetPassword: vi.fn(),
      isLoading: false,
      error: null,
      clearError: vi.fn(),
    })

    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Вхід в систему' })).toBeInTheDocument()
  })
})
