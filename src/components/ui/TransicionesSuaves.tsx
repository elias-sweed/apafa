'use client'

import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { ScrollProgress } from './ScrollProgress'

/**
 * Anclas internas y transiciones globales. Las transiciones de pestaña del
 * panel las hace el Dashboard con la View Transitions API.
 */
export function TransicionesSuaves() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])

  return <ScrollProgress />
}

export default TransicionesSuaves
