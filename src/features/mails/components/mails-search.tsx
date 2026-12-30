'use client'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { MultiSelect } from '@/components/ui/combomultiple'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { usePathname, useRouter } from '@/lib/i18n/navigation'
import { useAppDispatch, useAppSelector } from '@/lib/redux/hooks'
import { zodResolver } from '@hookform/resolvers/zod'
import { SearchIcon, SlidersHorizontal, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useParams, useSearchParams } from 'next/navigation'
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useMailLabelQueryNames } from '../hooks/use-mail-label-query-names'
import { useMailListLabels } from '../hooks/use-mail-list-labels'
import { useQueryTokenKeyNames } from '../hooks/use-query-token-key-names'
import type { MailSearchFieldScope, MailSearchParams } from '../mails-types'
import { clearMailSearch, setMailSearch } from '../store/mail-search-slice'
import {
  MAIL_LIST_LABEL_PARAM,
  toMailListApiFilter,
} from '../utils/client-mail-list-filter'
import { folderPathFromParams } from '../utils/folder-path-from-params'
import {
  ADVANCED_QUERY_TOKEN_RE,
  ADVANCED_SEARCH_ROUTE_SEGMENT,
  buildAdvancedSearchPath,
  buildMailSearchParams,
  defaultSearchFormValues,
  isSimpleBarCompatible,
  mailSearchParamsToFormValues,
  mailSearchParamsToQueryText,
  queryTextToSearchFormValues,
  SEARCH_FIELD_SCOPE_TARGET,
  searchFormSchema,
  type SearchFormValues,
  type SimpleSearchField,
} from '../utils/mail-search-form'
import {
  applyQuickFilterToSearch,
  quickFilterToSearchParams,
  searchParamsToQuickFilter,
  type MailListQuickFilter,
} from '../utils/quick-filter-search'
import { takeTypedKey } from '../utils/search-query-chips'
import SearchFolders, { ALL_FOLDERS } from './search-folders'
import SearchMoreOptions from './search-more-options'
import SearchQueryPreview, {
  countSearchCriteria,
  useSearchQueryTokens,
} from './search-query-preview'
import SearchTokenBar from './search-token-bar'

// Key focusing the search field from anywhere in the mail module, as in
// most mail clients. Shown in the field while it is empty.
const SEARCH_SHORTCUT_KEY = '/'
// The shortcut is only shown where a keyboard is likely: not on phones and
// tablets, which have no mouse or trackpad whatever their width.
const SEARCH_SHORTCUT_MEDIA =
  '(min-width: 768px) and (hover: hover) and (pointer: fine)'

/** Whether a key press happens while the user is typing somewhere. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
  )
}

// Order in which the simple-search box picks the field it displays/reads
// from when several scopes are selected at once.
const READ_PRIORITY: SimpleSearchField[] = ['subject', 'from', 'to', 'text']

/** Identifies the quick filters of the list (URL `filter=` and `label=`). */
function toQuickFilterKey(filter: string | undefined, labels: string[]) {
  return `${filter ?? ''}|${labels.join('\n')}`
}

export function MailsSearch() {
  const formT = useTranslations('FORM_COMMONS')
  const t = useTranslations('MAILS_COMMONS')
  const dispatch = useAppDispatch()
  const { account, folder } = useParams()
  const accountId = Array.isArray(account)
    ? (account[0] ?? '0')
    : (account ?? '0')
  const currentFolderPath = folderPathFromParams(
    folder as string | string[] | undefined
  )
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const { push } = useRouter()

  // A new search's result set has its own page count, unrelated to whatever
  // page the previous view was on — keep the URL's `page` param from
  // stranding the user on an empty/truncated page (same convention as
  // ListFilter's filter changes).
  // With `dropQuickFilters`, the quick filters (`filter=`, `label=`) are also
  // removed, as their criteria are then carried by the search itself, except
  // `keepLabels` (labels the search cannot express).
  const resetPageParam = (
    dropQuickFilters = false,
    keepLabels: string[] = []
  ) => {
    const newParams = new URLSearchParams(searchParams.toString())
    newParams.delete('page')
    if (dropQuickFilters) {
      newParams.delete('filter')
      newParams.delete(MAIL_LIST_LABEL_PARAM)
      keepLabels.forEach((label) =>
        newParams.append(MAIL_LIST_LABEL_PARAM, label)
      )
    }
    const query = newParams.toString()
    if (query === searchParams.toString()) return
    push(query ? `${pathname}?${query}` : pathname)
  }

  // Sets the quick filters of the mail list (same URL handling as ListFilter
  // and useMailListLabelFilter: other params kept, back to the first page).
  const applyQuickFilter = ({ filter, labels }: MailListQuickFilter) => {
    const newParams = new URLSearchParams(searchParams.toString())
    newParams.delete('filter')
    newParams.delete(MAIL_LIST_LABEL_PARAM)
    newParams.delete('page')
    if (filter) newParams.set('filter', filter)
    labels.forEach((label) => newParams.append(MAIL_LIST_LABEL_PARAM, label))
    const query = newParams.toString()
    const current = searchParams.toString()
    if (query === current) return
    push(query ? `${pathname}?${query}` : pathname)
  }

  const mailSearch = useAppSelector((state) => state.mailSearch)
  const isSearchActiveForAccount =
    mailSearch.isActive && mailSearch.accountId === accountId

  // The quick filters of the list (read, unread, important, attachments,
  // labels) are shown in the bar as `key:value` tokens (e.g. `is:read
  // label:Work`), so the user sees what filters the list and can edit it like
  // any query. Without a search, the bar shows them alone; during a search,
  // they narrow the search itself (see useFolderMessages) and the bar shows
  // the resulting search.
  const isOnAdvancedSearchRoute =
    currentFolderPath === ADVANCED_SEARCH_ROUTE_SEGMENT
  const quickFilter = toMailListApiFilter(searchParams.get('filter'))
  const quickFilterLabels = useMailListLabels()
  // Labels are written in the bar by their shown name (`label:Work`, not
  // `label:$label2`) and read back to their keyword on submit.
  const labelNames = useMailLabelQueryNames()
  const keyNames = useQueryTokenKeyNames()
  const toQueryText = useCallback(
    (params: MailSearchParams) =>
      mailSearchParamsToQueryText(params, labelNames),
    [labelNames]
  )
  const quickFilterKey = toQuickFilterKey(quickFilter, quickFilterLabels)
  const quickFilterText = useMemo(() => {
    if (isOnAdvancedSearchRoute) return ''
    const params = quickFilterToSearchParams(quickFilter, quickFilterLabels)
    return params ? toQueryText(params) : ''
  }, [isOnAdvancedSearchRoute, quickFilter, quickFilterLabels, toQueryText])
  const showsQuickFilter = !isSearchActiveForAccount && quickFilterText !== ''
  const quickFilteredSearch = useMemo(
    () =>
      applyQuickFilterToSearch(
        mailSearch.params ?? {},
        quickFilter,
        quickFilterLabels
      ),
    [mailSearch.params, quickFilter, quickFilterLabels]
  )
  // Labels of the quick filter the active search cannot express: they are
  // not part of the bar's query, so they stay in the URL when it is submitted.
  const keptQuickLabels = isSearchActiveForAccount
    ? quickFilteredSearch.clientLabels
    : []

  // Advanced search route of `params`, keeping the given quick filter labels.
  const advancedSearchPath = (params: MailSearchParams, labels: string[]) => {
    const path = buildAdvancedSearchPath(accountId, params)
    if (labels.length === 0) return path
    const extra = new URLSearchParams(
      labels.map((label) => [MAIL_LIST_LABEL_PARAM, label])
    )
    return `${path}${path.includes('?') ? '&' : '?'}${extra.toString()}`
  }

  const [advancedOpen, setAdvancedOpen] = useState(false)
  // The top bar switches from the simple (field-scope-driven) input to an
  // advanced-style "key:value" query bar whenever the active search can't be
  // expressed by the simple bar — either because it was launched from the
  // advanced modal, or because the user typed a recognized operator (e.g.
  // "to:") directly into the simple bar.
  const [barMode, setBarMode] = useState<'simple' | 'advanced'>('simple')
  const [advancedQueryText, setAdvancedQueryText] = useState('')
  // Set when typing a criterion switches the bar to advanced: the chip bar
  // then mounts with the focus in that criterion. Cleared once back to the
  // simple bar, so a later switch (a new search…) does not take the focus.
  const [focusLastChip, setFocusLastChip] = useState(false)
  if (barMode === 'simple' && focusLastChip) setFocusLastChip(false)
  const simplePrefilledRef = useRef(false)
  const queryInputRef = useRef<HTMLInputElement>(null)
  const mayHaveKeyboard = useMediaQuery(SEARCH_SHORTCUT_MEDIA)
  const [shortcutTooltipOpen, setShortcutTooltipOpen] = useState(false)
  const queryFieldRef = useRef<HTMLDivElement>(null)
  // Not once in the field: the shortcut is useless there, and Radix would
  // open the tooltip on focus too.
  const handleShortcutTooltipChange = (open: boolean) =>
    setShortcutTooltipOpen(
      open && !queryFieldRef.current?.contains(document.activeElement)
    )

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (
        event.key !== SEARCH_SHORTCUT_KEY ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.defaultPrevented ||
        isTypingTarget(event.target)
      ) {
        return
      }
      event.preventDefault()
      queryInputRef.current?.focus()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])
  const advancedPrefilledRef = useRef(false)
  // Quick filters the bar was last prefilled with during a search: the bar
  // is prefilled again when they change.
  const prefilledQuickKeyRef = useRef<string | null>(null)
  // Search the bar was last prefilled with (as query text, so the key order
  // of the params does not matter): the bar is prefilled again when the
  // search changes from outside it, e.g. labels checked one after the other
  // in the sidebar, or back/forward on the advanced search route.
  const prefilledSearchKeyRef = useRef<string | null>(null)

  // The simple search bar and the advanced search modal are deliberately
  // decoupled: each owns its own form and can set the active mail search on
  // its own, without needing the other to be opened or filled in first.
  const simpleForm = useForm<SearchFormValues>({
    resolver: zodResolver(searchFormSchema),
    defaultValues: defaultSearchFormValues,
  })
  const advancedForm = useForm<SearchFormValues>({
    resolver: zodResolver(searchFormSchema),
    defaultValues: defaultSearchFormValues,
  })

  useEffect(() => {
    if (!isSearchActiveForAccount) return
    const params = mailSearch.params ?? {}
    const searchKey = toQueryText(params)
    if (
      simplePrefilledRef.current &&
      prefilledQuickKeyRef.current === quickFilterKey &&
      prefilledSearchKeyRef.current === searchKey
    ) {
      return
    }
    if (!quickFilteredSearch.applied && isSimpleBarCompatible(params)) {
      setBarMode('simple')
      simpleForm.reset(mailSearchParamsToFormValues(params))
    } else {
      setBarMode('advanced')
      setAdvancedQueryText(toQueryText(quickFilteredSearch.params))
    }
    simplePrefilledRef.current = true
    prefilledQuickKeyRef.current = quickFilterKey
    prefilledSearchKeyRef.current = searchKey
  }, [
    isSearchActiveForAccount,
    mailSearch.params,
    quickFilteredSearch,
    quickFilterKey,
    toQueryText,
    simpleForm,
  ])

  // Re-synced on every open (see `closeAdvancedModal` resetting the ref on
  // close) rather than once per search-activation lifecycle — otherwise
  // editing the active search from the top bar while the modal is closed
  // would leave it showing stale field values the next time it's opened.
  useEffect(() => {
    if (!advancedOpen || advancedPrefilledRef.current) return
    const params = mailSearch.params ?? {}
    // Only reflect the active search here when it actually requires the
    // advanced form to express (bcc, attachments, dates, labels, etc.) —
    // a search that came from the simple bar (e.g. typing "tutu" writes it
    // to subject/from under the hood) must stay local to the simple bar
    // and not leak into the advanced modal's fields. The quick filters are
    // included: submitting the modal replaces the URL that holds them.
    if (
      isSearchActiveForAccount &&
      (quickFilteredSearch.applied || !isSimpleBarCompatible(params))
    ) {
      advancedForm.reset(
        mailSearchParamsToFormValues(quickFilteredSearch.params)
      )
    } else if (
      currentFolderPath &&
      currentFolderPath !== ADVANCED_SEARCH_ROUTE_SEGMENT
    ) {
      // No advanced search to restore — default the folder scope to
      // whichever folder the user is currently browsing instead of the
      // form's hardcoded INBOX default, with the quick filters shown in the
      // bar.
      const quickParams = showsQuickFilter
        ? quickFilterToSearchParams(quickFilter, quickFilterLabels)
        : null
      if (quickParams) {
        advancedForm.reset(
          mailSearchParamsToFormValues({
            ...quickParams,
            folders: [currentFolderPath],
          })
        )
      } else {
        advancedForm.setValue('folder', currentFolderPath)
      }
    }
    advancedPrefilledRef.current = true
  }, [
    advancedOpen,
    isSearchActiveForAccount,
    mailSearch.params,
    quickFilteredSearch,
    showsQuickFilter,
    quickFilter,
    quickFilterLabels,
    advancedForm,
    currentFolderPath,
  ])

  useEffect(() => {
    if (!isSearchActiveForAccount) {
      // The search can also be cleared from outside this component (e.g.
      // useFolderMessages clearing it on folder navigation) — reset the
      // forms here too so the bar's query/scope don't linger stale.
      simpleForm.reset(defaultSearchFormValues)
      advancedForm.reset(defaultSearchFormValues)
      simplePrefilledRef.current = false
      advancedPrefilledRef.current = false
      prefilledQuickKeyRef.current = null
      prefilledSearchKeyRef.current = null
      // Re-run on each quick filter change, so the bar follows the buttons.
      setBarMode(quickFilterText ? 'advanced' : 'simple')
      setAdvancedQueryText(quickFilterText)
    }
  }, [
    isSearchActiveForAccount,
    simpleForm,
    advancedForm,
    mailSearch.isActive,
    mailSearch.accountId,
    accountId,
    quickFilterText,
  ])

  const advancedTokens = useSearchQueryTokens(advancedForm)
  const advancedCriteriaCount = countSearchCriteria(advancedTokens)
  const advancedFolder = useWatch({
    control: advancedForm.control,
    name: 'folder',
  })

  const fieldScopeOptions: { value: MailSearchFieldScope; label: string }[] = [
    { value: 'subject', label: t('subject.string') },
    { value: 'sender', label: t('search.scope.sender.string') },
    { value: 'to', label: t('search.to_or_cc.string') },
    { value: 'entire_message', label: t('search.scope.entire_message.string') },
  ]

  const fieldScope = useWatch({
    control: simpleForm.control,
    name: 'fieldScope',
  })
  const activeTargets = useMemo(
    () =>
      Array.from(
        new Set(fieldScope.map((scope) => SEARCH_FIELD_SCOPE_TARGET[scope]))
      ),
    [fieldScope]
  )
  const readField =
    READ_PRIORITY.find((field) => activeTargets.includes(field)) ?? 'text'
  const activeValueRaw = useWatch({
    control: simpleForm.control,
    name: readField,
  })
  // `from`/`to` are multi-value fields (autocomplete tags in the advanced
  // modal), but the simple bar is a single plain-text input — it only ever
  // reads/writes their first (and only, while simple-bar-compatible) entry.
  const activeValue = Array.isArray(activeValueRaw)
    ? (activeValueRaw[0] ?? '')
    : activeValueRaw

  const setSimpleSearchField = (field: SimpleSearchField, value: string) => {
    if (field === 'from' || field === 'to') {
      simpleForm.setValue(field, value ? [value] : [], { shouldDirty: true })
    } else {
      simpleForm.setValue(field, value, { shouldDirty: true })
    }
  }

  const handleActiveValueChange = (value: string) => {
    activeTargets.forEach((field) => setSimpleSearchField(field, value))
  }

  // Typing a recognized "key:value" operator into the simple bar (e.g.
  // "to:") switches it into the advanced query bar, carrying over what was
  // already typed instead of discarding it.
  const handleQueryInputChange = (value: string) => {
    if (barMode === 'advanced') {
      setAdvancedQueryText(value)
      return
    }
    // `to:j`, or a key and its colon as shown (`Label:`): on to the chips.
    if (ADVANCED_QUERY_TOKEN_RE.test(value) || takeTypedKey(value, keyNames)) {
      setBarMode('advanced')
      setAdvancedQueryText(value)
      // The advanced bar replaces the input: keep typing in the criterion.
      setFocusLastChip(true)
      return
    }
    handleActiveValueChange(value)
  }

  // Selecting/unselecting a scope moves the typed value to the newly
  // targeted field(s) instead of losing it — e.g. adding "Sender" to
  // "Subject" carries the text over into `from` too, so the API (which ORs
  // the fields together) stays in sync. At least one scope must stay
  // selected.
  const handleFieldScopeChange = (newScopes: string[]) => {
    if (newScopes.length === 0) return
    const scopes = newScopes as MailSearchFieldScope[]
    const previousTargets = activeTargets
    const newTargets = Array.from(
      new Set(scopes.map((scope) => SEARCH_FIELD_SCOPE_TARGET[scope]))
    )
    const currentValue = activeValue

    previousTargets
      .filter((field) => !newTargets.includes(field))
      .forEach((field) => setSimpleSearchField(field, ''))

    if (currentValue) {
      newTargets
        .filter((field) => !previousTargets.includes(field))
        .forEach((field) => setSimpleSearchField(field, currentValue))
    }

    simpleForm.setValue('fieldScope', scopes, { shouldDirty: true })
  }

  const handleSimpleSubmit = (values: SearchFormValues) => {
    // The simple bar can write the query into several fields at once (one
    // per selected scope) — they must be ORed together so a match on any of
    // them is enough, unlike the advanced modal's default AND semantics. It
    // also always searches the folder currently open in the mail list,
    // unlike the advanced modal which lets the user pick any folder/scope.
    // The advanced-search route is a pseudo-folder, not a real one to search
    // in — this is reachable when a simple-bar-compatible advanced search is
    // reloaded/opened fresh (see isSimpleBarCompatible), which prefills the
    // bar in simple mode while still parked on that route. Keep whatever
    // real folder scope the active search already had instead of sending
    // the pseudo-segment itself as a folder.
    const folderScope = isOnAdvancedSearchRoute
      ? (mailSearch.params?.folders?.[0] ?? 'all')
      : currentFolderPath || 'all'
    const params = buildMailSearchParams({
      ...values,
      operator: 'OR',
      folder: folderScope,
    })
    // The bar already shows this search: no prefill over what was typed.
    prefilledSearchKeyRef.current = toQueryText(params)
    dispatch(
      setMailSearch({
        accountId,
        params,
        folder: currentFolderPath,
      })
    )
    if (isOnAdvancedSearchRoute) {
      push(advancedSearchPath(params, keptQuickLabels))
    } else {
      resetPageParam()
    }
  }

  // Applies the advanced bar's typed query text as the active search. Fields
  // the bar doesn't expose (currently just the folder scope) fall back to
  // whatever the active search already has, so editing the bar in place
  // doesn't silently widen/narrow the folder scope.
  const submitAdvancedQueryText = () => {
    const baseFolder =
      mailSearch.params?.folders?.[0] ?? (currentFolderPath || 'all')
    const values = queryTextToSearchFormValues(
      advancedQueryText,
      { ...defaultSearchFormValues, folder: baseFolder },
      labelNames
    )
    const params = buildMailSearchParams(values)

    // Outside a search, a query the quick filters can express (e.g. the
    // shown `is:read` edited into `is:unread label:Work`) stays a quick
    // filter: the list buttons follow it, and an emptied bar removes them.
    if (
      !isSearchActiveForAccount &&
      currentFolderPath &&
      !isOnAdvancedSearchRoute
    ) {
      const nextQuickFilter = searchParamsToQuickFilter(
        params,
        currentFolderPath
      )
      if (nextQuickFilter) {
        const nextText = toQueryText(
          quickFilterToSearchParams(
            nextQuickFilter.filter,
            nextQuickFilter.labels
          ) ?? {}
        )
        setBarMode(nextText ? 'advanced' : 'simple')
        setAdvancedQueryText(nextText)
        applyQuickFilter(nextQuickFilter)
        return
      }
    }

    // The quick filters shown in the bar are now part of the search: keeping
    // them in the URL would filter its results again, even once removed from
    // the query.
    const dropQuickFilters = isSearchActiveForAccount || showsQuickFilter
    simplePrefilledRef.current = true
    prefilledQuickKeyRef.current = dropQuickFilters
      ? toQuickFilterKey(undefined, keptQuickLabels)
      : quickFilterKey
    prefilledSearchKeyRef.current = toQueryText(params)
    setAdvancedQueryText(prefilledSearchKeyRef.current)
    dispatch(
      setMailSearch({
        accountId,
        params,
        folder: currentFolderPath,
      })
    )
    if (isOnAdvancedSearchRoute) {
      // The route's URL is the search: without a new one,
      // useSyncAdvancedSearchFromUrl would restore the previous search.
      push(advancedSearchPath(params, keptQuickLabels))
    } else {
      resetPageParam(dropQuickFilters, keptQuickLabels)
    }
  }

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (barMode === 'advanced') {
        submitAdvancedQueryText()
      } else {
        simpleForm.handleSubmit(handleSimpleSubmit)()
      }
    }
  }

  // Resets the prefill ref on close so the modal re-syncs from the active
  // search's current params the next time it's opened, instead of showing
  // whatever was there the last time it was primed.
  const closeAdvancedModal = (open: boolean) => {
    setAdvancedOpen(open)
    if (!open) advancedPrefilledRef.current = false
  }

  // The advanced modal's search is bookmarkable/shareable: submitting it
  // navigates to a dedicated `/advanced-search?...` URL (rather than staying
  // on the current folder, like the simple bar does) so the search survives
  // a reload and can be shared as a link.
  const handleAdvancedSubmit = (values: SearchFormValues) => {
    const params = buildMailSearchParams(values)
    simplePrefilledRef.current = true
    // The modal was prefilled with the quick filters (see above): the new
    // URL only keeps the labels the search could not express.
    prefilledQuickKeyRef.current = toQuickFilterKey(undefined, keptQuickLabels)
    prefilledSearchKeyRef.current = toQueryText(params)
    setBarMode('advanced')
    setAdvancedQueryText(prefilledSearchKeyRef.current)
    dispatch(
      setMailSearch({
        accountId,
        params,
        folder: ADVANCED_SEARCH_ROUTE_SEGMENT,
      })
    )
    push(advancedSearchPath(params, keptQuickLabels))
    closeAdvancedModal(false)
  }

  const clearSearch = () => {
    simpleForm.reset(defaultSearchFormValues)
    advancedForm.reset(defaultSearchFormValues)
    dispatch(clearMailSearch())
    simplePrefilledRef.current = false
    advancedPrefilledRef.current = false
    prefilledQuickKeyRef.current = null
    prefilledSearchKeyRef.current = null
    setBarMode('simple')
    setAdvancedQueryText('')
    // Clearing from the advanced-search route has nowhere else to fall back
    // to (it's not a real folder) — return to the inbox, like other exits
    // from a virtual/removed location do (see folder-messages-error-fallback).
    if (isOnAdvancedSearchRoute) {
      push(`/u/${accountId}/INBOX`)
    } else if (
      showsQuickFilter ||
      (isSearchActiveForAccount && quickFilteredSearch.applied)
    ) {
      // The bar shows the quick filters: clearing it removes them.
      applyQuickFilter({ labels: [] })
    }
  }

  const handleClearButtonClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    e.preventDefault()
    clearSearch()
  }

  // The clear button takes the place of the shortcut hint.
  const showsClearButton = isSearchActiveForAccount || showsQuickFilter
  const showsShortcut = mayHaveKeyboard && !showsClearButton

  return (
    <>
      <Form {...simpleForm}>
        {/* The app header sets an accent (violet) foreground color for its
            children; override it here so the search bar's text/icons render
            in the normal foreground color instead. */}
        <div className="text-foreground flex items-center gap-2">
          {barMode === 'advanced' && (
            <Badge variant="secondary" className="shrink-0">
              {t('search.advanced_bar_label.string')}
            </Badge>
          )}
          {/* One field: query, scope and advanced search, so that the three
              read as a single search control. */}
          {/* The field keeps one line of room in the header and floats: the
              advanced bar in use grows down over the page, on as many lines
              as its criteria need (icons stay on the first line). */}
          <div className="relative h-9 min-w-0 flex-1">
            <div className="border-input bg-background focus-within:ring-ring absolute inset-x-0 top-0 z-30 flex min-h-9 items-center rounded-md border shadow-xs focus-within:ring-1 has-[[data-expanded]]:items-start has-[[data-expanded]]:shadow-md">
              <TooltipProvider>
                <Tooltip
                  open={shortcutTooltipOpen && showsShortcut}
                  onOpenChange={handleShortcutTooltipChange}
                >
                  <TooltipTrigger asChild>
                    <div
                      ref={queryFieldRef}
                      className="group/search relative min-w-0 flex-1"
                      onFocus={() => setShortcutTooltipOpen(false)}
                    >
                      <SearchIcon className="text-muted-foreground pointer-events-none absolute top-[17px] left-3 size-4 -translate-y-1/2" />
                      {barMode === 'advanced' ? (
                        // Recognized criteria as "Key : value" chips, free text after.
                        <SearchTokenBar
                          className="pr-9 pl-9"
                          value={advancedQueryText}
                          onChange={setAdvancedQueryText}
                          onSubmit={submitAdvancedQueryText}
                          placeholder={t('search.advanced_placeholder.string')}
                          inputRef={queryInputRef}
                          autoFocusLastChip={focusLastChip}
                          labelColor={labelNames.colorOf}
                          labelTexts={labelNames.texts}
                        />
                      ) : (
                        <Input
                          ref={queryInputRef}
                          className="h-8 border-0 bg-transparent pr-9 pl-9 shadow-none focus-visible:ring-0"
                          placeholder={t('search.placeholder.string')}
                          aria-keyshortcuts="/"
                          value={activeValue}
                          onChange={(e) =>
                            handleQueryInputChange(e.target.value)
                          }
                          onKeyDown={handleInputKeyDown}
                        />
                      )}
                      {showsClearButton && (
                        <button
                          type="button"
                          onClick={handleClearButtonClick}
                          className="hover:bg-accent text-muted-foreground hover:text-foreground absolute top-[17px] right-2 -translate-y-1/2 rounded-full p-1"
                          aria-label={t('search.clear.string')}
                        >
                          <X className="size-4" />
                        </button>
                      )}
                      {showsShortcut && (
                        <kbd
                          aria-hidden
                          className="text-muted-foreground border-border pointer-events-none absolute top-[17px] right-2 -translate-y-1/2 rounded border px-1.5 font-mono text-xs leading-4 group-focus-within/search:hidden"
                        >
                          {SEARCH_SHORTCUT_KEY}
                        </kbd>
                      )}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">
                    {t('search.shortcut.string', { key: SEARCH_SHORTCUT_KEY })}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              {/* No room for the scope on phones: the query keeps the width,
                the advanced search still sets the fields. */}
              {barMode === 'simple' && (
                <>
                  <Separator
                    orientation="vertical"
                    className="hidden h-5 md:block"
                  />
                  <FormField
                    control={simpleForm.control}
                    name="fieldScope"
                    render={({ field }) => (
                      <FormItem className="hidden max-w-48 min-w-0 shrink-0 md:block">
                        <MultiSelect
                          ariaLabel={t('search.scope.label.string')}
                          className="h-8 border-0 bg-transparent font-normal shadow-none"
                          options={fieldScopeOptions}
                          selected={field.value}
                          onChange={handleFieldScopeChange}
                        />
                      </FormItem>
                    )}
                  />
                </>
              )}

              <div className="flex h-[34px] shrink-0 items-center">
                <Separator orientation="vertical" className="h-5" />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="mx-0.5 size-8 shrink-0"
                  onClick={() => closeAdvancedModal(true)}
                  aria-label={t('search.advanced.string')}
                  title={t('search.advanced.string')}
                >
                  <SlidersHorizontal className="size-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Form>

      <Dialog open={advancedOpen} onOpenChange={closeAdvancedModal}>
        <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
          <DialogHeader className="px-6 pt-5 pb-4">
            <DialogTitle>{t('search.advanced.string')}</DialogTitle>
          </DialogHeader>
          <Form {...advancedForm}>
            <form
              className="flex min-h-0 flex-1 flex-col"
              // react-hook-form's handleSubmit reads internal refs when the returned
              // handler runs on submit, not while this closure is created during render.
              // eslint-disable-next-line react-hooks/refs
              onSubmit={advancedForm.handleSubmit(handleAdvancedSubmit)}
            >
              <div className="scrollbar-thin-foreground flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 pb-5">
                <div className="bg-muted/60 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg px-3.5 py-3">
                  <span className="text-sm font-medium">
                    {t('search.search_in.string')}
                  </span>
                  <FormField
                    control={advancedForm.control}
                    name="folder"
                    render={({ field }) => (
                      <SearchFolders
                        value={field.value}
                        onValueChange={(path) => {
                          field.onChange(path)
                          // Subfolders mean nothing across every folder.
                          if (path === ALL_FOLDERS) {
                            advancedForm.setValue('includeSubfolders', false, {
                              shouldDirty: true,
                            })
                          }
                        }}
                        accountId={accountId}
                      />
                    )}
                  />
                  {advancedFolder !== ALL_FOLDERS && (
                    <FormField
                      control={advancedForm.control}
                      name="includeSubfolders"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-y-0 space-x-2">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="cursor-pointer font-normal">
                            {t('search.include_subfolders.string')}
                          </FormLabel>
                        </FormItem>
                      )}
                    />
                  )}
                </div>

                <SearchMoreOptions
                  form={advancedForm}
                  open={advancedOpen}
                  accountId={accountId}
                />
              </div>

              <div className="bg-muted/30 flex flex-col gap-4 border-t px-6 pt-4 pb-5">
                <SearchQueryPreview form={advancedForm} />
                <DialogFooter className="sm:justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => advancedForm.reset(defaultSearchFormValues)}
                  >
                    {formT('reset.default.string')}
                  </Button>
                  <Button type="submit">
                    <SearchIcon className="size-4" aria-hidden />
                    {t('search.confirm.string')}
                    {advancedCriteriaCount > 0 && (
                      <span
                        aria-hidden
                        className="bg-primary-foreground/20 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs"
                      >
                        {advancedCriteriaCount}
                      </span>
                    )}
                  </Button>
                </DialogFooter>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default memo(MailsSearch)
