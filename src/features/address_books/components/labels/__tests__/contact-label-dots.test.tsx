import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, string>) =>
    values ? `${key} ${Object.values(values).join(' ')}` : key,
}))

import { UNKNOWN_LABEL_COLOR } from '@/components/labels/label-utils'
import ContactLabelDots from '../contact-label-dots'
import { ContactLabelsProvider } from '../contact-labels-context'

const labels = [
  { name: 'CONTACT_FRIEND', color: '#eab308', is_default: true },
  { name: 'Perso', color: '#ff0000', is_default: false },
]

const dots = () =>
  Array.from(
    screen.getByTestId('contact-label-dots').querySelectorAll('span[style]')
  ) as HTMLElement[]

describe('ContactLabelDots', () => {
  it('draws nothing for a contact without label', () => {
    const { container } = render(<ContactLabelDots categories={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('draws one dot per label with its color and names it', () => {
    render(
      <ContactLabelsProvider labels={labels}>
        <ContactLabelDots categories={['CONTACT_FRIEND', 'Perso']} />
      </ContactLabelsProvider>
    )
    expect(dots().map((dot) => dot.style.backgroundColor)).toEqual([
      'rgb(234, 179, 8)',
      'rgb(255, 0, 0)',
    ])
    expect(
      screen.getByText(', labels.string labels.CONTACT_FRIEND, Perso')
    ).toHaveClass('sr-only')
  })

  it('draws an unknown label in grey', () => {
    render(
      <ContactLabelsProvider labels={labels}>
        <ContactLabelDots categories={['Imported']} />
      </ContactLabelsProvider>
    )
    expect(dots()[0].style.backgroundColor).toBe(UNKNOWN_LABEL_COLOR)
  })

  it('counts the labels past the third', () => {
    render(<ContactLabelDots categories={['A', 'B', 'C', 'D', 'E']} />)
    expect(dots()).toHaveLength(3)
    expect(screen.getByText('+2')).toBeInTheDocument()
  })
})
