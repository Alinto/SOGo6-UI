'use client'

import { createLazyImport } from '@/components/lazy-components'
import { Skeleton } from '@/components/ui/skeleton'
import LoadingRegion from '@/components/ui/skeletons/loading-region'
import React from 'react'
import ComposeEditorErrorBoundary from './compose-editor-error-boundary'

const EDITOR_TOOLBAR_BUTTONS = 9

/** Placeholder of the rich text editor while its chunk loads: toolbar, text. */
const EditorLoader = () => (
  <LoadingRegion className="h-full rounded-lg border">
    <div className="flex flex-wrap items-center gap-1 border-b p-2">
      {Array.from({ length: EDITOR_TOOLBAR_BUTTONS }, (_, i) => (
        <Skeleton key={i} className="h-7 w-7" />
      ))}
    </div>
    <div className="space-y-3 p-4">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  </LoadingRegion>
)

const LazyComposeEditorCore = createLazyImport(
  () =>
    import('@/features/mails/components/compose/compose-editor-core').then(
      (m) => ({ default: m.ComposeEditorCore as React.ComponentType })
    ),
  <EditorLoader />
)

interface CustomEditorProps {
  draftId: string
}

const CustomEditor = ({ draftId }: CustomEditorProps) => {
  return (
    <ComposeEditorErrorBoundary draftId={draftId}>
      <LazyComposeEditorCore draftId={draftId} />
    </ComposeEditorErrorBoundary>
  )
}

export default CustomEditor
