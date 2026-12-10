import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SidebarFilter } from './SidebarFilter'

describe('SidebarFilter', () => {
  const defaultProps = {
    isAuth: false,
    selectedDepartment: '',
    onSelectDepartment: vi.fn(),
    selectedFuel: '',
    onSelectFuel: vi.fn(),
    minYear: '',
    onMinYearChange: vi.fn(),
    maxYear: '',
    onMaxYearChange: vi.fn(),
    onlyFavorites: false,
    onToggleFavorites: vi.fn(),
    onReset: vi.fn(),
  }

  it('toggles department and fuel filters and triggers reset', async () => {
    const user = userEvent.setup()
    const onSelectDepartment = vi.fn()
    const onSelectFuel = vi.fn()
    const onReset = vi.fn()

    render(
      <SidebarFilter
        {...defaultProps}
        onSelectDepartment={onSelectDepartment}
        onSelectFuel={onSelectFuel}
        onReset={onReset}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Кафедра ІПЗ' }))
    expect(onSelectDepartment).toHaveBeenCalledWith('Кафедра ІПЗ')

    await user.click(screen.getByRole('button', { name: 'Електро' }))
    expect(onSelectFuel).toHaveBeenCalledWith('Електро')

    await user.click(screen.getByRole('button', { name: 'Скинути' }))
    expect(onReset).toHaveBeenCalledTimes(1)
  })

  it('deselects already active department and fuel pill', async () => {
    const user = userEvent.setup()
    const onSelectDepartment = vi.fn()
    const onSelectFuel = vi.fn()

    render(
      <SidebarFilter
        {...defaultProps}
        selectedDepartment="Кафедра ІСТ"
        selectedFuel="Дизель"
        onSelectDepartment={onSelectDepartment}
        onSelectFuel={onSelectFuel}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Кафедра ІСТ' }))
    expect(onSelectDepartment).toHaveBeenCalledWith('')

    await user.click(screen.getByRole('button', { name: 'Дизель' }))
    expect(onSelectFuel).toHaveBeenCalledWith('')
  })

  it('shows favorites checkbox only when authenticated', async () => {
    const user = userEvent.setup()
    const onToggleFavorites = vi.fn()

    const { rerender } = render(<SidebarFilter {...defaultProps} isAuth={false} />)
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()

    rerender(
      <SidebarFilter {...defaultProps} isAuth={true} onToggleFavorites={onToggleFavorites} />,
    )
    const checkbox = screen.getByRole('checkbox')
    await user.click(checkbox)
    expect(onToggleFavorites).toHaveBeenCalledWith(true)
  })
})
