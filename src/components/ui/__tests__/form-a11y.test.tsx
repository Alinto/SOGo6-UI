import { EmailsTagInput } from '@/components/ui/emails-tag-input'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { MultiSelect } from '@/components/ui/multi-select'
import { subscribeToAnnouncements } from '@/lib/a11y/announcer'
import '@testing-library/jest-dom'
import { act, render, screen } from '@testing-library/react'
import { createRef, useImperativeHandle, type ReactElement } from 'react'
import { useForm, type UseFormReturn } from 'react-hook-form'

type Values = { field: string }
const formRef = createRef<UseFormReturn<Values>>()

function Harness({
  children,
  description,
}: {
  children: ReactElement
  description?: string
}) {
  const form = useForm<Values>({ defaultValues: { field: '' } })
  useImperativeHandle(formRef, () => form)
  return (
    <Form {...form}>
      <FormField
        control={form.control}
        name="field"
        render={() => (
          <FormItem>
            <FormLabel>Field</FormLabel>
            <FormControl>{children}</FormControl>
            {description && <FormDescription>{description}</FormDescription>}
            <FormMessage />
          </FormItem>
        )}
      />
    </Form>
  )
}

describe('FormControl', () => {
  it('only references the description and message that are shown', () => {
    const { unmount } = render(
      <Harness>
        <Input />
      </Harness>
    )
    const input = screen.getByLabelText('Field')
    expect(input).not.toHaveAttribute('aria-describedby')

    act(() => formRef.current!.setError('field', { message: 'Wrong' }))
    expect(input).toHaveAccessibleDescription('Wrong')
    unmount()

    render(
      <Harness description="Help">
        <Input />
      </Harness>
    )
    expect(screen.getByLabelText('Field')).toHaveAccessibleDescription('Help')
  })

  it('announces an error once, when it appears', () => {
    const listener = jest.fn()
    const unsubscribe = subscribeToAnnouncements(listener)
    render(
      <Harness>
        <Input />
      </Harness>
    )
    act(() => formRef.current!.setError('field', { message: 'Wrong' }))
    act(() => formRef.current!.setError('field', { message: 'Wrong' }))
    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledWith('Wrong', 'polite')
    unsubscribe()
  })

  it.each([
    ['EmailsTagInput', <EmailsTagInput key="e" onChange={jest.fn()} />],
    [
      'MultiSelect',
      <MultiSelect
        key="m"
        options={[{ value: 'a', label: 'A' }]}
        onValueChange={jest.fn()}
      />,
    ],
  ])('names and describes %s', (_name, field) => {
    render(<Harness description="Help">{field}</Harness>)
    const control = screen.getByLabelText('Field')
    expect(control).toHaveAccessibleName('Field')
    expect(control).toHaveAccessibleDescription(/^Help/)
  })
})
