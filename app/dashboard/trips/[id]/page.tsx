import { eligibleProfiles } from '@/lib/roles'
import type { PermissionProfile } from '@/lib/roles'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import AdminNav from '@/app/dashboard/AdminNav'
import { getConflictingTripSheetIds } from '@/app/dashboard/calendar/conflicts'
import { getPermissionLabel, isAdminRole } from '@/lib/roles'
import { getTripColorStyle } from '@/lib/trip-colors'
import { getCurrentDateStringInAppTimeZone } from '@/lib/time'
import {
  formatTripCustomerSummary,
  formatTripTypeLabel,
  getDestinationName,
  type DestinationRelation,
  type LookupNameRelation,
} from '@/lib/trip-sheets'
import {
  formatVisibleTripStateLabel,
  getVisibleTripState,
  isTripNotificationAllowed,
  type VisibleTripState,
} from '@/lib/trip-workflow'

import SendTripNotificationButton from '../SendTripNotificationButton'
import { requireAdmin } from '../../lib'
import BulkTripSheetAssignmentForm from './BulkTripSheetAssignmentForm'
import DownloadTripPdfButton from './DownloadTripPdfButton'
import TripHeader from './TripHeader'
import TripDetailTabs from './TripDetailTabs'

type TripDetailPageProps = {
  params: Promise<{
    id: string
  }>
  searchParams: Promise<{
    error?: string
    success?: string
    toast?: string
    task?: string
    tab?: string
    newTask?: string
  }>
}

type TripRow = {
  id: string
  title: string | null
  trip_color: string | null
  trip_type: string | null
  start_date: string | null
  end_date: string | null
  workflow_state: string | null
  is_archived: boolean | null
  destination_id: string | null
  destination_ref: DestinationRelation
  company_id: string | null
  school_id: string | null
  company_ref: LookupNameRelation
  school_ref: LookupNameRelation
  guest_name: string | null
  company: string | null
  phone_number: string | null
  adult_count: number | null
  kid_count: number | null
}

type TripSheetRow = {
  id: string
  trip_id: string | null
  title: string | null
  start_date: string | null
  start_time: string | null
  end_date: string | null
  end_time: string | null
  updated_at: string | null
}

type ConflictTripSheetRow = {
  id: string
  start_date: string | null
  start_time: string | null
  end_date: string | null
  end_time: string | null
}

type AssignmentRow = {
  id: string
  trip_sheet_id: string
  resource_user_id: string
}

type ResourceProfile = PermissionProfile & {
  id: string
  full_name: string | null
  email: string | null
  role: string | null
}

type TripNotificationSummaryRow = {
  sent_at: string | null
  status: 'success' | 'partial_failure' | 'failed' | null
  recipient_count: number | null
  success_count: number | null
}

function getVisibleStateBadgeClasses(state: VisibleTripState) {
  if (state === 'archived') {
    return 'ui-badge bg-red-100 text-red-700'
  }

  if (state === 'completed') {
    return 'ui-badge bg-amber-100 text-amber-700'
  }

  if (state === 'tentative') {
    return 'ui-badge bg-slate-100 text-slate-700'
  }

  return 'ui-badge bg-green-100 text-green-700'
}

function buildTripsRedirect(error: string) {
  const params = new URLSearchParams({ error })
  return `/dashboard/trips?${params.toString()}`
}

function buildCalendarWeekHref(dateValue: string | null) {
  const params = new URLSearchParams({ view: 'week' })

  if (dateValue) {
    params.set('date', dateValue)
  }

  return `/dashboard/calendar?${params.toString()}`
}

function formatValue(value: string | null) {
  return value ?? '-'
}

function formatDate(value: string | null) {
  if (!value) {
    return '-'
  }

  const [year, month, day] = value.split('-').map(Number)

  if (!year || !month || !day) {
    return value
  }

  return `${day} ${new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)))}`
}

function formatAssignedName(resource: ResourceProfile | null) {
  if (!resource) {
    return 'Unnamed resource'
  }

  return resource.full_name?.trim() || resource.email?.trim() || 'Unnamed resource'
}

function formatUpdatedAt(value: string | null) {
  if (!value) {
    return '-'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

function sortTripSheetsChronologically(tripSheets: TripSheetRow[]) {
  return [...tripSheets].sort((left, right) => {
    const dateComparison = (left.start_date ?? '').localeCompare(right.start_date ?? '')

    if (dateComparison !== 0) {
      return dateComparison
    }

    return (left.start_time ?? '00:00').localeCompare(right.start_time ?? '00:00')
  })
}

export default async function TripDetailPage({
  params,
  searchParams,
}: TripDetailPageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const { supabase, profile } = await requireAdmin()

  // Retired workspace URLs return to the same Trip's itinerary.
  if (query.tab !== undefined || query.task !== undefined || query.newTask !== undefined) {
    const feedback = new URLSearchParams()
    for (const key of ['error', 'success', 'toast'] as const) {
      if (query[key]) feedback.set(key, query[key])
    }
    redirect(`/dashboard/trips/${encodeURIComponent(id)}${feedback.size ? `?${feedback}` : ''}`)
  }

  const { data, error } = await supabase
    .from('trips')
    .select(
      'id, title, trip_color, trip_type, start_date, end_date, workflow_state, is_archived, destination_id, destination_ref:destinations(name), company_id, school_id, company_ref:companies(name), school_ref:schools(name), guest_name, company, phone_number, adult_count, kid_count'
    )
    .eq('id', id)
    .maybeSingle()

  const trip = (data as TripRow | null) ?? null

  if (!trip) {
    redirect(buildTripsRedirect(error?.message ?? 'Trip not found.'))
  }

  const { data: tripSheetData, error: tripSheetsError } = await supabase
    .from('trip_sheets')
    .select('id, trip_id, title, start_date, start_time, end_date, end_time, updated_at')
    .eq('trip_id', id)
    .order('start_date', { ascending: true })
    .order('start_time', { ascending: true, nullsFirst: true })

  const tripSheets = sortTripSheetsChronologically(
    (tripSheetData as TripSheetRow[] | null) ?? []
  )
  const tripSheetIds = tripSheets.map((tripSheet) => tripSheet.id)

  const { data: assignmentData, error: assignmentsError } =
    tripSheetIds.length > 0
      ? await supabase
          .from('trip_sheet_assignments')
          .select('id, trip_sheet_id, resource_user_id')
          .order('created_at', { ascending: true })
          .in('trip_sheet_id', tripSheetIds)
      : { data: [], error: null }

  const assignments = (assignmentData as AssignmentRow[] | null) ?? []
  const resourceUserIds = Array.from(
    new Set(assignments.map((assignment) => assignment.resource_user_id))
  )
  const { data: activeResourceData, error: activeResourcesError } = await supabase
    .from('profiles')
    .select('id, full_name, email, role, is_admin, is_active, profile_operational_roles(role_code)')
    .eq('is_active', true)
    .order('full_name', { ascending: true })

  const activeResources = eligibleProfiles((activeResourceData as ResourceProfile[] | null) ?? [])
  const { data: resourceData, error: resourcesError } =
    resourceUserIds.length > 0
      ? await supabase
          .from('profiles')
          .select('id, full_name, email, role, is_admin, is_active, profile_operational_roles(role_code)')
          .in('id', resourceUserIds)
      : { data: [], error: null }

  const resources = (resourceData as ResourceProfile[] | null) ?? []
  const { data: conflictTripSheetData, error: conflictTripSheetsError } =
    resourceUserIds.length > 0 && trip.start_date && trip.end_date
      ? await supabase
          .from('trip_sheets')
          .select(
            'id, start_date, start_time, end_date, end_time, trip:trips!inner(is_archived)'
          )
          .eq('is_archived', false)
          .eq('trip.is_archived', false)
          .not('start_date', 'is', null)
          .not('end_date', 'is', null)
          .lte('start_date', trip.end_date)
          .gte('end_date', trip.start_date)
      : { data: [], error: null }

  const conflictTripSheets =
    (conflictTripSheetData as ConflictTripSheetRow[] | null) ?? []
  const conflictTripSheetIds = conflictTripSheets.map((tripSheet) => tripSheet.id)
  const { data: conflictAssignmentData, error: conflictAssignmentsError } =
    conflictTripSheetIds.length > 0 && resourceUserIds.length > 0
      ? await supabase
          .from('trip_sheet_assignments')
          .select('trip_sheet_id, resource_user_id')
          .in('trip_sheet_id', conflictTripSheetIds)
          .in('resource_user_id', resourceUserIds)
      : { data: [], error: null }

  const conflictingTripSheetIds = getConflictingTripSheetIds(
    conflictTripSheets,
    (conflictAssignmentData as Pick<
      AssignmentRow,
      'trip_sheet_id' | 'resource_user_id'
    >[] | null) ?? []
  )
  const hasTripConflict = tripSheetIds.some((tripSheetId) =>
    conflictingTripSheetIds.has(tripSheetId)
  )
  const { data: notificationData, error: latestNotificationError } = await supabase
    .from('trip_notifications')
    .select('sent_at, status, recipient_count, success_count')
    .eq('trip_id', id)
    .order('sent_at', { ascending: false })
    .limit(100)

  const notificationHistory = (notificationData as TripNotificationSummaryRow[] | null) ?? []
  const resourcesById = new Map<string, ResourceProfile>()
  const assignedTripSheetCountByResourceUserId = new Map<string, number>()

  for (const resource of activeResources) {
    resourcesById.set(resource.id, resource)
  }

  for (const resource of resources) {
    resourcesById.set(resource.id, resource)
  }

  const assignedResourcesByTripSheetId = new Map<
    string,
    Array<{
      assignmentId: string
      resourceUserId: string
      label: string
    }>
  >()

  for (const assignment of assignments) {
    const currentAssignments =
      assignedResourcesByTripSheetId.get(assignment.trip_sheet_id) ?? []
    const resolvedResource = resourcesById.get(assignment.resource_user_id) ?? null
    const currentAssignedCount =
      assignedTripSheetCountByResourceUserId.get(assignment.resource_user_id) ?? 0

    currentAssignments.push({
      assignmentId: assignment.id,
      resourceUserId: assignment.resource_user_id,
      label: formatAssignedName(resolvedResource),
    })

    assignedResourcesByTripSheetId.set(assignment.trip_sheet_id, currentAssignments)
    assignedTripSheetCountByResourceUserId.set(
      assignment.resource_user_id,
      currentAssignedCount + 1
    )
  }

  const errorMessage =
    tripSheetsError?.message ||
    assignmentsError?.message ||
    activeResourcesError?.message ||
    resourcesError?.message ||
    conflictTripSheetsError?.message ||
    conflictAssignmentsError?.message ||
    latestNotificationError?.message ||
    null
  const destinationName = getDestinationName(trip.destination_ref, 'Unknown destination')
  const tripColorStyle = getTripColorStyle(trip.trip_color)
  const returnPath = `/dashboard/trips/${trip.id}`
  const calendarWeekHref = buildCalendarWeekHref(trip.start_date)
  const visibleTripState = getVisibleTripState({
    workflowState: trip.workflow_state,
    isArchived: trip.is_archived === true,
    endDate: trip.end_date,
    today: getCurrentDateStringInAppTimeZone(),
  })
  const notifyDisabledReason = isTripNotificationAllowed(visibleTripState)
    ? undefined
    : visibleTripState === 'tentative'
      ? 'Notifications are only available after a trip is marked Active.'
      : visibleTripState === 'archived'
        ? 'Notifications are not available for archived trips.'
        : 'Notifications are only available for Active trips.'

  return (
    <div className="admin-trip-detail">
      <AdminNav current="trips" />

      <Link href="/dashboard/trips" className="admin-trip-breadcrumb">Trips <span aria-hidden="true">/</span> {trip.title ?? 'Trip'}</Link>

      {query.error ? <p className="app-banner-error">{query.error}</p> : null}
      {query.success ? <p className="app-banner-success">{query.success}</p> : null}

      <TripHeader
        title={trip.title ?? 'Untitled trip'}
        state={formatVisibleTripStateLabel(visibleTripState)}
        badgeClass={getVisibleStateBadgeClasses(visibleTripState)}
        colorStyle={{ backgroundColor: tripColorStyle.background, borderColor: tripColorStyle.border }}
        customer={formatTripCustomerSummary(trip)} destination={destinationName ?? 'Unknown destination'}
        dates={`${formatDate(trip.start_date)} – ${formatDate(trip.end_date)}`}
        adults={trip.adult_count ?? 0} childrenCount={trip.kid_count ?? 0}
        actions={<>
          <Link href={`/dashboard/trips/${trip.id}/edit`} className="ui-button ui-button-secondary">Edit Trip</Link>

          <Link
            href={calendarWeekHref}
            className="ui-button ui-button-secondary"
            title={
              hasTripConflict
                ? 'Open the calendar week for this trip. Scheduling conflict detected.'
                : 'Open the calendar week for this trip.'
            }
          >
            <span>Open in Calendar</span>
            {hasTripConflict ? (
              <span className="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-red-500"
                />
                <span className="sr-only">Scheduling conflict detected</span>
              </span>
            ) : null}
          </Link>

          <DownloadTripPdfButton tripId={trip.id} />

          {isAdminRole(profile) ? (
            <SendTripNotificationButton
              tripId={trip.id}
              tripTitle={trip.title ?? 'Untitled trip'}
              recipientCount={resourceUserIds.length}
              disabledReason={notifyDisabledReason}
            />
          ) : null}
        </>}
      />
      {errorMessage ? <p className="app-banner-error">{errorMessage}</p> : null}
      <TripDetailTabs
        sheets={<section aria-label="Trip Sheets" className="app-section-card space-y-4"><BulkTripSheetAssignmentForm
          key={trip.id}
          tripId={trip.id}
          returnPath={returnPath}
          availableResources={activeResources.map((resource) => ({
            id: resource.id,
            label: `${resource.full_name?.trim() || resource.email?.trim() || resource.id} (${getPermissionLabel(resource)})`,
          }))}
          tripSheets={tripSheets.map(sheet => ({
            ...sheet,
            assignedUsers: (assignedResourcesByTripSheetId.get(sheet.id) ?? []).map(({ resourceUserId, label }) => ({ resourceUserId, label })),
          }))}
        /></section>}
        details={<section className="app-section-card"><h2 className="admin-trip-section-heading">Trip details</h2><dl className="admin-trip-facts">
          <div><dt>Customer</dt><dd>{formatTripCustomerSummary(trip)}</dd></div>
          <div><dt>Trip Type</dt><dd>{formatTripTypeLabel(trip.trip_type)}</dd></div>
          <div><dt>Destination</dt><dd>{destinationName}</dd></div>
          <div><dt>Phone</dt><dd>{formatValue(trip.phone_number)}</dd></div>
          <div><dt>Adults</dt><dd>{trip.adult_count ?? 0}</dd></div>
          <div><dt>Children</dt><dd>{trip.kid_count ?? 0}</dd></div>
          <div><dt>Dates</dt><dd>{formatDate(trip.start_date)} – {formatDate(trip.end_date)}</dd></div>
        </dl></section>}
        notifications={<section className="app-section-card"><div className="admin-trip-section-title"><h2 className="admin-trip-section-heading">Notification history</h2><span>{notificationHistory.length} sent</span></div>
          {notificationHistory.length ? <ul className="admin-notification-history">{notificationHistory.map((notification, index) => <li key={`${notification.sent_at ?? 'unsent'}-${index}`}>
            <div><strong>{formatUpdatedAt(notification.sent_at)}</strong><span>{notification.status ?? 'Status unavailable'}</span></div>
            <p>{notification.success_count ?? 0} of {notification.recipient_count ?? 0} recipients notified</p>
          </li>)}</ul> : <p className="admin-trip-empty">No notifications have been sent for this trip.</p>}
        </section>}
      />
    </div>
  )
}
