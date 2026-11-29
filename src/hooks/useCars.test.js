import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../services/api'
import { useCars } from './useCars'

vi.mock('../services/api', () => ({
  api: {
    getCars: vi.fn(),
    getToken: vi.fn(),
    getFavorites: vi.fn(),
    toggleFavorite: vi.fn(),
    addCar: vi.fn(),
    deleteCar: vi.fn(),
  },
}))

const sampleCars = [
  {
    id: 1,
    brand: 'Tesla',
    model: 'Model 3',
    owner: 'Коваль В.П.',
    faculty: 'Кафедра ІПЗ',
    fuel: 'Електро',
    year: 2022,
  },
  {
    id: 2,
    brand: 'Volkswagen',
    model: 'Passat',
    owner: 'Мельник О.С.',
    faculty: 'Кафедра ІСТ',
    fuel: 'Дизель',
    year: 2018,
  },
  {
    id: 3,
    brand: 'Toyota',
    model: 'RAV4',
    owner: 'Шевченко Т.Г.',
    faculty: 'Кафедра ІПЗ',
    fuel: 'Гібрид',
    year: 2020,
  },
]

describe('useCars hook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.getCars.mockResolvedValue(sampleCars)
    api.getToken.mockReturnValue('token-123')
    api.getFavorites.mockResolvedValue([1])
  })

  it('loads cars and marks favorites when token is present', async () => {
    const { result } = renderHook(() => useCars())

    expect(result.current.isLoading).toBe(true)

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.cars).toHaveLength(3)
    expect(result.current.cars[0].favorite).toBe(true)
    expect(result.current.cars[1].favorite).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it('sets error when getCars fails', async () => {
    api.getCars.mockRejectedValueOnce(new Error('Мережева помилка'))

    const { result } = renderHook(() => useCars())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.error).toBe('Мережева помилка')
    expect(result.current.cars).toEqual([])
  })

  it('filters cars by searchTerm, department, fuel, year range, and onlyFavorites', async () => {
    const { result } = renderHook(() => useCars())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    act(() => {
      result.current.setSearchTerm('tesla')
    })
    expect(result.current.filteredCars.map((c) => c.id)).toEqual([1])

    act(() => {
      result.current.resetFilters()
      result.current.setSelectedDept('Кафедра ІПЗ')
    })
    expect(result.current.filteredCars.map((c) => c.id)).toEqual([1, 3])

    act(() => {
      result.current.setSelectedFuel('Гібрид')
    })
    expect(result.current.filteredCars.map((c) => c.id)).toEqual([3])

    act(() => {
      result.current.resetFilters()
      result.current.setMinYear('2019')
      result.current.setMaxYear('2021')
    })
    expect(result.current.filteredCars.map((c) => c.id)).toEqual([3])

    act(() => {
      result.current.resetFilters()
      result.current.setOnlyFavorites(true)
    })
    expect(result.current.filteredCars.map((c) => c.id)).toEqual([1])
  })

  it('optimistically toggles favorite and rolls back on API failure', async () => {
    api.toggleFavorite.mockRejectedValueOnce(new Error('Помилка оновлення'))

    const { result } = renderHook(() => useCars())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.cars[1].favorite).toBe(false)

    await act(async () => {
      await result.current.toggleFavorite(2)
    })

    expect(result.current.cars[1].favorite).toBe(false)
    expect(result.current.error).toBe('Помилка оновлення')
  })

  it('deletes car from state on deleteCar', async () => {
    api.deleteCar.mockResolvedValueOnce(2)

    const { result } = renderHook(() => useCars())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      await result.current.deleteCar(2)
    })

    expect(result.current.cars.map((c) => c.id)).toEqual([1, 3])
  })
})
