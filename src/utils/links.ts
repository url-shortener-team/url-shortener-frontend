import type { LinkItem } from '@/api/links'

export function formatLinkUses(link: Pick<LinkItem, 'max_uses' | 'use_count'>): string {
  return typeof link.max_uses === 'number'
    ? `${link.use_count} / ${link.max_uses}`
    : String(link.use_count)
}
