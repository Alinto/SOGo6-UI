import { Form } from '@/components/ui/form'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useForm } from 'react-hook-form'
import {
  PP_DEFAULT,
  PP_GRAVATAR,
  PP_LIBRAVATAR,
} from '../../../store/user-preferences-api-types'
import { BasicInfoTab } from '../basic-info-tab'

// ── Mocks ─────────────────────────────────────────────────────────────────────

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

jest.mock('@/features/user-profile/components/profile-avatar', () => ({
  ProfileAvatar: ({ pictureSource }: { pictureSource: string }) => (
    <div data-testid="profile-avatar" data-picture-source={pictureSource} />
  ),
}))

jest.mock('@/components/ui/forms/select-form', () => {
  return function MockSelectForm({ value, onValueChange, options }: any) {
    return (
      <select
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        data-testid="picture-select"
      >
        {options?.map((opt: any) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    )
  }
})

// ── Helpers ───────────────────────────────────────────────────────────────────

const DEFAULT_VALUES = {
  profilePictureSource: PP_DEFAULT,
  mail: 'john@example.com',
  uid: 'jdoe',
  cn: 'John Doe',
  team: 'Engineering',
  company: 'Acme Corp',
  aliases: [] as string[],
}

function Wrapper(defaultValues: Partial<typeof DEFAULT_VALUES> = {}) {
  const form = useForm({
    defaultValues: { ...DEFAULT_VALUES, ...defaultValues },
  })
  return (
    <Form {...form}>
      <BasicInfoTab form={form as any} />
    </Form>
  )
}

/** Value shown next to a read-only label. */
function valueOf(label: string) {
  const term = screen.getByText(label, { selector: 'dt' })
  return term.nextElementSibling as HTMLElement
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('BasicInfoTab', () => {
  it('is a single titled card', () => {
    render(<Wrapper />)
    expect(
      screen.getByRole('heading', { name: 'sections.personalInfo.string' })
    ).toBeInTheDocument()
    expect(
      screen.getByText('sections.personalInfoDescription.string')
    ).toBeInTheDocument()
  })

  describe('read-only rows', () => {
    it('shows the name, address and user ID', () => {
      render(<Wrapper />)
      expect(valueOf('basicInfo.fullName')).toHaveTextContent('John Doe')
      expect(valueOf('basicInfo.email')).toHaveTextContent('john@example.com')
      expect(valueOf('basicInfo.uid')).toHaveTextContent('jdoe')
    })

    it('shows a dash for a missing value', () => {
      render(<Wrapper uid="" cn="" mail="" />)
      expect(valueOf('basicInfo.uid')).toHaveTextContent('—')
      expect(valueOf('basicInfo.fullName')).toHaveTextContent('—')
      expect(valueOf('basicInfo.email')).toHaveTextContent('—')
    })

    it('shows the team and the company when present', () => {
      render(<Wrapper />)
      expect(valueOf('extraInfo.team')).toHaveTextContent('Engineering')
      expect(valueOf('extraInfo.company')).toHaveTextContent('Acme Corp')
    })

    it('hides the team and the company when empty', () => {
      render(<Wrapper team="" company="" />)
      expect(screen.queryByText('extraInfo.team')).not.toBeInTheDocument()
      expect(screen.queryByText('extraInfo.company')).not.toBeInTheDocument()
    })
  })

  describe('aliases', () => {
    it('hides the aliases row when there are none', () => {
      render(<Wrapper aliases={[]} />)
      expect(screen.queryByText('basicInfo.aliases')).not.toBeInTheDocument()
    })

    it('lists the aliases', () => {
      render(<Wrapper aliases={['alias1@example.com', 'alias2@example.com']} />)
      const items = within(valueOf('basicInfo.aliases')).getAllByRole(
        'listitem'
      )
      expect(items.map((item) => item.textContent)).toEqual([
        'alias1@example.com',
        'alias2@example.com',
      ])
    })
  })

  describe('profile picture', () => {
    it('offers the four sources', () => {
      render(<Wrapper />)
      const options = within(screen.getByTestId('picture-select')).getAllByRole(
        'option'
      )
      expect(options.map((o) => o.textContent)).toEqual([
        'profilePictureSource.useDefault',
        'profilePictureSource.useGravatar',
        'profilePictureSource.useLibravatar',
        'profilePictureSource.useCustom',
      ])
    })

    it('labels the picture row', () => {
      render(<Wrapper />)
      expect(screen.getByText('profilePictureSource.title')).toBeInTheDocument()
      expect(
        screen.getByText('profilePictureSource.description')
      ).toBeInTheDocument()
    })

    it('selects the saved source', () => {
      render(<Wrapper profilePictureSource={PP_GRAVATAR} />)
      expect(screen.getByTestId('picture-select')).toHaveValue(PP_GRAVATAR)
      expect(screen.getByTestId('profile-avatar')).toHaveAttribute(
        'data-picture-source',
        PP_GRAVATAR
      )
    })

    it('previews the chosen source', async () => {
      render(<Wrapper />)
      await userEvent.selectOptions(
        screen.getByTestId('picture-select'),
        PP_LIBRAVATAR
      )
      expect(screen.getByTestId('profile-avatar')).toHaveAttribute(
        'data-picture-source',
        PP_LIBRAVATAR
      )
    })
  })
})
