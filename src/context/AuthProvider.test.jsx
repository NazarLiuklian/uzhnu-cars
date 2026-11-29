import { act, render, renderHook, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '../hooks/useAuth'
import { api } from '../services/api'
import { AuthProvider } from './AuthProvider'

vi.mock('../services/api', () => ({
  api: {
    getMe: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateProfile: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
  },
}))

describe('AuthProvider and useAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.getMe.mockResolvedValue(null)
  })

  it('throws error when useAuth is used outside AuthProvider', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderHook(() => useAuth())).toThrow('useAuth must be used within an AuthProvider')
    consoleSpy.mockRestore()
  })

  it('checks current user on mount and exposes isAuth and isAdmin', async () => {
    api.getMe.mockResolvedValueOnce({
      id: 1,
      name: 'Адмін',
      email: 'admin@uzhnu.edu.ua',
      role: 'admin',
    })

    const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>
    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.isAuth).toBe(true)
    expect(result.current.isAdmin).toBe(true)
    expect(result.current.user.name).toBe('Адмін')
  })

  it('supports login, updateProfile, and logout', async () => {
    const user = { id: 2, name: 'Студент', email: 's@uzhnu.edu.ua', role: 'user' }
    api.login.mockResolvedValueOnce(user)
    api.updateProfile.mockResolvedValueOnce({ ...user, name: 'Студент Оновлений' })
    api.logout.mockResolvedValueOnce(true)

    const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>
    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      await result.current.login({ email: 's@uzhnu.edu.ua', password: 'secret' })
    })
    expect(result.current.isAuth).toBe(true)
    expect(result.current.isAdmin).toBe(false)

    await act(async () => {
      await result.current.updateProfile({ name: 'Студент Оновлений' })
    })
    expect(result.current.user.name).toBe('Студент Оновлений')

    await act(async () => {
      await result.current.logout()
    })
    expect(result.current.isAuth).toBe(false)
    expect(result.current.user).toBeNull()
  })

  it('sets error when login fails and clears error on clearError', async () => {
    api.login.mockRejectedValueOnce(new Error('Невірний пароль'))

    const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>
    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      await expect(result.current.login({ email: 'a@b.c', password: 'wrong' })).rejects.toThrow(
        'Невірний пароль',
      )
    })

    expect(result.current.error).toBe('Невірний пароль')

    act(() => {
      result.current.clearError()
    })
    expect(result.current.error).toBeNull()
  })

  it('renders children inside AuthProvider', async () => {
    render(
      <AuthProvider>
        <div>Контент</div>
      </AuthProvider>,
    )
    expect(screen.getByText('Контент')).toBeInTheDocument()
    await waitFor(() => {
      expect(api.getMe).toHaveBeenCalledTimes(1)
    })
  })
})
