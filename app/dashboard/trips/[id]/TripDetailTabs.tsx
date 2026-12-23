'use client'

import type { KeyboardEvent, ReactNode } from 'react'
import { useState } from 'react'

const tabs = [
  { id: 'sheets', label: 'Trip Sheets' },
  { id: 'details', label: 'Trip Details' },
  { id: 'notifications', label: 'Notification History' },
] as const
type TabId = (typeof tabs)[number]['id']

export default function TripDetailTabs({ sheets, details, notifications }: {
  sheets: ReactNode
  details: ReactNode
  notifications: ReactNode
}) {
  const [active, setActive] = useState<TabId>('sheets')
  const content: Record<TabId, ReactNode> = { sheets, details, notifications }
  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const current = tabs.findIndex(tab => tab.id === active)
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (current + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length
    setActive(tabs[next].id)
    document.getElementById(`trip-tab-${tabs[next].id}`)?.focus()
  }

  return <div className="trip-record-tabs">
    <div className="trip-record-tablist" role="tablist" aria-label="Trip information">
      {tabs.map(tab => <button key={tab.id} id={`trip-tab-${tab.id}`} type="button" role="tab" aria-selected={active === tab.id} aria-controls={`trip-panel-${tab.id}`} tabIndex={active === tab.id ? 0 : -1} onClick={() => setActive(tab.id)} onKeyDown={handleKeyDown}>{tab.label}</button>)}
    </div>
    {tabs.map(tab => <section key={tab.id} id={`trip-panel-${tab.id}`} role="tabpanel" aria-labelledby={`trip-tab-${tab.id}`} hidden={active !== tab.id} tabIndex={0} className="trip-record-panel">{content[tab.id]}</section>)}
  </div>
}
