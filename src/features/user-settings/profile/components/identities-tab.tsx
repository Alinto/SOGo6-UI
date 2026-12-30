'use client'

import { Button } from '@/components/ui/button'
import {
  IdentityCard,
  SignaturesSection,
} from '@/features/user-settings/components/identity-card'
import { emptyIdentity } from '@/features/user-settings/components/identity-fields'
import { SettingsSection } from '@/features/user-settings/components/settings-page-layout'
import { useAnnounceRemoved } from '@/hooks/use-announce-removed'
import { useListFocus } from '@/hooks/use-list-focus'
import { Plus, Star } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { useFieldArray, UseFormReturn, useFormState } from 'react-hook-form'
import { ProfileFormData } from '../form/profile-schema'

interface IdentitiesTabProps {
  form: UseFormReturn<ProfileFormData>
  uiConfig?: Record<string, unknown>
}

interface IdentityRowProps {
  form: UseFormReturn<ProfileFormData>
  index: number
  identityCount: number
  isEditing: boolean
  onToggleEdit: () => void
  onSetDefault: () => void
  onRemove: () => void
  uiConfig?: Record<string, unknown>
}

/** One identity of the list: a row that opens its fields when edited. */
function IdentityRow({
  form,
  index,
  identityCount,
  isEditing,
  onToggleEdit,
  onSetDefault,
  onRemove,
  uiConfig,
}: IdentityRowProps) {
  const t = useTranslations('IDENTITY_COMPONENT')
  // Admin permissions for editing
  const canEditName = !!uiConfig?.SOGO_D_IDENTITIES_CUSTOM_NAME_ENABLED
  const canEditMail = !!uiConfig?.SOGO_D_IDENTITIES_CUSTOM_FROM_ENABLED
  const canEditReplyTo = !!uiConfig?.SOGO_D_IDENTITIES_CUSTOM_REPLY_TO_ENABLED
  const isMainIdentity = index === 0
  const isDefault = form.watch(`identities.${index}.isDefault`)
  const name = form.watch(`identities.${index}.name`)

  return (
    <IdentityCard
      variant="row"
      form={form}
      index={index}
      identityCount={identityCount}
      isCollapsed={!isEditing}
      onToggleCollapse={onToggleEdit}
      onSetDefault={onSetDefault}
      onRemove={onRemove}
      showRemoveButton={!isMainIdentity && identityCount > 1}
      actions={
        identityCount > 1 && !isDefault ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={onSetDefault}
            aria-label={`${t('labels.setAsDefault')}: ${name || t('labels.newIdentity')}`}
            title={t('labels.setAsDefault')}
          >
            <Star className="size-4" />
          </Button>
        ) : null
      }
      disableFields={{
        name: !canEditName,
        mail: isMainIdentity || !canEditMail,
        replyTo: !canEditReplyTo,
        // The default identity is chosen with the row's star button
        isDefault: true,
      }}
      readOnlyFields={{
        mail: isMainIdentity && !canEditMail,
      }}
    >
      <SignaturesSection form={form} identityIndex={index} />
    </IdentityCard>
  )
}

/** "Sending identities" card: one row per identity, "Add identity" on top. */
export function IdentitiesTab({ form, uiConfig }: IdentitiesTabProps) {
  const tProfile = useTranslations('FORM_PROFILE')
  const t_identities = useTranslations('IDENTITY_COMPONENT')
  const { control, watch } = form
  // Rows being edited, by field id (stable when a row above is removed)
  const [editing, setEditing] = useState<Record<string, boolean>>({})
  // Index of the identity just added: it opens so its fields can be filled
  const [addedIndex, setAddedIndex] = useState<number | null>(null)

  const {
    fields: identityFields,
    append: appendIdentity,
    remove: removeIdentity,
  } = useFieldArray({
    control,
    name: 'identities',
  })

  const identities = watch('identities')
  const hasDefault = identities?.some((id) => id.isDefault)
  const { errors } = useFormState({ control, name: 'identities' })
  const identityErrors = errors.identities

  // Ensure at least one identity is default
  useEffect(() => {
    if (!hasDefault && identities?.length > 0) {
      form.setValue('identities.0.isDefault', true, { shouldDirty: true })
    }
  }, [hasDefault, identities, form])

  const announceRemoved = useAnnounceRemoved()
  const listRef = useListFocus<HTMLUListElement>()

  const handleRemoveIdentity = (index: number) => {
    if (identityFields.length <= 1) return
    announceRemoved(identities[index]?.name || identities[index]?.mail)
    const wasDefault = identities[index]?.isDefault
    removeIdentity(index)
    setAddedIndex(null)
    if (wasDefault) {
      setTimeout(() => {
        form.setValue('identities.0.isDefault', true, { shouldDirty: true })
      }, 0)
    }
  }

  const handleSetDefault = (index: number) => {
    identityFields.forEach((_, i) => {
      form.setValue(`identities.${i}.isDefault`, i === index, {
        shouldDirty: true,
      })
    })
  }

  const handleAddIdentity = () => {
    setAddedIndex(identityFields.length)
    appendIdentity({ ...emptyIdentity, signatures: [] })
  }

  // A row is open when the user opened it, else when it was just added
  // or fails validation (so its errors are visible)
  const isOpen = (id: string, index: number) =>
    editing[id] ??
    (index === addedIndex ||
      (Array.isArray(identityErrors) && Boolean(identityErrors[index])))

  const canCreateCustomIdentities = !!uiConfig?.SOGO_D_IDENTITIES_ENABLED
  // Errors on the list as a whole (react-hook-form puts them in `root`)
  const listError = Array.isArray(identityErrors)
    ? (identityErrors as { root?: { message?: string } }).root?.message
    : identityErrors?.message

  return (
    <SettingsSection
      title={tProfile('sections.identities')}
      description={tProfile('sections.identitiesDescription.string')}
      actions={
        canCreateCustomIdentities ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddIdentity}
          >
            <Plus className="size-4" />
            {t_identities('labels.addIdentity')}
          </Button>
        ) : null
      }
    >
      {identityFields.length > 0 ? (
        <ul ref={listRef} className="divide-y">
          {identityFields.map((identityField, i) => (
            <li key={identityField.id} data-focus-item={identityField.id}>
              <IdentityRow
                form={form}
                index={i}
                identityCount={identityFields.length}
                isEditing={isOpen(identityField.id, i)}
                onToggleEdit={() =>
                  setEditing((prev) => ({
                    ...prev,
                    [identityField.id]: !isOpen(identityField.id, i),
                  }))
                }
                onSetDefault={() => handleSetDefault(i)}
                onRemove={() => handleRemoveIdentity(i)}
                uiConfig={uiConfig}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground px-4 py-6 text-center text-sm sm:px-5">
          {t_identities('labels.noIdentities.string')}
        </p>
      )}
      {listError ? (
        <p role="alert" className="text-destructive px-4 py-3 text-sm sm:px-5">
          {listError}
        </p>
      ) : null}
    </SettingsSection>
  )
}
