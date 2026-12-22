import '@testing-library/jest-dom'
import { render } from '@testing-library/react'
import QRCode from '../qrcode'

// filepath: src/components/ui/qrcode.test.tsx

jest.mock('next-qrcode', () => ({
  useQRCode: () => ({
    Canvas: ({
      text,
      options,
    }: {
      text: string
      options: Record<string, unknown>
    }) => (
      <div
        data-testid="qrcode-canvas"
        data-text={text}
        data-options={JSON.stringify(options)}
      />
    ),
  }),
}))

describe('QRCode', () => {
  it('renders the QRCode component with the correct text and options', () => {
    const text = 'https://example.com'
    const { getByTestId } = render(<QRCode text={text} label="Setup code" />)
    const canvas = getByTestId('qrcode-canvas')

    expect(canvas).toBeInTheDocument()
    expect(canvas).toHaveAttribute('data-text', text)
    expect(canvas).toHaveAttribute(
      'data-options',
      JSON.stringify({
        errorCorrectionLevel: 'M',
        margin: 3,
        scale: 4,
        width: 200,
        color: {
          dark: '#000000FF',
          light: '#FFFFFFFF',
        },
      })
    )
    expect(canvas).toMatchSnapshot()
    expect(canvas.closest('[role="img"]')).toHaveAccessibleName('Setup code')
  })
})
