import {
  AlertTriangle,
  ArrowDownNarrowWide,
  ArrowDownWideNarrow,
  ClockArrowDown,
  ClockArrowUp,
  Contact2,
  FileText,
  Folder,
  Globe,
  Inbox,
  Layers,
  Send,
  ShieldX,
  Trash2,
  type LucideProps,
} from 'lucide-react'

/**
 * Icons that can be chosen by name at runtime (folder types, sort options...).
 *
 * Replaces `DynamicIcon` from `lucide-react/dynamic`, which references every
 * Lucide icon (~3800 modules) through dynamic imports: the dev server had to
 * compile all of them and went over 8 GB of RAM. Add an entry here when a new
 * name is needed; the `AppIconName` type makes TypeScript list the valid ones.
 */
const ICONS = {
  'alert-triangle': AlertTriangle,
  'arrow-down-narrow-wide': ArrowDownNarrowWide,
  'arrow-down-wide-narrow': ArrowDownWideNarrow,
  'clock-arrow-down': ClockArrowDown,
  'clock-arrow-up': ClockArrowUp,
  'contact-2': Contact2,
  'file-text': FileText,
  folder: Folder,
  globe: Globe,
  inbox: Inbox,
  layers: Layers,
  send: Send,
  'shield-x': ShieldX,
  'trash-2': Trash2,
} as const

export type AppIconName = keyof typeof ICONS

export interface AppIconProps extends LucideProps {
  name: AppIconName
}

export function AppIcon({ name, ...props }: AppIconProps) {
  const Icon = ICONS[name]
  return <Icon {...props} />
}
