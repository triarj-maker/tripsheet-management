'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { parseDateTimeInAppTimeZoneToComparableTimestamp, formatTimeValue } from '@/lib/time'

type Sheet = {
  id: string
  title: string | null
  start_date: string | null
  start_time: string | null
  end_date: string | null
  end_time: string | null
}

function dateLabel(value: string | null) {
  if (!value) return 'Date not set'
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return value
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)))
}

function dateRangeLabel(start: string | null, end: string | null) {
  if (!start && !end) return 'Dates to be confirmed'
  if (!start) return dateLabel(end)
  if (!end || start === end) return dateLabel(start)
  return `${dateLabel(start)} – ${dateLabel(end)}`
}

function scheduleLabel(sheet: Sheet) {
  const start = sheet.start_time ? formatTimeValue(sheet.start_time) : null
  const end = sheet.end_time ? formatTimeValue(sheet.end_time) : null
  const startDate = sheet.start_date
  const endDate = sheet.end_date
  if (!startDate && !endDate) return 'Date and time to be confirmed'
  if (startDate && endDate && startDate !== endDate) {
    const first = `${dateLabel(startDate)}${start ? `, ${start}` : ''}`
    const last = `${dateLabel(endDate)}${end ? `, ${end}` : ''}`
    return `${first} – ${last}`
  }
  if (!start && !end) return 'Time to be confirmed'
  if (!start) return `Until ${end}`
  if (!end || start === end) return start
  return `${start} – ${end}`
}

function getNextAssignment(sheets: Sheet[], assignedIds: Set<string>, now: number) {
  return sheets.find(sheet => {
    if (!assignedIds.has(sheet.id) || !sheet.start_date) return false
    const start = parseDateTimeInAppTimeZoneToComparableTimestamp(sheet.start_date, sheet.start_time)
    const endDate = sheet.end_date ?? sheet.start_date
    const end = parseDateTimeInAppTimeZoneToComparableTimestamp(endDate, sheet.end_time, true)
    return start !== null && start <= now && (end === null || end >= now) || start !== null && start > now
  }) ?? null
}

export default function PersonalTripItinerary({
  tripId, title, startDate, endDate, from, sheets, assignedIds, now, adults, childrenCount, details,
}: {
  tripId: string
  title: string
  startDate: string | null
  endDate: string | null
  from: 'my-trips' | 'my-trip-sheets'
  sheets: Sheet[]
  assignedIds: string[]
  now: number
  adults: number
  childrenCount: number
  details: { customer: string; type: string; destination: string; phone: string }
}) {
  const assignedSet = useMemo(() => new Set(assignedIds), [assignedIds])
  const [scope, setScope] = useState<'all' | 'assigned'>('all')
  const next = useMemo(() => getNextAssignment(sheets, assignedSet, now), [sheets, assignedSet, now])
  const groups = useMemo(() => {
    const map = new Map<string, Sheet[]>()
    for (const sheet of sheets) {
      const key = sheet.start_date ?? 'undated'
      map.set(key, [...(map.get(key) ?? []), sheet])
    }
    return [...map.entries()]
  }, [sheets])
  const visibleGroups = groups.map(([date, rows]) => [date, scope === 'assigned' ? rows.filter(row => assignedSet.has(row.id)) : rows] as const).filter(([, rows]) => rows.length > 0)

  return (
    <div className="personal-itinerary">
      <header className="personal-trip-summary">
        <p className="personal-eyebrow">Trip itinerary</p>
        <h1 className="app-page-title">{title || 'Your trip'}</h1>
        <p className="personal-summary-dates">{dateRangeLabel(startDate, endDate)}</p>
        <p className="personal-summary-destination">{details.destination} <span aria-hidden="true">·</span> {details.type}</p>
        <p className="personal-summary-counts">{adults} adults <span aria-hidden="true">·</span> {childrenCount} children <span aria-hidden="true">·</span> {sheets.length} Trip Sheets</p>
        <details className="personal-trip-details">
          <summary>Trip details and contact</summary>
          <dl>
            <div><dt>Customer</dt><dd>{details.customer || '—'}</dd></div>
            <div><dt>Destination</dt><dd>{details.destination}</dd></div>
            <div><dt>Trip type</dt><dd>{details.type}</dd></div>
            <div><dt>Contact</dt><dd>{details.phone !== '-' ? <a href={`tel:${details.phone.replace(/[^+\d]/g, '')}`}>{details.phone}</a> : '—'}</dd></div>
          </dl>
        </details>
      </header>

      {next ? (
        <section className="personal-next-assignment" aria-labelledby="next-assignment-heading">
          <p className="personal-eyebrow">Coming up for you</p>
          <h2 id="next-assignment-heading">{next.title || 'Untitled Trip Sheet'}</h2>
          <p>{dateLabel(next.start_date)} · {scheduleLabel(next)}</p>
          <Link href={`/trip-sheets/${next.id}?from=${from}`} className="ui-button ui-button-primary">Open Trip Sheet</Link>
        </section>
      ) : (
        <p className="personal-no-next">There are no upcoming assigned Trip Sheets for this trip.</p>
      )}

      <section aria-labelledby="itinerary-heading" className="personal-itinerary-section">
        <div className="personal-itinerary-heading">
          <div><p className="personal-eyebrow">Your schedule</p><h2 id="itinerary-heading">Itinerary</h2></div>
          <span>{scope === 'assigned' ? assignedIds.length : sheets.length} shown</span>
        </div>
        <div className="personal-scope-switch" role="group" aria-label="Itinerary scope">
          <button type="button" aria-pressed={scope === 'all'} onClick={() => setScope('all')}>Full Itinerary</button>
          <button type="button" aria-pressed={scope === 'assigned'} onClick={() => setScope('assigned')}>Assigned to Me</button>
        </div>
        {groups.length > 1 ? <nav className="personal-day-shortcuts" aria-label="Trip dates">
          {groups.map(([date]) => date === 'undated' ? null : <a key={date} href={`#day-${date}`} className="ui-button ui-button-secondary ui-button-compact">{new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))}</a>)}
        </nav> : null}
        <div className="personal-day-groups">
          {visibleGroups.length ? visibleGroups.map(([date, rows]) => (
            <section key={date} id={date === 'undated' ? 'day-undated' : `day-${date}`} className="personal-day-group" aria-labelledby={`heading-${date}`}>
              <h3 id={`heading-${date}`}>{date === 'undated' ? 'Date not set' : dateLabel(date)} <span>{rows.length}</span></h3>
              <ul>
                {rows.map(sheet => {
                  const isAssigned = assignedSet.has(sheet.id)
                  return <li key={sheet.id} className={isAssigned ? 'is-assigned' : ''}>
                    <p className="personal-sheet-time">{scheduleLabel(sheet)}</p>
                    <h4>{sheet.title || 'Untitled Trip Sheet'}</h4>
                    {isAssigned ? <><p className="personal-assigned-label"><span aria-hidden="true">✓</span> Assigned to You</p><Link href={`/trip-sheets/${sheet.id}?from=${from}`} className="personal-open-link">Open Trip Sheet <span aria-hidden="true">→</span></Link></> : <p className="personal-unassigned-label">Not assigned to you</p>}
                  </li>
                })}
              </ul>
            </section>
          )) : <p className="personal-empty-itinerary">No assigned Trip Sheets are shown for this scope.</p>}
        </div>
      </section>
      <span className="sr-only">Trip reference {tripId}</span>
    </div>
  )
}
