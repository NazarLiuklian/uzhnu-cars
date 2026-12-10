import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '../hooks/useAuth'
import { useCars } from '../hooks/useCars'
import { api } from '../services/api'
import { compressImage } from '../utils/compressImage'
import { AddCarPage } from './AddCarPage'

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../hooks/useCars', () => ({
  useCars: vi.fn(),
}))

vi.mock('../services/api', () => ({
  api: {
    getMyCars: vi.fn(),
  },
}))

vi.mock('../utils/compressImage', () => ({
  compressImage: vi.fn(),
}))

describe('AddCarPage', () => {
  const addCarMock = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    useAuth.mockReturnValue({
      user: { id: 1, email: 'student@uzhnu.edu.ua' },
    })
    useCars.mockReturnValue({
      addCar: addCarMock,
    })
    api.getMyCars.mockResolvedValue([])
    compressImage.mockResolvedValue('data:image/jpeg;base64,compressed-img')
  })

  it('loads user submissions on mount', async () => {
    api.getMyCars.mockResolvedValueOnce([
      {
        id: 1,
        brand: 'BMW',
        model: 'X5',
        year: 2021,
        owner: 'Іванов І.І.',
        faculty: 'Кафедра ІПЗ',
        status: 'pending',
      },
    ])

    render(
      <MemoryRouter>
        <AddCarPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('BMW X5 (2021)')).toBeInTheDocument()
  })

  it('shows validation errors when submitting empty form', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <AddCarPage />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: /Надіслати на модерацію/i }))

    expect(screen.getByText('Будь ласка, введіть ПІБ викладача')).toBeInTheDocument()
    expect(screen.getByText('Оберіть кафедру або підрозділ зі списку')).toBeInTheDocument()
    expect(screen.getByText('Вкажіть марку та модель автомобіля')).toBeInTheDocument()
    expect(screen.getByText('Рік випуску повинен бути в діапазоні 1990–2026')).toBeInTheDocument()
    expect(addCarMock).not.toHaveBeenCalled()
  })

  it('rejects oversized image file (>10MB)', async () => {
    render(
      <MemoryRouter>
        <AddCarPage />
      </MemoryRouter>,
    )

    const fileInput = document.getElementById('carImageInput')
    const bigFile = new File(['x'], 'big.jpg', { type: 'image/jpeg' })
    Object.defineProperty(bigFile, 'size', { value: 11 * 1024 * 1024 })

    fireEvent.change(fileInput, { target: { files: [bigFile] } })

    expect(
      await screen.findByText('Розмір файлу не повинен перевищувати 10 МБ'),
    ).toBeInTheDocument()
  })

  it('submits valid form, calls addCar, and shows success modal', async () => {
    const user = userEvent.setup()
    addCarMock.mockResolvedValueOnce({ id: 99, status: 'pending' })
    api.getMyCars
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        { id: 99, brand: 'Toyota', model: 'Camry', year: 2022, status: 'pending' },
      ])

    render(
      <MemoryRouter>
        <AddCarPage />
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText(/Прізвище, ім'я та по батькові/i), 'Петренко Іван')
    await user.selectOptions(screen.getByLabelText(/Кафедра \/ Підрозділ/i), 'Кафедра ІПЗ')
    await user.type(screen.getByLabelText(/Марка та модель/i), 'Toyota Camry')
    await user.type(screen.getByLabelText(/Рік випуску/i), '2022')
    await user.type(screen.getByLabelText(/Об'єм \/ батарея/i), '2.5 л')
    await user.type(screen.getByLabelText(/Колір кузова/i), 'Чорний')

    const fileInput = document.getElementById('carImageInput')
    const validFile = new File(['img'], 'camry.jpg', { type: 'image/jpeg' })
    fireEvent.change(fileInput, { target: { files: [validFile] } })

    await waitFor(() => {
      expect(screen.getByAltText('Попередній перегляд автомобіля')).toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: /Надіслати на модерацію/i }))

    await waitFor(() => {
      expect(addCarMock).toHaveBeenCalledWith(
        expect.objectContaining({
          brand: 'Toyota',
          model: 'Camry',
          year: 2022,
          faculty: 'Кафедра ІПЗ',
          owner: 'Петренко Іван',
        }),
      )
    })

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })
})
