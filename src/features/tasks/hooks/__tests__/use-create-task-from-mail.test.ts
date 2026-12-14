import { renderHook } from '@testing-library/react'

const mockDispatch = jest.fn()
jest.mock('@/lib/redux/hooks', () => ({
  useAppDispatch: () => mockDispatch,
}))
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

import { openCreateForm } from '../../store/tasks-ui-slice'
import { useCreateTaskFromMail } from '../use-create-task-from-mail'

describe('useCreateTaskFromMail', () => {
  it('opens the task form with the subject and sender', () => {
    const { result } = renderHook(() => useCreateTaskFromMail())
    result.current({
      subject: ' Budget review ',
      from: { name: 'Alice', email: 'alice@example.org' },
    })
    expect(mockDispatch).toHaveBeenCalledWith(
      openCreateForm({
        title: 'Budget review',
        description: 'from_mail.string\nAlice',
      })
    )
  })

  it('works without a mail loaded', () => {
    const { result } = renderHook(() => useCreateTaskFromMail())
    result.current(undefined)
    expect(mockDispatch).toHaveBeenLastCalledWith(
      openCreateForm({ title: '', description: 'from_mail.string' })
    )
  })
})
