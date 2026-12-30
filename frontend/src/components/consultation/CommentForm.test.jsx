import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { commentService } from '../../services'
import CommentForm from './CommentForm'

let user
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user }) }))
vi.mock('../../services', () => ({ commentService: { create: vi.fn(() => Promise.resolve({ message: 'Saved.' })) } }))

const show = (acceptsComments = true) => render(<MemoryRouter><CommentForm consultation={{ id: 4, acceptsComments }} onCreated={() => {}} /></MemoryRouter>)

beforeEach(() => {
  user = { id: 1, name: 'Rahim', email_verified_at: '2026-01-01', emailVerified: true, verified: true }
})

it('sends a comment only after the person agrees', async () => {
  show()
  const submit = screen.getByRole('button', { name: /submit/i })
  await userEvent.type(screen.getByPlaceholderText(/write freely/i), 'Buses are late every day')
  expect(submit.disabled).toBe(true)

  await userEvent.click(screen.getByLabelText(/i agree/i))
  await userEvent.click(submit)

  expect(commentService.create).toHaveBeenCalledOnce()
  expect(JSON.stringify(commentService.create.mock.calls[0])).toContain('Buses are late every day')
})

it('asks guests to sign in', () => {
  user = null
  show()
  expect(screen.queryByRole('button', { name: /submit/i })).toBeNull()
  expect(screen.getByRole('link', { name: /sign in to comment/i })).toBeTruthy()
})

it('explains when the consultation is closed', () => {
  show(false)
  expect(screen.getByText(/not open for comments/i)).toBeTruthy()
})
