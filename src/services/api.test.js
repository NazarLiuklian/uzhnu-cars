import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api, getToken, removeToken, setToken } from './api'

describe('api service', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal('fetch', vi.fn())
  })

  describe('token helpers', () => {
    it('stores, reads, and removes token from localStorage', () => {
      expect(getToken()).toBeNull()

      setToken('jwt-123')
      expect(getToken()).toBe('jwt-123')

      setToken('')
      expect(getToken()).toBeNull()

      setToken('jwt-456')
      removeToken()
      expect(getToken()).toBeNull()
    })
  })

  describe('HTTP requests', () => {
    it('fetches cars with JSON response', async () => {
      const mockCars = [{ id: 1, brand: 'BMW', model: 'X5' }]
      fetch.mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => mockCars,
      })

      const result = await api.getCars()
      expect(result).toEqual(mockCars)
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/cars'),
        expect.objectContaining({
          headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
        }),
      )
    })

    it('attaches Authorization Bearer header when token exists', async () => {
      setToken('secret-token')
      fetch.mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => [],
      })

      await api.getFavorites()
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/favorites'),
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer secret-token',
          }),
        }),
      )
    })

    it('removes token on 401 error and throws server error message', async () => {
      setToken('expired-token')
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ error: 'Недійсний токен' }),
      })

      await expect(api.getPendingCars()).rejects.toThrow('Недійсний токен')
      expect(getToken()).toBeNull()
    })

    it('login saves token and returns user', async () => {
      const user = { id: 1, name: 'Іван', email: 'ivan@uzhnu.edu.ua', role: 'user' }
      fetch.mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ token: 'new-jwt', user }),
      })

      const loggedUser = await api.login({ email: 'ivan@uzhnu.edu.ua', password: 'password123' })
      expect(loggedUser).toEqual(user)
      expect(getToken()).toBe('new-jwt')
    })

    it('register saves token and returns user', async () => {
      const user = { id: 2, name: 'Марія', email: 'maria@uzhnu.edu.ua', role: 'user' }
      fetch.mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ token: 'reg-jwt', user }),
      })

      const registered = await api.register({
        name: 'Марія',
        email: 'maria@uzhnu.edu.ua',
        password: 'password123',
      })
      expect(registered).toEqual(user)
      expect(getToken()).toBe('reg-jwt')
    })

    it('getMe returns null immediately when no token', async () => {
      const user = await api.getMe()
      expect(user).toBeNull()
      expect(fetch).not.toHaveBeenCalled()
    })

    it('getMe removes token and returns null when request fails', async () => {
      setToken('bad-token')
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ message: 'Server error' }),
      })

      const user = await api.getMe()
      expect(user).toBeNull()
      expect(getToken()).toBeNull()
    })

    it('addCar posts normalized payload and returns car', async () => {
      const createdCar = { id: 10, brand: 'Toyota', model: 'Camry', year: 2021 }
      fetch.mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ car: createdCar }),
      })

      const res = await api.addCar({
        owner: 'Петренко І.І.',
        faculty: 'Кафедра ІПЗ',
        brand: 'Toyota',
        model: 'Camry',
        year: '2021',
        fuel: 'Гібрид',
      })

      expect(res).toEqual(createdCar)
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/cars'),
        expect.objectContaining({ method: 'POST' }),
      )
    })

    it('approveCar, deleteCar, toggleFavorite, and getStats call expected endpoints', async () => {
      fetch
        .mockResolvedValueOnce({
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ car: { id: 5, status: 'published' } }),
        })
        .mockResolvedValueOnce({
          ok: true,
          headers: new Headers(),
        })
        .mockResolvedValueOnce({
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ favorites: [5] }),
        })
        .mockResolvedValueOnce({
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ counters: { totalCars: 12 } }),
        })

      const approved = await api.approveCar(5)
      expect(approved.status).toBe('published')

      const deletedId = await api.deleteCar(5)
      expect(deletedId).toBe(5)

      const favRes = await api.toggleFavorite(5)
      expect(favRes).toEqual({ favorites: [5] })

      const stats = await api.getStats()
      expect(stats).toEqual({ counters: { totalCars: 12 } })
    })

    it('logout clears token', async () => {
      setToken('active-jwt')
      const res = await api.logout()
      expect(res).toBe(true)
      expect(getToken()).toBeNull()
    })
  })
})
