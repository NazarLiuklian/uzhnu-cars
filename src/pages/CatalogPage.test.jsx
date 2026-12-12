import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '../hooks/useAuth'
import { useCars } from '../hooks/useCars'
import { CatalogPage } from './CatalogPage'

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../hooks/useCars', () => ({
  useCars: vi.fn(),
}))

const baseUseCars = {
  filteredCars: [],
  isLoading: false,
  error: null,
  searchTerm: '',
  setSearchTerm: vi.fn(),
  selectedDept: '',
  setSelectedDept: vi.fn(),
  selectedFuel: '',
  setSelectedFuel: vi.fn(),
  minYear: '',
  setMinYear: vi.fn(),
  maxYear: '',
  setMaxYear: vi.fn(),
  onlyFavorites: false,
  setOnlyFavorites: vi.fn(),
  selectedCar: null,
  setSelectedCar: vi.fn(),
  toggleFavorite: vi.fn(),
  deleteCar: vi.fn(),
  resetFilters: vi.fn(),
  refetch: vi.fn(),
}

describe('CatalogPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuth.mockReturnValue({ isAuth: false })
    useCars.mockReturnValue({ ...baseUseCars })
  })

  it('renders error state and calls refetch on retry', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    useCars.mockReturnValue({
      ...baseUseCars,
      error: 'Помилка мережі',
      refetch,
    })

    render(<CatalogPage />)
    expect(screen.getByText('Помилка завантаження')).toBeInTheDocument()
    expect(screen.getByText('Помилка мережі')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Спробувати знову' }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('renders empty state and reset button when filters are active', async () => {
    const user = userEvent.setup()
    const resetFilters = vi.fn()
    useCars.mockReturnValue({
      ...baseUseCars,
      searchTerm: 'Porsche',
      resetFilters,
    })

    render(<CatalogPage />)
    expect(screen.getByText('Автомобілів за заданими параметрами не знайдено')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Скинути всі фільтри' }))
    expect(resetFilters).toHaveBeenCalledTimes(1)
  })

  it('renders cars list and updates searchTerm on input', async () => {
    const user = userEvent.setup()
    const setSearchTerm = vi.fn()
    const setSelectedCar = vi.fn()
    const car = {
      id: 1,
      brand: 'BMW',
      model: 'M3',
      owner: 'Коваль А.В.',
      faculty: 'Кафедра ІПЗ',
      fuel: 'Бензин',
      year: 2021,
    }

    useAuth.mockReturnValue({ isAuth: true })
    useCars.mockReturnValue({
      ...baseUseCars,
      filteredCars: [car],
      setSearchTerm,
      setSelectedCar,
    })

    render(<CatalogPage />)
    expect(screen.getByText('BMW M3')).toBeInTheDocument()

    const searchInput = screen.getByPlaceholderText('Пошук за прізвищем або маркою...')
    await user.type(searchInput, 'B')
    expect(setSearchTerm).toHaveBeenCalledWith('B')

    await user.click(screen.getByText('BMW M3'))
    expect(setSelectedCar).toHaveBeenCalledWith(car)
  })

  it('shows favorite button but hides delete button for regular user, and shows delete for admin', () => {
    const car = {
      id: 1,
      brand: 'BMW',
      model: 'M3',
      owner: 'Коваль А.В.',
      faculty: 'Кафедра ІПЗ',
      fuel: 'Бензин',
      year: 2021,
    }

    useAuth.mockReturnValue({ isAuth: true, isAdmin: false })
    useCars.mockReturnValue({
      ...baseUseCars,
      filteredCars: [car],
    })

    const { rerender } = render(<CatalogPage />)
    expect(screen.getByRole('button', { name: 'Додати в обране' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Видалити BMW M3' })).not.toBeInTheDocument()

    useAuth.mockReturnValue({ isAuth: true, isAdmin: true })
    rerender(<CatalogPage />)
    expect(screen.getByRole('button', { name: 'Додати в обране' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Видалити BMW M3' })).toBeInTheDocument()
  })

  it('renders modal when selectedCar is set', () => {
    useCars.mockReturnValue({
      ...baseUseCars,
      selectedCar: {
        id: 1,
        brand: 'Audi',
        model: 'Q7',
        owner: 'Сидоренко П.П.',
        faculty: 'Кафедра ІСТ',
        fuel: 'Дизель',
        engineVolume: '3.0 л',
        year: 2020,
        notes: 'Гарний стан',
      },
    })

    render(<CatalogPage />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Audi Q7 (2020)')).toBeInTheDocument()
    expect(screen.getByText('Гарний стан')).toBeInTheDocument()
  })
})
