import { parseDateTimeInAppTimeZoneToComparableTimestamp } from '@/lib/time'

type DatedSheet = { id: string; start_date: string | null; start_time: string | null }

export function groupTripSheetsByStartDate<T extends DatedSheet>(sheets: T[]) {
  const ordered = [...sheets].sort((a, b) =>
    (a.start_date ?? '9999-12-31').localeCompare(b.start_date ?? '9999-12-31') ||
    (a.start_time ?? '00:00').localeCompare(b.start_time ?? '00:00') || a.id.localeCompare(b.id)
  )
  const groups = new Map<string | null, T[]>()
  for (const sheet of ordered) {
    const rows = groups.get(sheet.start_date) ?? []
    rows.push(sheet)
    groups.set(sheet.start_date, rows)
  }
  return [...groups].map(([date, rows]) => ({ date, rows }))
}

export function formatTripSheetDay(date: string | null) {
  const timestamp = parseDateTimeInAppTimeZoneToComparableTimestamp(date, null)
  return timestamp === null ? 'Date not set' : new Intl.DateTimeFormat('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(timestamp))
}

export type OperationalTripSheet = {
  id: string
  title: string | null
  start_date: string | null
  start_time: string | null
  end_date: string | null
  end_time: string | null
  updated_at: string | null
  assignedUsers: Array<{ resourceUserId: string; label: string }>
}

export function filterOperationalTripSheets(sheets: OperationalTripSheet[], search: string) {
  const term = search.trim().toLowerCase()
  return term ? sheets.filter(sheet => (sheet.title ?? '').toLowerCase().includes(term) ||
    sheet.assignedUsers.some(user => user.label.toLowerCase().includes(term))) : sheets
}

export function updateTripSheetSelection(selected: ReadonlySet<string>, ids: string[], checked: boolean) {
  const next = new Set(selected)
  for (const id of ids) { if (checked) next.add(id); else next.delete(id) }
  return next
}

export function matchingTripSheetSelection(selected: ReadonlySet<string>, ids: string[]) {
  const count = ids.filter(id => selected.has(id)).length
  return { checked: ids.length > 0 && count === ids.length, indeterminate: count > 0 && count < ids.length }
}
