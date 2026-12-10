import { LazyWrapper } from '@/components/lazy-components'
import SettingsSectionsSkeleton from '@/features/user-settings/components/settings-skeleton'
import type React from 'react'
import { lazy } from 'react'
import type { MailFilter } from '../mail-filters-types'
import type { useUpdateMailFiltersSettingsMutation } from '../store/mail-filters-settings-api'

interface Props {
  data: MailFilter[] | undefined
  accountId: string
  update: ReturnType<typeof useUpdateMailFiltersSettingsMutation>[0]
}

const LazyFiltersFormCore = lazy(() => import('./filters-form-core'))

// The filters card, with a few rows
export const FILTERS_SKELETON_SECTIONS = [3]

const LazyFiltersForm: React.FC<Props> = (props) => (
  <LazyWrapper
    fallback={<SettingsSectionsSkeleton sections={FILTERS_SKELETON_SECTIONS} />}
  >
    <LazyFiltersFormCore {...props} />
  </LazyWrapper>
)

export default LazyFiltersForm
