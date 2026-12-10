import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CarCard } from './CarCard'

const mockCar = {
  id: 1,
  brand: 'Audi',
  model: 'A4',
  owner: 'Петренко О.І.',
  faculty: 'Кафедра ІПЗ',
  fuel: 'Бензин (2.0 л, 190 к.с.)',
  engineVolume: '2.0 л',
  year: 2020,
  favorite: false,
  imageUrl: 'https://example.com/audi.jpg',
}

describe('CarCard', () => {
  it('renders car brand, model, owner, tags, and image', () => {
    render(<CarCard car={mockCar} />)

    expect(screen.getByText('Audi A4')).toBeInTheDocument()
    expect(screen.getByText('Власник: Петренко О.І.')).toBeInTheDocument()
    expect(screen.getByText('Кафедра ІПЗ')).toBeInTheDocument()
    expect(screen.getByText('Бензин')).toBeInTheDocument()
    expect(screen.getByText('2.0 л')).toBeInTheDocument()
    expect(screen.getByText('2020 р.')).toBeInTheDocument()

    const img = screen.getByAltText('Audi A4')
    expect(img).toHaveAttribute('src', 'https://example.com/audi.jpg')
  })

  it('renders placeholder text when image is missing', () => {
    render(<CarCard car={{ ...mockCar, imageUrl: '', image: '' }} />)
    expect(screen.getByText('[ Фото Авто Audi ]')).toBeInTheDocument()
  })

  it('calls onClick when card is clicked or activated with Enter', async () => {
    const user = userEvent.setup()
    const handleClick = vi.fn()
    render(<CarCard car={mockCar} onClick={handleClick} />)

    const card = screen.getByRole('button')
    await user.click(card)
    expect(handleClick).toHaveBeenCalledWith(mockCar)

    fireEvent.keyDown(card, { key: 'Enter' })
    expect(handleClick).toHaveBeenCalledTimes(2)
  })

  it('calls onToggleFavorite without triggering card onClick', async () => {
    const user = userEvent.setup()
    const handleClick = vi.fn()
    const handleToggleFav = vi.fn()

    render(
      <CarCard
        car={{ ...mockCar, favorite: true }}
        showFavorite
        onToggleFavorite={handleToggleFav}
        onClick={handleClick}
      />,
    )

    const favButton = screen.getByRole('button', { name: 'Додати в обране' })
    expect(favButton).toHaveTextContent('♥')

    await user.click(favButton)
    expect(handleToggleFav).toHaveBeenCalledWith(1)
    expect(handleClick).not.toHaveBeenCalled()
  })

  it('calls onDelete without triggering card onClick', async () => {
    const user = userEvent.setup()
    const handleClick = vi.fn()
    const handleDelete = vi.fn().mockResolvedValue(undefined)

    render(<CarCard car={mockCar} onDelete={handleDelete} onClick={handleClick} />)

    const delButton = screen.getByRole('button', { name: 'Видалити Audi A4' })
    await user.click(delButton)

    expect(handleDelete).toHaveBeenCalledWith(1)
    expect(handleClick).not.toHaveBeenCalled()
  })
})
