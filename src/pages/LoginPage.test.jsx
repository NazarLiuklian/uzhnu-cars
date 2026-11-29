import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '../hooks/useAuth'
import { LoginPage } from './LoginPage'

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

describe('LoginPage', () => {
  const loginMock = vi.fn()
  const registerMock = vi.fn()
  const forgotPasswordMock = vi.fn()
  const resetPasswordMock = vi.fn()
  const clearErrorMock = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    useAuth.mockReturnValue({
      login: loginMock,
      register: registerMock,
      forgotPassword: forgotPasswordMock,
      resetPassword: resetPasswordMock,
      isLoading: false,
      error: null,
      clearError: clearErrorMock,
    })
  })

  it('submits login form and navigates on success', async () => {
    const user = userEvent.setup()
    loginMock.mockResolvedValueOnce({ id: 1, name: 'Іван' })

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('Електронна пошта'), 'ivan@uzhnu.edu.ua')
    await user.type(screen.getByLabelText('Пароль'), 'password123')
    await user.click(screen.getByRole('button', { name: /Увійти та продовжити/i }))

    expect(loginMock).toHaveBeenCalledWith({
      email: 'ivan@uzhnu.edu.ua',
      password: 'password123',
    })
    expect(mockNavigate).toHaveBeenCalledWith('/profile', { replace: true })
  })

  it('shows validation errors on empty login submit and displays authError', async () => {
    const user = userEvent.setup()
    useAuth.mockReturnValue({
      login: loginMock,
      register: registerMock,
      forgotPassword: forgotPasswordMock,
      resetPassword: resetPasswordMock,
      isLoading: false,
      error: 'Невірний email або пароль',
      clearError: clearErrorMock,
    })

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Невірний email або пароль')

    await user.click(screen.getByRole('button', { name: /Увійти та продовжити/i }))
    expect(screen.getByText('Будь ласка, введіть електронну пошту')).toBeInTheDocument()
    expect(screen.getByText('Будь ласка, введіть пароль')).toBeInTheDocument()
    expect(loginMock).not.toHaveBeenCalled()
  })

  it('switches to register mode, validates password match, and registers user', async () => {
    const user = userEvent.setup()
    registerMock.mockResolvedValueOnce({ id: 2, name: 'Марія Іванова' })

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Створити акаунт' }))
    expect(screen.getByRole('heading', { name: 'Створення акаунту' })).toBeInTheDocument()

    await user.type(screen.getByLabelText(/Ім'я та прізвище/i), 'Марія Іванова')
    await user.type(screen.getByLabelText('Електронна пошта'), 'maria@uzhnu.edu.ua')
    await user.type(screen.getByLabelText('Пароль'), 'secret123')
    await user.type(screen.getByLabelText('Повторіть ваш пароль'), 'mismatch')

    await user.click(screen.getByRole('button', { name: /Зареєструватися та продовжити/i }))
    expect(screen.getByText('Паролі не співпадають')).toBeInTheDocument()
    expect(registerMock).not.toHaveBeenCalled()

    const confirmInput = screen.getByLabelText('Повторіть ваш пароль')
    await user.clear(confirmInput)
    await user.type(confirmInput, 'secret123')
    await user.click(screen.getByRole('button', { name: /Зареєструватися та продовжити/i }))

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith({
        name: 'Марія Іванова',
        email: 'maria@uzhnu.edu.ua',
        password: 'secret123',
      })
    })
    expect(mockNavigate).toHaveBeenCalledWith('/profile', { replace: true })
  })

  it('handles forgot password and reset password 2-step flow', async () => {
    const user = userEvent.setup()
    forgotPasswordMock.mockResolvedValueOnce({
      devCode: '654321',
      message: 'Код надіслано',
    })
    resetPasswordMock.mockResolvedValueOnce({
      message: 'Пароль успішно змінено!',
    })

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Забули?' }))
    expect(screen.getByRole('heading', { name: 'Відновлення пароля' })).toBeInTheDocument()

    // Validation on empty email
    await user.click(screen.getByRole('button', { name: /Отримати код підтвердження/i }))
    expect(screen.getByRole('alert')).toHaveTextContent('Введіть адресу електронної пошти')

    // Valid email -> step 2
    await user.type(screen.getByLabelText('Електронна пошта'), 'user@uzhnu.edu.ua')
    await user.click(screen.getByRole('button', { name: /Отримати код підтвердження/i }))

    await waitFor(() => {
      expect(forgotPasswordMock).toHaveBeenCalledWith('user@uzhnu.edu.ua')
    })

    expect(await screen.findByText('654321')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Новий пароль'), 'newpass123')
    await user.click(screen.getByRole('button', { name: 'Змінити пароль' }))

    await waitFor(() => {
      expect(resetPasswordMock).toHaveBeenCalledWith({
        email: 'user@uzhnu.edu.ua',
        code: '654321',
        newPassword: 'newpass123',
      })
    })

    expect(await screen.findByText('Пароль успішно змінено!')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Вхід в систему' })).toBeInTheDocument()
  })
})
