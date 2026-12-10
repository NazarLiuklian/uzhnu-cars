import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SubmissionItem } from './SubmissionItem'

describe('SubmissionItem', () => {
  it('renders pending submission details', () => {
    render(
      <SubmissionItem
        submission={{
          brand: 'Skoda',
          model: 'Octavia',
          year: 2019,
          owner: 'Іванов І.І.',
          faculty: 'Кафедра ІПЗ',
          status: 'pending',
        }}
      />,
    )

    expect(screen.getByText('Skoda Octavia (2019)')).toBeInTheDocument()
    expect(screen.getByText(/Іванов І\.І\./)).toBeInTheDocument()
    expect(screen.getByText('⏳ На перевірці')).toBeInTheDocument()
  })

  it('renders published submission badge', () => {
    render(
      <SubmissionItem
        submission={{
          title: 'Tesla Model Y (2023)',
          subtitle: 'Викладач: Сидоренко О.В.',
          status: 'published',
        }}
      />,
    )

    expect(screen.getByText('Tesla Model Y (2023)')).toBeInTheDocument()
    expect(screen.getByText('✅ Опубліковано')).toBeInTheDocument()
  })
})
