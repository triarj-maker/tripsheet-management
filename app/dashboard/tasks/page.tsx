import { redirect } from 'next/navigation'

import { requireAdminOrResource } from '@/app/dashboard/lib'
import { isAdminRole } from '@/lib/roles'

export default async function RetiredTasksPage() {
  const { profile } = await requireAdminOrResource()
  redirect(isAdminRole(profile) ? '/dashboard/trips' : '/my-trips')
}
