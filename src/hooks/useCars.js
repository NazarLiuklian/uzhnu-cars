import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../services/api'

/**
 * Custom hook for car listing, searching, filtering, and favorites
 */
export function useCars() {
  const [cars, setCars] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  // Filter states
  const [searchTerm, setSearchTermState] = useState('')
  const [selectedDept, setSelectedDeptState] = useState('')
  const [selectedFuel, setSelectedFuelState] = useState('')
  const [minYear, setMinYearState] = useState('')
  const [maxYear, setMaxYearState] = useState('')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [sort, setSortState] = useState('newest')

  // Pagination states
  const [page, setPage] = useState(1)
  const [limit] = useState(9)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const setSearchTerm = useCallback((value) => {
    setSearchTermState(value)
    setPage(1)
  }, [])

  const setSelectedDept = useCallback((value) => {
    setSelectedDeptState(value)
    setPage(1)
  }, [])

  const setSelectedFuel = useCallback((value) => {
    setSelectedFuelState(value)
    setPage(1)
  }, [])

  const setMinYear = useCallback((value) => {
    setMinYearState(value)
    setPage(1)
  }, [])

  const setMaxYear = useCallback((value) => {
    setMaxYearState(value)
    setPage(1)
  }, [])

  const setSort = useCallback((value) => {
    setSortState(value)
    setPage(1)
  }, [])

  // Active car for details modal
  const [selectedCar, setSelectedCar] = useState(null)

  const fetchCars = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await api.getCars({
        page,
        limit,
        search: searchTerm.trim(),
        faculty: selectedDept,
        fuel: selectedFuel,
        minYear,
        maxYear,
        sort,
      })
      const rawCars = Array.isArray(data) ? data : Array.isArray(data?.cars) ? data.cars : []
      const totalCount = Array.isArray(data)
        ? rawCars.length
        : Number(data?.total ?? rawCars.length)
      const pagesCount = Array.isArray(data) ? 1 : Math.max(1, Number(data?.totalPages ?? 1))

      let favIds = []
      if (api.getToken()) {
        try {
          favIds = await api.getFavorites()
        } catch {
          favIds = []
        }
      }
      const favSet = new Set(Array.isArray(favIds) ? favIds : [])
      const carsWithFav = rawCars.map((car) => ({
        ...car,
        favorite: favSet.has(car.id),
      }))
      setCars(carsWithFav)
      setTotal(totalCount)
      setTotalPages(pagesCount)
    } catch (err) {
      setError(err.message || 'Не вдалося завантажити список автомобілів')
    } finally {
      setIsLoading(false)
    }
  }, [page, limit, searchTerm, selectedDept, selectedFuel, minYear, maxYear, sort])

  useEffect(() => {
    fetchCars()
  }, [fetchCars])

  const toggleFavorite = useCallback(async (carId) => {
    let oldFav = false
    setCars((prev) =>
      prev.map((c) => {
        if (c.id === carId) {
          oldFav = Boolean(c.favorite)
          return { ...c, favorite: !oldFav }
        }
        return c
      }),
    )

    setSelectedCar((prev) =>
      prev && prev.id === carId ? { ...prev, favorite: !prev.favorite } : prev,
    )

    try {
      const res = await api.toggleFavorite(carId)
      if (res && Array.isArray(res.favorites)) {
        const favSet = new Set(res.favorites)
        setCars((prev) =>
          prev.map((c) => ({
            ...c,
            favorite: favSet.has(c.id),
          })),
        )
      }
    } catch (err) {
      setError(err.message || 'Не вдалося оновити обране')
      setCars((prev) => prev.map((c) => (c.id === carId ? { ...c, favorite: oldFav } : c)))
      setSelectedCar((prev) => (prev && prev.id === carId ? { ...prev, favorite: oldFav } : prev))
    }
  }, [])

  const addCar = useCallback(async (newCarData) => {
    setError(null)
    try {
      const created = await api.addCar(newCarData)
      if (created && created.status === 'published') {
        setCars((prev) => [created, ...prev])
      }
      return created
    } catch (err) {
      setError(err.message || 'Не вдалося додати автомобіль')
      throw err
    }
  }, [])

  const deleteCar = useCallback(async (carId) => {
    setError(null)
    try {
      await api.deleteCar(carId)
      setCars((prev) => prev.filter((car) => car.id !== carId))
      setSelectedCar((prev) => (prev?.id === carId ? null : prev))
    } catch (err) {
      setError(err.message || 'Не вдалося видалити автомобіль')
      throw err
    }
  }, [])

  const resetFilters = useCallback(() => {
    setSearchTermState('')
    setSelectedDeptState('')
    setSelectedFuelState('')
    setMinYearState('')
    setMaxYearState('')
    setOnlyFavorites(false)
    setSortState('newest')
    setPage(1)
  }, [])

  const filteredCars = useMemo(() => {
    return cars.filter((car) => {
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase().trim()
        const matchBrand = (car.brand || '').toLowerCase().includes(query)
        const matchModel = (car.model || '').toLowerCase().includes(query)
        const matchOwner = (car.owner || '').toLowerCase().includes(query)
        const matchFaculty = (car.faculty || '').toLowerCase().includes(query)
        if (!matchBrand && !matchModel && !matchOwner && !matchFaculty) {
          return false
        }
      }

      if (selectedDept && car.faculty !== selectedDept) {
        return false
      }

      if (
        selectedFuel &&
        !(car.fuel || car.engine || '').toLowerCase().includes(selectedFuel.toLowerCase())
      ) {
        return false
      }

      if (minYear && Number(car.year) < Number(minYear)) {
        return false
      }

      if (maxYear && Number(car.year) > Number(maxYear)) {
        return false
      }

      if (onlyFavorites && !car.favorite) {
        return false
      }

      return true
    })
  }, [cars, searchTerm, selectedDept, selectedFuel, minYear, maxYear, onlyFavorites])

  return {
    cars,
    filteredCars,
    isLoading,
    loading: isLoading,
    error,
    searchTerm,
    setSearchTerm,
    selectedDept,
    setSelectedDept,
    selectedFuel,
    setSelectedFuel,
    minYear,
    setMinYear,
    maxYear,
    setMaxYear,
    onlyFavorites,
    setOnlyFavorites,
    sort,
    setSort,
    page,
    setPage,
    total,
    totalPages,
    limit,
    selectedCar,
    setSelectedCar,
    toggleFavorite,
    addCar,
    deleteCar,
    resetFilters,
    refetch: fetchCars,
  }
}
