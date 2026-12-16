'use client'

import LoadingRegion from '@/components/ui/skeletons/loading-region'
import SkeletonForm from '@/components/ui/skeletons/skeleton-form'
import Spinner from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'
import { ComponentType, lazy, ReactNode, Suspense } from 'react'

/*
 * Loading fallbacks of lazy-loaded code. A chunk usually arrives in a few
 * hundred milliseconds: the skeletons fade in after a short delay, so a fast
 * load shows nothing at all.
 */

/** Generic fallback of a lazy component whose shape is unknown. */
export const ComponentLoader = ({ className = '' }: { className?: string }) => {
  const t = useTranslations('COMMONS')
  return (
    <div
      data-testid="component-loader"
      className={cn(
        'animate-skeleton-in flex items-center justify-center p-4',
        className
      )}
    >
      <Spinner
        size="lg"
        className="text-muted-foreground"
        label={t('loading.string')}
      />
    </div>
  )
}

/** Fallback of a lazy form: labelled fields. */
export const FormLoader = () => (
  <LoadingRegion data-testid="form-loader" className="p-6">
    <SkeletonForm layout="fields" sections={[2, 3]} titles={false} />
  </LoadingRegion>
)

// Simple lazy wrapper for any component
export function LazyWrapper({
  children,
  fallback = <ComponentLoader />,
}: {
  children: ReactNode
  fallback?: ReactNode
}) {
  return <Suspense fallback={fallback}>{children}</Suspense>
}

// Simple utility to make any import lazy
export function createLazyImport(
  importFn: () => Promise<{ default: ComponentType }>,
  fallback: ReactNode = <ComponentLoader />
) {
  const LazyComponent = lazy(importFn)

  return function LazyWrapper(props: Record<string, unknown>) {
    return (
      <Suspense fallback={fallback}>
        <LazyComponent {...props} />
      </Suspense>
    )
  }
}

/**
 * Usage Examples:
 *
 * 1. Basic lazy wrapper:
 * <LazyWrapper fallback={<FormLoader />}>
 *   <HeavyComponent />
 * </LazyWrapper>
 *
 * 2. Create lazy components:
 * const LazyDataTable = createLazyImport(
 *   () => import('@/components/ui/data-table'),
 *   <ComponentLoader />
 * )
 *
 * 3. Direct lazy imports in pages:
 * const HeavyFeature = lazy(() => import('@/features/heavy-feature'))
 *
 * function MyPage() {
 *   return (
 *     <Suspense fallback={<ComponentLoader />}>
 *       <HeavyFeature />
 *     </Suspense>
 *   )
 * }
 *
 * 4. Route-level splitting:
 * export default lazy(() => import('./HeavyPage'))
 */

// For development build optimization, consider:
// - Using dynamic imports in route components
// - Splitting large feature modules
// - Using React.memo for components that don't need frequent re-renders
// - Code-splitting at the page/route level with Next.js dynamic imports
