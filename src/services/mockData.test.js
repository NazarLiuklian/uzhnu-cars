import { describe, expect, it } from 'vitest'
import { initialCars, initialSubmissions, statsData } from './mockData'

describe('mockData', () => {
  it('exports initialCars with required fields', () => {
    expect(Array.isArray(initialCars)).toBe(true)
    expect(initialCars.length).toBe(4)
    for (const car of initialCars) {
      expect(car).toHaveProperty('id')
      expect(car).toHaveProperty('brand')
      expect(car).toHaveProperty('model')
      expect(car).toHaveProperty('year')
      expect(car).toHaveProperty('faculty')
      expect(car).toHaveProperty('owner')
      expect(car).toHaveProperty('fuel')
    }
  })

  it('exports statsData and initialSubmissions', () => {
    expect(statsData.engineRatio).toEqual({ electro: 25, ice: 75 })
    expect(statsData.topBrands).toHaveLength(4)
    expect(statsData.counters.totalCars).toBe(4)
    expect(initialSubmissions).toEqual([])
  })
})
