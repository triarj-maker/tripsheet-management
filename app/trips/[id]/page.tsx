import Link from 'next/link'
import { redirect } from 'next/navigation'

import AdminNav from '@/app/dashboard/AdminNav'
import { getCurrentUserProfile, getSignedInHomePath } from '@/app/dashboard/lib'
import { getInterfaceViewPreference } from '@/app/lib/interface-view-cookie'
import PersonalTripItinerary from './PersonalTripItinerary'
import { canAccessAssignedWork, isOperationalRole } from '@/lib/roles'
import { getCurrentComparableTimestampInAppTimeZone } from '@/lib/time'
import {
  formatTripCustomerSummary,
  formatTripTypeLabel,
  getDestinationName,
  type DestinationRelation,
  type LookupNameRelation,
} from '@/lib/trip-sheets'

type TripViewPageProps = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ from?: string }>
}
type TripRow = {
  id: string
  title: string | null
  trip_type: string | null
  start_date: string | null
  end_date: string | null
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
}
type AssignmentRow = { trip_sheet_id: string }

function sortTripSheetsChronologically(tripSheets: TripSheetRow[]) {
  return tripSheets
    .map((tripSheet, originalIndex) => ({ tripSheet, originalIndex }))
    .sort((leftEntry, rightEntry) => {
      const left = leftEntry.tripSheet
      const right = rightEntry.tripSheet
      const dateComparison = (left.start_date ?? '9999-12-31').localeCompare(right.start_date ?? '9999-12-31')
      if (dateComparison !== 0) return dateComparison
      const timeComparison = (left.start_time ?? '99:99').localeCompare(right.start_time ?? '99:99')
      return timeComparison || leftEntry.originalIndex - rightEntry.originalIndex
    })
    .map(({ tripSheet }) => tripSheet)
}

export default async function AssignedTripViewPage({ params, searchParams }: TripViewPageProps) {
  const [{ id }, query, { supabase, user, profile }] = await Promise.all([
    params,
    searchParams,
    getCurrentUserProfile(),
  ])
  const preference = await getInterfaceViewPreference(user.id)
  const homePath = getSignedInHomePath(profile, preference)

  if (!canAccessAssignedWork(profile)) {
    redirect('/login?error=You%20do%20not%20have%20access%20to%20that%20page.')
  }

  const { data: tripData } = await supabase
    .from('trips')
    .select('id, title, trip_type, start_date, end_date, destination_ref:destinations(name), company_id, school_id, company_ref:companies(name), school_ref:schools(name), guest_name, company, phone_number, adult_count, kid_count')
    .eq('id', id)
    .maybeSingle()
  const trip = (tripData as TripRow | null) ?? null
  if (!trip) redirect(homePath)

  const { data: tripSheetData, error: tripSheetsError } = await supabase
    .from('trip_sheets')
    .select('id, trip_id, title, start_date, start_time, end_date, end_time')
    .eq('trip_id', id)
    .order('start_date', { ascending: true })
    .order('start_time', { ascending: true, nullsFirst: true })
  if (tripSheetsError) redirect(homePath)

  const sheets = sortTripSheetsChronologically((tripSheetData as TripSheetRow[] | null) ?? [])
  const sheetIds = sheets.map(sheet => sheet.id)
  const { data: assignmentData, error: assignmentError } = sheetIds.length > 0
    ? await supabase.from('trip_sheet_assignments').select('trip_sheet_id')
        .eq('resource_user_id', user.id).in('trip_sheet_id', sheetIds)
        .order('created_at', { ascending: false })
    : { data: [], error: null }
  if (assignmentError) redirect(homePath)
  const assignedIds = [...new Set(((assignmentData as AssignmentRow[] | null) ?? []).map(row => row.trip_sheet_id))]
  if (assignedIds.length === 0) redirect(homePath)

  const from = query.from === 'my-trip-sheets' || query.from === 'my-trips'
    ? query.from
    : isOperationalRole(profile) ? 'my-trip-sheets' : 'my-trips'
  const destination = getDestinationName(trip.destination_ref, 'Unknown destination')
  const returnHref = from === 'my-trip-sheets' ? '/my-trip-sheets' : '/my-trips'

  return (
    <main className="app-page">
      <div className="app-shell app-card">
        <AdminNav current={from} profile={profile} view="resource" />
        <div className="personal-itinerary-page">
          <Link href={returnHref} className="personal-back-link">← Back to {from === 'my-trip-sheets' ? 'My Sheets' : 'My Trips'}</Link>
          <PersonalTripItinerary
            tripId={trip.id}
            title={trip.title ?? 'Untitled trip'}
            startDate={trip.start_date}
            endDate={trip.end_date}
            from={from}
            sheets={sheets}
            assignedIds={assignedIds}
            now={getCurrentComparableTimestampInAppTimeZone()}
            adults={trip.adult_count ?? 0}
            childrenCount={trip.kid_count ?? 0}
            details={{
              customer: formatTripCustomerSummary(trip),
              type: formatTripTypeLabel(trip.trip_type),
              destination: destination ?? 'Unknown destination',
              phone: trip.phone_number ?? '-',
            }}
          />
        </div>
      </div>
    </main>
  )
}
