import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatBar } from './StatBar'

describe('StatBar', () => {
  it('renders label and count', () => {
    render(<StatBar label="BMW" count={7} height={120} color="#2563eb" />)

    expect(screen.getByText('BMW')).toBeInTheDocument()
    expect(screen.getByText('7')).toBeInTheDocument()
  })
})
