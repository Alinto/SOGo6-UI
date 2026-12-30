'use client'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CustomEditorCore } from '@/features/mails/components/compose/editor-core'
import type { Signature } from '@/features/user-profile/profile-types'
import { setDefaultSignature } from '@/features/user-profile/utils/signatures'
import { useAnnounceRemoved } from '@/hooks/use-announce-removed'
import { useListFocus } from '@/hooks/use-list-focus'
import { cn } from '@/lib/utils'
import {
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Star,
  Trash2,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, ReactNode, useId, useRef, useState } from 'react'
import { UseFormReturn } from 'react-hook-form'
import { IdentityFields } from './identity-fields'

interface IdentityCardProps {
  form: UseFormReturn<any>
  index: number
  identityCount: number
  isCollapsed: boolean
  onToggleCollapse: () => void
  onSetDefault: () => void
  onRemove: () => void
  translationNamespace?: string
  /**
   * card: a bordered box with a collapsible body (default).
   * row: a borderless row of a list card (name, address, badge and icon
   * buttons), its edit button opening the fields under it.
   */
  variant?: 'card' | 'row'
  /** Extra icon buttons shown before the edit and remove buttons. */
  actions?: ReactNode
  showRemoveButton?: boolean
  showDefaultBadge?: boolean
  disableFields?: {
    name?: boolean
    mail?: boolean
    replyTo?: boolean
    isDefault?: boolean
  }
  readOnlyFields?: {
    mail?: boolean
  }
  fieldLabels?: {
    name?: string
    email?: string
    replyTo?: string
    isDefault?: string
    isDefaultDescription?: string
  }
  fieldDescriptions?: {
    name?: string
    email?: string
    replyTo?: string
  }
  children?: ReactNode
  headerClassName?: string
  contentClassName?: string
  cardClassName?: string
  removeButtonTooltip?: string
  removeButtonDisabledTooltip?: string
  getInitials?: (name: string, fallback?: string) => string
  primaryBadgeClassName?: string
  t?: (key: string) => string
}

function defaultInitials(name: string, fallback = '?') {
  return (name || fallback)
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

/**
 * IdentityCard - Reusable component to display and edit one identity of a
 * form's `identities` array: a header (initials, name, address, default
 * badge, buttons) and, when expanded, its fields and children (signatures).
 */
export const IdentityCard = memo(function IdentityCard({
  form,
  index,
  identityCount,
  isCollapsed,
  onToggleCollapse,
  onSetDefault,
  onRemove,
  translationNamespace = 'IDENTITY_COMPONENT',
  variant = 'card',
  actions,
  showRemoveButton = true,
  showDefaultBadge = true,
  disableFields = {},
  readOnlyFields = {},
  fieldLabels = {},
  fieldDescriptions = {},
  children,
  headerClassName,
  contentClassName,
  cardClassName,
  removeButtonTooltip,
  removeButtonDisabledTooltip,
  getInitials = defaultInitials,
  primaryBadgeClassName,
  t: tProp,
}: IdentityCardProps) {
  const tNamespace = useTranslations(translationNamespace)
  const t = tProp ?? tNamespace
  const contentId = useId()

  const identityName = form.watch(`identities.${index}.name`) as string
  const identityMail = form.watch(`identities.${index}.mail`) as string
  const isDefault = form.watch(`identities.${index}.isDefault`) as boolean

  const isRow = variant === 'row'
  const displayName = identityName || t('labels.newIdentity')
  const removeLabel =
    identityCount === 1
      ? removeButtonDisabledTooltip || t('labels.atLeastOneIdentity')
      : removeButtonTooltip || t('labels.removeIdentity')

  let toggleLabel = isCollapsed
    ? t('accessibility.expandIdentity')
    : t('accessibility.collapseIdentity')
  let toggleIcon = isCollapsed ? (
    <ChevronDown className="text-muted-foreground size-4" />
  ) : (
    <ChevronUp className="text-muted-foreground size-4" />
  )
  if (isRow) {
    toggleLabel = t('labels.editIdentity.string')
    toggleIcon = <Pencil className="size-4" />
  }

  return (
    <div
      className={cn(
        !isRow && 'border-border overflow-hidden rounded-md border',
        cardClassName
      )}
    >
      {/* Header */}
      <div
        className={cn(
          'flex items-center justify-between gap-3',
          isRow ? 'px-4 py-3 sm:px-5' : 'bg-muted/50 px-4 py-3',
          headerClassName
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
            aria-hidden="true"
          >
            {getInitials(identityName)}
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className={cn(
                  'truncate text-sm',
                  isRow ? 'font-medium' : 'font-semibold'
                )}
              >
                {displayName}
              </span>
              {showDefaultBadge && isDefault && isRow ? (
                <Badge
                  variant="secondary"
                  className={cn('shrink-0 font-medium', primaryBadgeClassName)}
                >
                  {t('labels.default')}
                </Badge>
              ) : null}
            </span>
            <span
              className={cn(
                'text-muted-foreground truncate',
                isRow ? 'text-sm' : 'text-xs'
              )}
            >
              {identityMail || '—'}
            </span>
          </div>
          {showDefaultBadge && isDefault && !isRow ? (
            <span
              className={cn(
                'bg-primary/10 text-primary rounded-full px-2 py-0.5 text-xs font-medium',
                primaryBadgeClassName
              )}
            >
              {t('labels.default')}
            </span>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {actions}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn(
              isRow ? 'size-8' : 'size-6',
              isRow && !isCollapsed && 'bg-accent text-accent-foreground'
            )}
            onClick={onToggleCollapse}
            aria-label={`${toggleLabel}: ${displayName}`}
            title={isRow ? toggleLabel : undefined}
            aria-expanded={!isCollapsed}
            aria-controls={isCollapsed ? undefined : contentId}
          >
            {toggleIcon}
          </Button>
          {showRemoveButton ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={isRow ? 'size-8' : 'size-6'}
              onClick={onRemove}
              disabled={identityCount === 1}
              aria-label={`${removeLabel}: ${displayName}`}
              title={removeLabel}
            >
              <Trash2 className="text-destructive size-4" />
            </Button>
          ) : null}
        </div>
      </div>

      {/* Content */}
      {!isCollapsed ? (
        <div
          id={contentId}
          className={cn(
            'border-border space-y-4 border-t px-4 py-4',
            isRow && 'bg-muted/30 sm:px-5',
            contentClassName
          )}
        >
          <IdentityFields
            form={form}
            index={index}
            identityCount={identityCount}
            onSetDefault={onSetDefault}
            translationNamespace={translationNamespace}
            disableFields={disableFields}
            readOnlyFields={readOnlyFields}
            fieldLabels={fieldLabels}
            fieldDescriptions={fieldDescriptions}
          />
          {children}
        </div>
      ) : null}
    </div>
  )
})

IdentityCard.displayName = 'IdentityCard'

/**
 * SignaturesSection - Manages signatures for an identity
 * Used as a child component within IdentityCard
 */
export function SignaturesSection({
  form,
  identityIndex,
}: {
  form: UseFormReturn<any>
  identityIndex: number
}) {
  const t = useTranslations('IDENTITY_COMPONENT')
  const titleId = useId()
  const [collapsedSignatures, setCollapsedSignatures] = useState<
    Record<string, boolean>
  >({})
  const [newSignatureName, setNewSignatureName] = useState('')

  const signatures: Signature[] =
    form.watch(`identities.${identityIndex}.signatures`) || []
  const signatureNameExists = (name: string) =>
    signatures.some((signature) => signature.name === name)

  const setSignatures = (updated: Signature[]) => {
    form.setValue(`identities.${identityIndex}.signatures`, updated, {
      shouldDirty: true,
    })
  }

  const handleAddSignature = () => {
    const trimmed = newSignatureName.trim()
    if (!trimmed || signatureNameExists(trimmed)) return

    setSignatures([
      ...signatures,
      { name: trimmed, content: '', isDefault: false },
    ])
    setNewSignatureName('')
  }

  const announceRemoved = useAnnounceRemoved()
  const newSignatureRef = useRef<HTMLInputElement>(null)
  const listRef = useListFocus<HTMLUListElement>({
    fallbackRef: newSignatureRef,
  })

  const handleRemoveSignature = (name: string) => {
    announceRemoved(name)
    setSignatures(signatures.filter((signature) => signature.name !== name))
  }

  const handleToggleDefault = (signature: Signature) => {
    setSignatures(
      setDefaultSignature(
        signatures,
        signature.isDefault ? null : signature.name
      )
    )
  }

  const toggleDefaultLabel = (signature: Signature) =>
    signature.isDefault
      ? t('labels.unsetDefaultSignature.string')
      : t('labels.setDefaultSignature.string')

  const toggleCollapse = (name: string) => {
    setCollapsedSignatures((prev) => ({ ...prev, [name]: !prev[name] }))
  }

  return (
    <div className="space-y-3 border-t pt-4">
      <div className="space-y-1">
        <p id={titleId} className="text-sm leading-snug font-medium">
          {t('labels.signatures')}
        </p>
        <p className="text-muted-foreground text-sm">
          {t('labels.signaturesDescription')}
        </p>
      </div>

      {/* Existing Signatures */}
      {signatures.length > 0 ? (
        <ul ref={listRef} className="space-y-2" aria-labelledby={titleId}>
          {signatures.map((signature, signatureIndex) => (
            <li
              key={signature.name}
              data-focus-item={signature.name}
              className="border-border bg-background overflow-hidden rounded-lg border"
            >
              <div className="bg-muted/30 hover:bg-muted/50 flex items-center justify-between gap-2 py-1 pr-1 pl-3">
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center justify-between gap-2 py-1 text-left"
                  onClick={() => toggleCollapse(signature.name)}
                  aria-expanded={!collapsedSignatures[signature.name]}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-sm font-medium">
                      {signature.name}
                    </span>
                    {signature.isDefault ? (
                      <Badge variant="secondary" className="shrink-0">
                        {t('labels.default')}
                      </Badge>
                    ) : null}
                  </span>
                  {collapsedSignatures[signature.name] ? (
                    <ChevronDown className="size-4 shrink-0" />
                  ) : (
                    <ChevronUp className="size-4 shrink-0" />
                  )}
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  aria-pressed={signature.isDefault}
                  aria-label={`${toggleDefaultLabel(signature)}: ${signature.name}`}
                  title={toggleDefaultLabel(signature)}
                  onClick={() => handleToggleDefault(signature)}
                >
                  <Star
                    className={cn(
                      'size-4',
                      signature.isDefault && 'fill-primary text-primary'
                    )}
                  />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  onClick={() => handleRemoveSignature(signature.name)}
                  aria-label={`${t('labels.removeSignature.string')}: ${signature.name}`}
                  title={t('labels.removeSignature.string')}
                >
                  <Trash2 className="text-destructive size-4" />
                </Button>
              </div>
              {!collapsedSignatures[signature.name] ? (
                <div className="border-t p-3">
                  <CustomEditorCore
                    label={signature.name}
                    data={signature.content}
                    onChange={(value) => {
                      form.setValue(
                        `identities.${identityIndex}.signatures.${signatureIndex}.content`,
                        value,
                        { shouldDirty: true }
                      )
                    }}
                  />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {/* Add Signature */}
      <div className="flex gap-2">
        <Input
          ref={newSignatureRef}
          value={newSignatureName}
          onChange={(e) => setNewSignatureName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              handleAddSignature()
            }
          }}
          placeholder={t('labels.signaturePlaceholder')}
          aria-label={t('labels.signaturePlaceholder')}
          className="flex-1"
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={handleAddSignature}
          disabled={
            !newSignatureName.trim() ||
            signatureNameExists(newSignatureName.trim())
          }
          aria-label={t('labels.addSignature.string')}
          title={t('labels.addSignature.string')}
        >
          <Plus className="size-4" />
        </Button>
      </div>
    </div>
  )
}
