'use client'

import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import type { InterfaceView } from '@/lib/interface-view'

const InterfaceViewPreferenceContext = createContext<InterfaceView>('admin')

export function InterfaceViewPreferenceProvider({ view, children }: { view: InterfaceView; children: ReactNode }) {
  return <InterfaceViewPreferenceContext.Provider value={view}>{children}</InterfaceViewPreferenceContext.Provider>
}

export function useInterfaceViewPreference() {
  return useContext(InterfaceViewPreferenceContext)
}
