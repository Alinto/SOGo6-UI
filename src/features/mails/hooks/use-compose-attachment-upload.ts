'use client'

import { isPwaOutboxEnabled } from '@/features/offline/flags'
import { probeNetwork } from '@/features/offline/network/probe'
import {
  ATTACHMENT_MAX_BYTES,
  ATTACHMENT_MAX_COUNT,
} from '@/features/offline/types'
import { announce } from '@/lib/a11y/announcer'
import { useAppDispatch } from '@/lib/redux/hooks'
import { createClientId } from '@/lib/utils/create-client-id'
import { useTranslations } from 'next-intl'
import React from 'react'
import { toast } from 'sonner'
import { useUploadAttachmentMutation } from '../store/mail-api'
import {
  addAttachment,
  renameAttachment,
  updateAttachmentProgress,
  updateMailKey,
} from '../store/mail-compose-slice'
import { waitForPendingDraftSave } from '../utils/draft-save-tracker'

interface UseComposeAttachmentUploadOptions {
  draftId: string
  accountId: string
  mailKey: string | null
}

export function useComposeAttachmentUpload({
  draftId,
  accountId,
  mailKey,
}: UseComposeAttachmentUploadOptions) {
  const dispatch = useAppDispatch()
  const t = useTranslations('PWA')
  const tAnnounce = useTranslations('ANNOUNCEMENTS')
  const [uploadAttachment, { isLoading: isUploading }] =
    useUploadAttachmentMutation()

  // Every upload must target the draft key obtained by the first one: an
  // upload without key creates a new server draft, and only the attachments
  // of the key finally sent go out with the message.
  const mailKeyRef = React.useRef(mailKey)
  React.useEffect(() => {
    if (mailKey) mailKeyRef.current = mailKey
  }, [mailKey])
  const uploadQueueRef = React.useRef<Promise<void>>(Promise.resolve())

  const [isDragOver, setIsDragOver] = React.useState(false)
  const dragCounterRef = React.useRef(0)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    const resetDragState = () => {
      dragCounterRef.current = 0
      setIsDragOver(false)
    }
    // capture phase: fires before CKEditor's stopPropagation on drop
    document.addEventListener('drop', resetDragState, true)
    // dragend: fires when an internal drag ends anywhere
    document.addEventListener('dragend', resetDragState)
    return () => {
      document.removeEventListener('drop', resetDragState, true)
      document.removeEventListener('dragend', resetDragState)
    }
  }, [])

  /** Uploads run one batch after the other, so later ones reuse the key. */
  const processFiles = (files: FileList | File[]) => {
    const incoming = Array.from(files)
    const run = uploadQueueRef.current.then(() => uploadFiles(incoming))
    uploadQueueRef.current = run.catch(() => undefined)
    return run
  }

  const announceError = (name: string) =>
    announce(tAnnounce('mail.attach_failed.string', { name }), 'assertive')

  const uploadFiles = async (incoming: File[]) => {
    if (incoming.length > ATTACHMENT_MAX_COUNT) {
      toast.error(t('attachment_too_many.string'))
      return
    }

    const online = !isPwaOutboxEnabled() || (await probeNetwork())
    // An autosave in flight may be creating the draft: use its key.
    const savedKey = await waitForPendingDraftSave(draftId)
    if (savedKey) mailKeyRef.current = savedKey

    for (const file of incoming) {
      if (file.size > ATTACHMENT_MAX_BYTES) {
        toast.error(t('attachment_quota.string'))
        continue
      }

      const tempId = createClientId()

      dispatch(
        addAttachment({
          draftId,
          attachment: {
            draftId: tempId,
            name: file.name,
            size: file.size,
            type: file.type,
            file,
            uploadStatus: online ? 'uploading' : 'pending',
            uploadProgress: online ? 0 : 100,
          },
        })
      )

      if (!online) continue

      try {
        const result = await uploadAttachment({
          accountId,
          mailKey: mailKeyRef.current,
          file,
        })
        if (!('error' in result) && result.data?.data) {
          const serverFilename = result.data.data.filename
          const serverMailKey = result.data.data.key
          announce(tAnnounce('mail.attached.string', { name: file.name }))

          dispatch(
            updateAttachmentProgress({
              draftId,
              attachmentId: tempId,
              progress: 100,
              status: 'completed',
              dropFile: !isPwaOutboxEnabled(),
            })
          )

          if (serverFilename) {
            dispatch(
              renameAttachment({
                draftId,
                attachmentId: tempId,
                name: serverFilename,
              })
            )
          }
          if (serverMailKey) {
            mailKeyRef.current = serverMailKey
            dispatch(updateMailKey({ draftId, mailKey: serverMailKey }))
          }
        } else {
          dispatch(
            updateAttachmentProgress({
              draftId,
              attachmentId: tempId,
              progress: 0,
              status: 'error',
            })
          )
          announceError(file.name)
        }
      } catch {
        announceError(file.name)
        dispatch(
          updateAttachmentProgress({
            draftId,
            attachmentId: tempId,
            progress: 0,
            status: 'error',
          })
        )
      }
    }
  }

  const handleAttachmentClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    await processFiles(files)
    e.target.value = ''
  }

  const isFileDrag = (e: React.DragEvent) =>
    e.dataTransfer.types.includes('Files')

  const handleDragEnter = (e: React.DragEvent) => {
    if (!isFileDrag(e)) return
    e.preventDefault()
    dragCounterRef.current++
    setIsDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    if (!isFileDrag(e)) return
    e.preventDefault()
    dragCounterRef.current--
    if (dragCounterRef.current === 0) {
      setIsDragOver(false)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    if (!isFileDrag(e)) return
    e.preventDefault()
  }

  const handleDrop = async (e: React.DragEvent) => {
    if (!isFileDrag(e)) return
    e.preventDefault()
    dragCounterRef.current = 0
    setIsDragOver(false)
    const files = e.dataTransfer.files
    if (!files || files.length === 0) return
    await processFiles(files)
  }

  return {
    fileInputRef,
    isDragOver,
    isUploading,
    handleAttachmentClick,
    handleFileChange,
    handleDragEnter,
    handleDragLeave,
    handleDragOver,
    handleDrop,
  }
}
