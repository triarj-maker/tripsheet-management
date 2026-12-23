import { InterfaceViewPreferenceProvider } from '@/app/components/InterfaceViewPreferenceProvider'
import { getCurrentUserProfile } from '@/app/dashboard/lib'
import { getInterfaceViewPreference } from '@/app/lib/interface-view-cookie'
import { getEffectiveInterfaceView } from '@/lib/interface-view'

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const { user, profile } = await getCurrentUserProfile()
  const preference = await getInterfaceViewPreference(user.id)
  const view = getEffectiveInterfaceView(profile, preference) ?? 'admin'

  return (
    <InterfaceViewPreferenceProvider view={view}>
      <main className="app-page">
        <div className="app-shell app-card">{children}</div>
      </main>
    </InterfaceViewPreferenceProvider>
  )
}
