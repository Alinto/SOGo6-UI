'use client'

import { X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { memo, useMemo } from 'react'
import { useWatch, type UseFormReturn } from 'react-hook-form'
import { useMailLabelQueryNames } from '../hooks/use-mail-label-query-names'
import {
  buildMailSearchParams,
  defaultSearchFormValues,
  mailSearchParamsToQueryText,
  queryTextToSearchFormValues,
  splitQueryTokens,
  type SearchFormValues,
} from '../utils/mail-search-form'

const MATCH_ANY_TOKEN = 'match:any'

/**
 * Tokens of the query the advanced search form currently describes, in the
 * search bar's `key:value` syntax (e.g. `from:alice has:attachment`).
 */
export function useSearchQueryTokens(
  form: UseFormReturn<SearchFormValues>
): string[] {
  const values = useWatch({ control: form.control }) as SearchFormValues
  const labelNames = useMailLabelQueryNames()
  return useMemo(
    () =>
      splitQueryTokens(
        mailSearchParamsToQueryText(
          buildMailSearchParams({ ...defaultSearchFormValues, ...values }),
          labelNames
        )
      ),
    [values, labelNames]
  )
}

/** Number of criteria and filters in `tokens` (`match:any` is not one). */
export function countSearchCriteria(tokens: string[]): number {
  return tokens.filter((token) => token !== MATCH_ANY_TOKEN).length
}

interface SearchQueryPreviewProps {
  form: UseFormReturn<SearchFormValues>
}

/**
 * Shows the advanced search form as the query the search bar will display,
 * one removable token per criterion, so the user sees what will be searched
 * and learns the bar's syntax.
 */
function SearchQueryPreview({ form }: SearchQueryPreviewProps) {
  const t = useTranslations('MAILS_COMMONS')
  const tokens = useSearchQueryTokens(form)
  const labelNames = useMailLabelQueryNames()

  // Removing a token re-reads the remaining query into the form: the same
  // parser as the search bar, so both always agree. Without an `in:` token
  // the search covers every folder.
  const removeToken = (index: number) => {
    const text = tokens.filter((_, i) => i !== index).join(' ')
    const next = queryTextToSearchFormValues(
      text,
      { ...form.getValues(), folder: 'all' },
      labelNames
    )
    form.reset(next, { keepDefaultValues: true })
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-muted-foreground text-xs font-semibold">
        {t('search.preview.label.string')}
      </span>
      {tokens.length > 0 ? (
        <ul
          className="flex flex-wrap gap-1.5"
          aria-label={t('search.preview.label.string')}
        >
          {tokens.map((token, index) => (
            <li
              key={`${index}-${token}`}
              className="bg-primary/10 text-foreground inline-flex h-7 items-center gap-0.5 rounded-md pr-1 pl-2.5 font-mono text-xs"
            >
              {token}
              <button
                type="button"
                onClick={() => removeToken(index)}
                className="hover:bg-primary/15 flex size-5 items-center justify-center rounded"
                aria-label={t('search.preview.remove.string', { token })}
              >
                <X className="size-3" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <span className="text-muted-foreground text-sm">
          {t('search.preview.empty.string')}
        </span>
      )}
      <span className="text-muted-foreground text-xs">
        {t('search.preview.hint.string')}
      </span>
    </div>
  )
}

export default memo(SearchQueryPreview)
