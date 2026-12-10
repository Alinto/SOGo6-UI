import { LazyWrapper } from '@/components/lazy-components'
import type React from 'react'
import { lazy } from 'react'
import type { MailFilter } from '../mail-filters-types'

interface FilterEditDialogProps {
  open: boolean
  filter?: MailFilter
  accountId: string
  onOpenChange: (open: boolean) => void
  onSave: (filter: MailFilter) => void
}

const LazyFilterEditDialog = lazy(() => import('./filter-form-core'))

const FilterEditDialog: React.FC<FilterEditDialogProps> = (props) => (
  // The dialog opens once its code is loaded: nothing to show meanwhile.
  <LazyWrapper fallback={null}>
    <LazyFilterEditDialog {...props} />
  </LazyWrapper>
)

export default FilterEditDialog
