import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import ts from 'typescript'
import React from 'react'
import * as jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'

async function load(path, dependencies = {}) {
  const exports = {}
  const code = ts.transpileModule(await readFile(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  vm.runInNewContext(code, { exports, require(name) {
    if (!(name in dependencies)) throw Error(`Unexpected import: ${name}`)
    return dependencies[name]
  } })
  return exports
}

const time = await load('../lib/time.ts')
const Link = ({ children, ...props }) => React.createElement('a', props, children)
const Itinerary = (await load('../app/trips/[id]/PersonalTripItinerary.tsx', {
  react: React,
  'react/jsx-runtime': jsx,
  'next/link': { default: Link },
  '@/lib/time': time,
})).default
const base = {
  tripId: 'trip', title: 'Actual Trip Title', startDate: '2027-01-05', endDate: '2027-01-07',
  from: 'my-trips', adults: 20, childrenCount: 3,
  details: { customer: 'Example School', type: 'Educational', destination: 'Hampi', phone: '123-456' },
}
const overnight = {
  id: 'owned-overnight', title: 'Overnight session', start_date: '2027-01-05', start_time: '23:00',
  end_date: '2027-01-06', end_time: '01:00',
}
const undated = { id: 'unassigned-undated', title: 'Unassigned session', start_date: null, start_time: null, end_date: null, end_time: null }
const nextDay = { id: 'owned-next-day', title: 'Next session', start_date: '2027-01-06', start_time: null, end_date: null, end_time: null }
const element = sheets => React.createElement(Itinerary, {
  ...base, sheets, assignedIds: ['owned-overnight', 'owned-next-day'],
  now: time.parseDateTimeInAppTimeZoneToComparableTimestamp('2027-01-05', '20:00'),
})
const html = renderToStaticMarkup(element([overnight, nextDay, undated]))
assert(html.includes('Actual Trip Title') && html.includes('Example School'))
assert(html.includes('Overnight session') && html.includes('11:00 PM') && html.includes('1:00 AM'))
assert(html.includes('Coming up for you') && html.includes('/trip-sheets/owned-overnight?from=my-trips'))
assert(html.includes('Assigned to You') && html.includes('Full Itinerary') && html.includes('Assigned to Me'))
assert(html.includes('Unassigned session') && html.includes('Not assigned to you'))
assert(!html.includes('/trip-sheets/unassigned-undated'))
assert(html.includes('Date and time to be confirmed'))

const past = [{ ...overnight, id: 'past-owned', title: 'Past session', start_date: '2026-12-01', end_date: '2026-12-01' }]
const pastHtml = renderToStaticMarkup(React.createElement(Itinerary, {
  ...base, sheets: past, assignedIds: ['past-owned'],
  now: time.parseDateTimeInAppTimeZoneToComparableTimestamp('2027-01-05', '20:00'),
}))
assert(pastHtml.includes('There are no upcoming assigned Trip Sheets'))
assert(!pastHtml.includes('Coming up for you'))
console.log('PASS: assigned-only detail links, next assignment selection, overnight and missing-time rendering, and no-next past itinerary.')
