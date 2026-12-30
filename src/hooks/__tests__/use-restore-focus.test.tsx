import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

function Page() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>event</button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>title</DialogTitle>
          <DialogDescription>description</DialogDescription>
        </DialogContent>
      </Dialog>
    </>
  )
}

describe('useRestoreFocus', () => {
  it('gives the focus back to the opener of a dialog without trigger', async () => {
    const user = userEvent.setup()
    render(<Page />)
    const opener = screen.getByText('event')

    await user.click(opener)
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(opener).not.toHaveFocus()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(opener).toHaveFocus())
  })

  it('leaves the focus alone when closed with the mouse', async () => {
    const user = userEvent.setup()
    render(<Page />)
    await user.click(screen.getByText('event'))
    await screen.findByRole('dialog')
    await user.click(screen.getByRole('button'))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    )
    expect(screen.getByText('event')).not.toHaveFocus()
  })

  it('gives it back when a field of the dialog focuses itself', async () => {
    const user = userEvent.setup()
    function FormPage() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button onClick={() => setOpen(true)}>create</button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent>
              <DialogTitle>title</DialogTitle>
              <DialogDescription>description</DialogDescription>
              <input aria-label="name" autoFocus />
            </DialogContent>
          </Dialog>
        </>
      )
    }
    render(<FormPage />)

    for (let time = 0; time < 2; time++) {
      await user.click(screen.getByText('create'))
      expect(await screen.findByLabelText('name')).toHaveFocus()
      await user.keyboard('{Escape}')
      await waitFor(() => expect(screen.getByText('create')).toHaveFocus())
    }
  })

  it('gives it back to the menu button when a menu entry opened the dialog', async () => {
    const user = userEvent.setup()
    function MenuPage() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger>actions</DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={() => setOpen(true)}>
                rename
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent>
              <DialogTitle>title</DialogTitle>
              <DialogDescription>description</DialogDescription>
            </DialogContent>
          </Dialog>
        </>
      )
    }
    render(<MenuPage />)

    screen.getByText('actions').focus()
    await user.keyboard('{Enter}')
    await screen.findByRole('menuitem')
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('dialog')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.getByText('actions')).toHaveFocus())
  })
})
