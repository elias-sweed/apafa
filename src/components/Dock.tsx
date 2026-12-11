"use client";

import React, { useState, useRef, useEffect } from "react";
import { Home, Users, ClipboardCheck, QrCode, Settings } from "lucide-react";

interface DockItem {
  id: string;
  icon: React.ReactNode;
  label: string;
}

interface DockProps {
  items: DockItem[];
  onSelect: (id: string) => void;
  position?: "bottom" | "top" | "left" | "right";
  activeId?: string;
}

const DOCK_POSITIONS = {
  bottom: "bottom-0 left-1/2 -translate-x-1/2",
  top: "top-0 left-1/2 -translate-x-1/2",
  left: "left-0 top-1/2 -translate-y-1/2",
  right: "right-0 top-1/2 -translate-y-1/2",
};

export default function Dock({ items, onSelect, position = "bottom", activeId }: DockProps) {
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const dockRef = useRef<HTMLDivElement>(null);

  // Efecto para detectar clics fuera del dock
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!dockRef.current?.contains(target) && hoveredItem) {
        setHoveredItem(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [hoveredItem]);

  const handleItemClick = (id: string) => {
    onSelect(id);
    setHoveredItem(id);
  };

  return (
    <div
      ref={dockRef}
      className={`fixed ${DOCK_POSITIONS[position]} pointer-events-auto z-50 transition-all duration-700 ease-out`}
      style={{
        WebkitTapHighlightColor: "transparent",
      }}
    >
      {items.map((item) => (
        <div
          key={item.id}
          className={`relative group inline-flex items-center cursor-pointer ${
            activeId === item.id ? "bg-navy-900/30 scale-105" : "scale-100"
          } transition-transform duration-300 ease-in-out`}
          onClick={() => handleItemClick(item.id)}
          onMouseEnter={() => setHoveredItem(item.id)}
          onMouseLeave={() => setHoveredItem(null)}
        >
          <div
            className="relative w-10 h-10 flex items-center justify-center rounded-lg bg-navy-900/80 backdrop-blur-sm group-hover:bg-navy-900/90 transition-colors"
          >
            {item.icon}
          </div>
          {item.label && (
            <div
              className="absolute -bottom-1 w-full text-center text-xs text-slate-400 group-hover:text-slate-200 transition-opacity duration-150"
            >
              {item.label}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// Items por defecto para el dashboard
export const defaultDockItems = [
  { id: "inicio", icon: <Home size={20} className="text-slate-300" />, label: "Inicio" },
  { id: "padres", icon: <Users size={20} className="text-slate-300" />, label: "Padres" },
  { id: "asistencia", icon: <ClipboardCheck size={20} className="text-slate-300" />, label: "Asistencia" },
  { id: "qrs", icon: <QrCode size={20} className="text-slate-300" />, label: "QRs" },
  { id: "config", icon: <Settings size={20} className="text-slate-300" />, label: "Configuración" },
];