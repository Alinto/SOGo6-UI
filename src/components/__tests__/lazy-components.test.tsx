import { render, screen } from '@testing-library/react'
import {
  ComponentLoader,
  FormLoader,
  LazyWrapper,
  createLazyImport,
} from '../lazy-components'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

describe('Lazy Components', () => {
  describe('ComponentLoader', () => {
    it('should render the component loader', async () => {
      render(<ComponentLoader />)

      expect(screen.getByTestId('component-loader')).toBeInTheDocument()
      expect(await screen.findByText('loading.string')).toBeInTheDocument()
    })
  })

  describe('FormLoader', () => {
    it('should render the form loader', async () => {
      render(<FormLoader />)

      expect(screen.getByTestId('form-loader')).toBeInTheDocument()
      expect(await screen.findByText('loading.string')).toBeInTheDocument()
    })
  })

  describe('LazyWrapper', () => {
    it('should render children when provided', () => {
      render(
        <LazyWrapper>
          <div data-testid="child-component">Child Content</div>
        </LazyWrapper>
      )

      expect(screen.getByTestId('child-component')).toBeInTheDocument()
      expect(screen.getByText('Child Content')).toBeInTheDocument()
    })
  })

  describe('createLazyImport', () => {
    it('should create a lazy component', async () => {
      const TestComponent = () => (
        <div data-testid="test-component">Test Component</div>
      )
      const LazyTest = createLazyImport(() =>
        Promise.resolve({ default: TestComponent })
      )

      render(<LazyTest />)

      // Wait for component to load
      const component = await screen.findByTestId('test-component')
      expect(component).toBeInTheDocument()
    })
  })
})
