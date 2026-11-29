import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../services/api'
import { StatsPage } from './StatsPage'

vi.mock('../services/api', () => ({
  api: {
    getStats: vi.fn(),
  },
}))

describe('StatsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows loading state initially and then renders statistics', async () => {
    api.getStats.mockResolvedValueOnce({
      engineRatio: { electro: 25, ice: 75 },
      topBrands: [{ brand: 'BMW', count: 4, height: 100, color: '#2563eb' }],
      topDepartments: [{ department: 'Кафедра ІПЗ', count: 6 }],
      fuelDistribution: [{ fuel: 'Бензин', count: 5 }],
      counters: {
        totalCars: 10,
        pendingCars: 2,
        uniqueBrands: 5,
        averageYear: 2020,
      },
    })

    render(<StatsPage />)
    expect(screen.getByText(/Завантаження даних/)).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('Опубліковано в каталозі')).toBeInTheDocument()
    })

    expect(screen.getByText('10')).toBeInTheDocument()
    expect(screen.getAllByText('25%').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('75%').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('BMW')).toBeInTheDocument()
  })

  it('renders error message when getStats fails', async () => {
    api.getStats.mockRejectedValueOnce(new Error('Сервер недоступний'))

    render(<StatsPage />)

    await waitFor(() => {
      expect(screen.getByText(/Сервер недоступний/)).toBeInTheDocument()
    })
  })
})
