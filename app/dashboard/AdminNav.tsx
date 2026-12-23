'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

import InterfaceViewSwitcher from '@/app/components/InterfaceViewSwitcher'
import { useInterfaceViewPreference } from '@/app/components/InterfaceViewPreferenceProvider'
import type { InterfaceView } from '@/lib/interface-view'
import { isAdminRole, isOperationalRole, type PermissionProfile } from '@/lib/roles'

type Section =
  | 'profile' | 'overview' | 'trips' | 'calendar' | 'companies' | 'schools'
  | 'my-trips' | 'templates' | 'resources' | 'my-trip-sheets'

type NavItem = { href: string; key: Section; label: string; mobileLabel?: string }

const primaryItems: NavItem[] = [
  { href: '/dashboard/overview', key: 'overview', label: 'Overview' },
  { href: '/dashboard/trips', key: 'trips', label: 'Trips' },
  { href: '/dashboard/calendar', key: 'calendar', label: 'Calendar' },
]
const directoryItems: NavItem[] = [
  { href: '/dashboard/companies', key: 'companies', label: 'Companies' },
  { href: '/dashboard/schools', key: 'schools', label: 'Schools' },
  { href: '/dashboard/resources', key: 'resources', label: 'Team' },
]
const templateItems: NavItem[] = [
  { href: '/dashboard/templates', key: 'templates', label: 'Templates' },
]
const personalItems: NavItem[] = [
  { href: '/my-trips', key: 'my-trips', label: 'My Trips' },
  { href: '/my-trip-sheets', key: 'my-trip-sheets', label: 'My Trip Sheets', mobileLabel: 'My Sheets' },
]
const accountItem: NavItem = { href: '/dashboard', key: 'profile', label: 'Account' }

function isCurrentPath(pathname: string, href: string) {
  if (href === '/dashboard') return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

function navLinkClass(active: boolean, mobile = false) {
  return `workspace-nav-link${active ? ' is-active' : ''}${mobile ? ' is-mobile' : ''}`
}

function NavLink({ item, pathname, mobile = false, onNavigate }: {
  item: NavItem; pathname: string; mobile?: boolean; onNavigate?: () => void
}) {
  const active = isCurrentPath(pathname, item.href)
  return (
    <Link href={item.href} onClick={onNavigate} aria-current={active ? 'page' : undefined} className={navLinkClass(active, mobile)}>
      {item.mobileLabel && mobile ? item.mobileLabel : item.label}
    </Link>
  )
}

export default function AdminNav({
  current,
  profile,
  view,
}: {
  current?: Section
  profile?: PermissionProfile | null
  view?: InterfaceView
}) {
  const pathname = usePathname() || '/dashboard'
  const [drawerOpen, setDrawerOpen] = useState(false)
  const layoutView = useInterfaceViewPreference()
  const routeIsPersonal = pathname.startsWith('/my-trips') || pathname.startsWith('/my-trip-sheets') || pathname.startsWith('/trips/')
  const isResourceView = routeIsPersonal || current === 'my-trips' || current === 'my-trip-sheets' || (pathname === '/dashboard' && view === 'resource')
  const inferredView: InterfaceView = view ?? (isResourceView || isOperationalRole(profile) ? 'resource' : layoutView)
  const canSwitchViews = isAdminRole(profile) || (profile === undefined && !routeIsPersonal && pathname.startsWith('/dashboard'))
  const closeDrawer = () => setDrawerOpen(false)

  return (
    <div className={`workspace-nav${isResourceView ? ' workspace-nav-personal' : ' workspace-nav-admin'}`}>
      <div className="workspace-desktop-topbar">
        <div><strong>Operations</strong><span>Current workspace</span></div>
        <NavLink item={accountItem} pathname={pathname} />
      </div>
      <aside className="workspace-sidebar" aria-label="Operations navigation">
        <Link href={isResourceView ? '/my-trips' : '/dashboard/overview'} className="workspace-identity">
          <span><strong>Operations</strong><small>ECHO Journeys</small></span>
        </Link>
        {canSwitchViews ? <div className="workspace-switcher"><InterfaceViewSwitcher currentView={inferredView} /></div> : null}
        <nav aria-label={isResourceView ? 'My Work' : 'Operations'} className="workspace-sidebar-links">
          {isResourceView ? personalItems.map(item => <NavLink key={item.key} item={item} pathname={pathname} />) : <>
            <p className="workspace-nav-caption">Workspace</p>
            {primaryItems.map(item => <NavLink key={item.key} item={item} pathname={pathname} />)}
            <p className="workspace-nav-caption">People and partners</p>
            {directoryItems.map(item => <NavLink key={item.key} item={item} pathname={pathname} />)}
            <p className="workspace-nav-caption">Planning</p>
            {templateItems.map(item => <NavLink key={item.key} item={item} pathname={pathname} />)}
          </>}
        </nav>
        <div className="workspace-sidebar-account"><NavLink item={accountItem} pathname={pathname} /></div>
      </aside>

      <header className="workspace-mobile-header">
        <Link href={isResourceView ? '/my-trips' : '/dashboard/overview'} className="workspace-mobile-identity">
          <span><strong>Operations</strong><small>{isResourceView ? 'My Work' : 'ECHO Journeys'}</small></span>
        </Link>
        {!isResourceView ? (
          <details className="workspace-drawer" open={drawerOpen} onKeyDown={event => {
            if (event.key === 'Escape') { setDrawerOpen(false); event.currentTarget.open = false; event.currentTarget.querySelector('summary')?.focus() }
          }} onToggle={event => setDrawerOpen(event.currentTarget.open)}>
            <summary aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'} className="workspace-drawer-trigger">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                {drawerOpen ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
              </svg>
            </summary>
            <div className="workspace-drawer-panel">
              {canSwitchViews ? <InterfaceViewSwitcher currentView={inferredView} className="w-full" /> : null}
              <nav aria-label="Operations navigation" className="grid gap-1">
                {[...primaryItems, ...directoryItems, ...templateItems, accountItem].map(item => <NavLink key={item.key} item={item} pathname={pathname} mobile onNavigate={closeDrawer} />)}
              </nav>
            </div>
          </details>
        ) : null}
      </header>

      {isResourceView ? <nav className="workspace-tablet-personal-links" aria-label="My Work navigation">
        {personalItems.map(item => <NavLink key={item.key} item={item} pathname={pathname} mobile />)}
        <NavLink item={accountItem} pathname={pathname} mobile />
      </nav> : null}

      {isResourceView ? (
        <nav className="workspace-bottom-nav" aria-label="My Work navigation">
          {personalItems.map(item => <NavLink key={item.key} item={item} pathname={pathname} mobile />)}
          <NavLink item={accountItem} pathname={pathname} mobile />
        </nav>
      ) : null}
    </div>
  )
}
