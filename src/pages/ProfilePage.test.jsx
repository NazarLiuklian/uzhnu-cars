import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '../hooks/useAuth'
import { api } from '../services/api'
import { ProfilePage } from './ProfilePage'

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../services/api', () => ({
  api: {
    getPendingCars: vi.fn(),
    approveCar: vi.fn(),
    deleteCar: vi.fn(),
  },
}))

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

describe('ProfilePage', () => {
  const updateProfileMock = vi.fn()
  const logoutMock = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    api.getPendingCars.mockResolvedValue([])
    useAuth.mockReturnValue({
      user: {
        id: 1,
        name: 'Іван Петренко',
        email: 'ivan@uzhnu.edu.ua',
        role: 'user',
        avatar: '',
      },
      updateProfile: updateProfileMock,
      logout: logoutMock,
      isLoading: false,
    })
  })

  it('renders user profile fields and disables save until changes are made', () => {
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )

    expect(screen.getByDisplayValue('Іван')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Петренко')).toBeInTheDocument()
    expect(screen.getByDisplayValue('ivan@uzhnu.edu.ua')).toHaveAttribute('readonly')
    expect(screen.getByRole('button', { name: 'Зберегти зміни' })).toBeDisabled()
  })

  it('validates fields and saves updated profile', async () => {
    const user = userEvent.setup()
    updateProfileMock.mockResolvedValueOnce({ name: 'Олег Петренко' })

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )

    const firstNameInput = screen.getByPlaceholderText("Ім'я")
    await user.clear(firstNameInput)
    await user.type(firstNameInput, 'Олег')

    const saveBtn = screen.getByRole('button', { name: 'Зберегти зміни' })
    expect(saveBtn).toBeEnabled()
    await user.click(saveBtn)

    await waitFor(() => {
      expect(updateProfileMock).toHaveBeenCalledWith({
        name: 'Олег Петренко',
        firstName: 'Олег',
        lastName: 'Петренко',
        avatar: '',
      })
    })

    expect(await screen.findByText('Дані профілю успішно збережено в системі!')).toBeInTheDocument()
  })

  it('logs out and navigates to home', async () => {
    const user = userEvent.setup()
    logoutMock.mockResolvedValueOnce(true)

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: 'Вийти з акаунту' }))

    expect(logoutMock).toHaveBeenCalledTimes(1)
    expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true })
  })

  it('renders admin moderation panel and allows approving and rejecting pending cars', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)

    useAuth.mockReturnValue({
      user: {
        id: 99,
        name: 'Адмін УжНУ',
        email: 'admin@uzhnu.edu.ua',
        role: 'admin',
      },
      updateProfile: updateProfileMock,
      logout: logoutMock,
      isLoading: false,
    })

    api.getPendingCars.mockResolvedValueOnce([
      {
        id: 10,
        brand: 'Skoda',
        model: 'Superb',
        year: 2021,
        owner: 'Коваль В.П.',
        faculty: 'Кафедра ІПЗ',
        fuel: 'Дизель',
      },
      {
        id: 11,
        brand: 'Audi',
        model: 'A4',
        year: 2019,
        owner: 'Мельник О.О.',
        faculty: 'Кафедра ІСТ',
        fuel: 'Бензин',
      },
    ])
    api.approveCar.mockResolvedValueOnce({ id: 10, status: 'published' })
    api.deleteCar.mockResolvedValueOnce(11)

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Skoda Superb (2021 р.)')).toBeInTheDocument()
    expect(screen.getByText('Audi A4 (2019 р.)')).toBeInTheDocument()

    const approveButtons = screen.getAllByRole('button', { name: /Схвалити|Опублікувати/i })
    await user.click(approveButtons[0])
    await waitFor(() => expect(api.approveCar).toHaveBeenCalledWith(10))
    expect(screen.queryByText('Skoda Superb (2021 р.)')).not.toBeInTheDocument()

    const rejectButton = screen.getByRole('button', { name: /Відхилити/i })
    await user.click(rejectButton)
    await waitFor(() => expect(api.deleteCar).toHaveBeenCalledWith(11))
    expect(screen.queryByText('Audi A4 (2019 р.)')).not.toBeInTheDocument()
  })
})
