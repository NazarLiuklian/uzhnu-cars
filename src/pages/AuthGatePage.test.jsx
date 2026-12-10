import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthGatePage } from './AuthGatePage'

describe('AuthGatePage', () => {
  it('renders authorization prompt and navigation links', () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: '/auth-gate', state: { from: '/add-car' } }]}>
        <AuthGatePage />
      </MemoryRouter>,
    )

    expect(screen.getByText('Потрібна авторизація')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Перейти до авторизації/ })).toHaveAttribute(
      'href',
      '/login',
    )
    expect(screen.getByRole('link', { name: 'Повернутися до каталогу' })).toHaveAttribute(
      'href',
      '/',
    )
  })
})
