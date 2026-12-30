import { Form } from '@/components/ui/form'
import { zodResolver } from '@hookform/resolvers/zod'
import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import { useForm } from 'react-hook-form'
import {
  defaultSearchFormValues,
  searchFormSchema,
  type SearchFormValues,
} from '../../utils/mail-search-form'
import SearchQueryPreview, {
  countSearchCriteria,
} from '../search-query-preview'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, params?: { token?: string }) =>
    params?.token ? `${key}:${params.token}` : key,
}))

// The built-in label `$label2` is shown by its translation.
jest.mock('../../hooks/use-mail-label-query-names', () => {
  const { buildLabelQueryNames } = jest.requireActual(
    '../../utils/label-query-names'
  )
  const names = buildLabelQueryNames(
    [{ name: '$label2', is_default: true }],
    () => 'To do'
  )
  return { useMailLabelQueryNames: () => names }
})

function TestHost({
  values,
  onValuesChange,
}: {
  values: Partial<SearchFormValues>
  onValuesChange?: (values: SearchFormValues) => void
}) {
  const form = useForm<SearchFormValues>({
    resolver: zodResolver(searchFormSchema),
    defaultValues: { ...defaultSearchFormValues, ...values },
  })
  onValuesChange?.(form.getValues())
  return (
    <Form {...form}>
      <SearchQueryPreview form={form} />
    </Form>
  )
}

const tokens = () =>
  screen.queryAllByRole('listitem').map((item) => item.textContent)

describe('SearchQueryPreview', () => {
  it('shows the form as search bar tokens', () => {
    render(
      <TestHost
        values={{ from: ['alice'], subject: 'budget 2027', isRead: 'unread' }}
      />
    )
    expect(tokens()).toEqual([
      'subject:"budget 2027"',
      'from:alice',
      'is:unread',
      'in:INBOX',
    ])
  })

  it('says when there is no criterion', () => {
    render(<TestHost values={{ folder: 'all' }} />)
    expect(tokens()).toEqual([])
    expect(screen.getByText('search.preview.empty.string')).toBeInTheDocument()
  })

  it('removes a criterion from the form', () => {
    let latest: SearchFormValues | undefined
    render(
      <TestHost
        values={{ from: ['alice'], hasAttachment: true }}
        onValuesChange={(values) => (latest = values)}
      />
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'search.preview.remove.string:has:attachment',
      })
    )

    expect(tokens()).toEqual(['from:alice', 'in:INBOX'])
    expect(latest?.hasAttachment).toBe(false)
    expect(latest?.from).toEqual(['alice'])
    expect(latest?.folder).toBe('INBOX')
  })

  it('shows a built-in label by its translation and keeps its keyword', () => {
    let latest: SearchFormValues | undefined
    render(
      <TestHost
        values={{ folder: 'all', labels: ['$label2', 'Perso'] }}
        onValuesChange={(values) => (latest = values)}
      />
    )
    expect(tokens()).toEqual(['label:"To do"', 'label:Perso'])

    fireEvent.click(
      screen.getByRole('button', {
        name: 'search.preview.remove.string:label:Perso',
      })
    )

    expect(tokens()).toEqual(['label:"To do"'])
    expect(latest?.labels).toEqual(['$label2'])
  })

  it('searches every folder once the folder token is removed', () => {
    let latest: SearchFormValues | undefined
    render(
      <TestHost
        values={{ subject: 'invoice', includeSubfolders: true }}
        onValuesChange={(values) => (latest = values)}
      />
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'search.preview.remove.string:in:INBOX',
      })
    )

    expect(latest?.folder).toBe('all')
    expect(latest?.subject).toBe('invoice')
  })
})

describe('countSearchCriteria', () => {
  it('does not count the match operator', () => {
    expect(countSearchCriteria(['match:any', 'from:a', 'subject:b'])).toBe(2)
  })
})
