import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Footer } from './Footer'
import { MainLayout } from './MainLayout'
import { Navbar } from './Navbar'

describe('Layouts', () => {
  it('renders Footer', () => {
    render(<Footer />)
    expect(screen.getByRole('contentinfo')).toHaveTextContent('УжНУ Cars')
  })

  it('renders Navbar', () => {
    render(<Navbar />)
    expect(screen.getByRole('navigation')).toHaveTextContent('УжНУ Cars')
  })

  it('renders MainLayout with Navbar, children, and Footer', () => {
    render(
      <MainLayout>
        <div>Основний контент</div>
      </MainLayout>,
    )

    expect(screen.getByRole('navigation')).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('Основний контент')
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })
})
