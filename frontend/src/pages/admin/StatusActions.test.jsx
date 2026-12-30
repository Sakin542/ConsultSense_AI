import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { manageService } from '../../services'
import { StatusActions } from './Consultations'

vi.mock('../../services', () => ({ manageService: { moveConsultation: vi.fn(() => Promise.resolve({})) }, consultationService: {} }))

it('asks before it publishes, because people are notified', async () => {
  const onMoved = vi.fn()
  render(<StatusActions id={3} next={['draft', 'published']} onMoved={onMoved} />)

  await userEvent.click(screen.getByRole('button', { name: 'Publish' }))
  expect(manageService.moveConsultation).not.toHaveBeenCalled()

  await userEvent.click(screen.getByRole('button', { name: 'Yes' }))
  expect(manageService.moveConsultation).toHaveBeenCalledWith(3, 'published')
  await waitFor(() => expect(onMoved).toHaveBeenCalledOnce())
})

it('moves back to draft at once', async () => {
  render(<StatusActions id={3} next={['draft']} onMoved={() => {}} />)
  await userEvent.click(screen.getByRole('button', { name: 'Back to draft' }))
  expect(manageService.moveConsultation).toHaveBeenCalledWith(3, 'draft')
})
