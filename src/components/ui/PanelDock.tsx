'use client'

import { Home, Users, ClipboardCheck, QrCode, Settings, LogOut, ScanLine } from 'lucide-react'
import type { ReactNode } from 'react'
import Dock from './Dock'
import type { DockItemData, DockSide } from './Dock'

export type Vista = 'inicio' | 'padres' | 'asistencia' | 'qrs' | 'configuracion'

type PanelDockProps = {
  vista: Vista
  onNavigate: (vista: Vista) => void
  position?: DockSide
  onOpenScanner?: () => void
  onLogout?: () => void
}

const glyph = (icon: ReactNode) => (
  <span className="flex items-center justify-center text-current">{icon}</span>
)

const ITEMS: Array<{ vista: Vista; label: string; icon: ReactNode }> = [
  { vista: 'inicio', label: 'Inicio', icon: glyph(<Home size={22} strokeWidth={1.8} />) },
  { vista: 'padres', label: 'Padres', icon: glyph(<Users size={22} strokeWidth={1.8} />) },
  { vista: 'asistencia', label: 'Asistencia', icon: glyph(<ClipboardCheck size={22} strokeWidth={1.8} />) },
  { vista: 'qrs', label: 'QRs', icon: glyph(<QrCode size={22} strokeWidth={1.8} />) },
  { vista: 'configuracion', label: 'Configuración', icon: glyph(<Settings size={22} strokeWidth={1.8} />) }
]

export function PanelDock({
  vista,
  onNavigate,
  position = 'bottom',
  onOpenScanner,
  onLogout
}: PanelDockProps) {
  const items: DockItemData[] = ITEMS.map((item) => ({
    icon: item.icon,
    label: item.label,
    active: vista === item.vista,
    onClick: () => onNavigate(item.vista)
  }))

  if (onOpenScanner) {
    items.push({
      icon: glyph(<ScanLine size={22} strokeWidth={1.8} />),
      label: 'Escáner QR',
      onClick: onOpenScanner
    })
  }

  if (onLogout) {
    items.push(
      { separator: true },
      {
        icon: glyph(<LogOut size={22} strokeWidth={1.8} />),
        label: 'Cerrar sesión',
        onClick: onLogout
      }
    )
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-40">
      <Dock
        className="pointer-events-auto"
        items={items}
        position={position}
        theme="dark"
        baseItemSize={50}
        magnification={70}
        panelHeight={68}
        accentColor="#0a84ff"
        badgeColor="#ff453a"
        distance={200}
        gap={10}
        roundness={0.5}
        bounce
        autoHide={false}
        tiles
        showLabels
        showIndicators
        showBadges
      />
    </div>
  )
}

export default PanelDock
