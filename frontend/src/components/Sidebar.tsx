'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuthStore } from '../app/store'

const NAV = [
  { icon: '⊞', label: 'Dashboard', path: '/dashboard' },
  { icon: '◷', label: 'History', path: '/history' },
  { icon: '⚙', label: 'Settings', path: '/settings' },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const logout = useAuthStore((s) => s.logout)
  const userEmail = useAuthStore((s) => s.userEmail)
  const theme = useAuthStore((s) => s.theme)
  const toggleTheme = useAuthStore((s) => s.toggleTheme)

  const handleLogout = async () => {
    try { await fetch('/api/v1/auth/logout', { method: 'POST' }) } catch {}
    logout()
    router.push('/login')
  }

  const iconBtn = (active?: boolean): React.CSSProperties => ({
    width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center',
    borderRadius: 10, border: 'none', cursor: 'pointer', transition: 'all 0.15s',
    backgroundColor: active ? 'rgba(217,119,87,0.15)' : 'transparent',
    color: active ? '#d97757' : 'rgba(255,255,255,0.4)',
    fontSize: 16, position: 'relative',
  })

  return (
    <aside style={{ width: 58, height: '100vh', position: 'fixed', top: 0, left: 0, zIndex: 40, backgroundColor: '#1a1a19', borderRight: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', paddingTop: 18, paddingBottom: 18 }}>
      {/* Top */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        {/* Logo */}
        <Link href="/" style={{ textDecoration: 'none', marginBottom: 10 }}>
          <div style={{ width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 20, color: '#d97757' }}>✦</span>
          </div>
        </Link>

        <div style={{ width: 28, height: 1, backgroundColor: 'rgba(255,255,255,0.06)', margin: '4px 0 8px' }} />

        {/* Nav icons */}
        {NAV.map((item) => {
          const isActive = pathname === item.path
          return (
            <Link key={item.path} href={item.path} title={item.label} style={{ textDecoration: 'none' }}>
              <div style={iconBtn(isActive)}>
                <span>{item.icon}</span>
              </div>
            </Link>
          )
        })}
      </div>

      {/* Bottom */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <button onClick={toggleTheme} title="Toggle theme" style={iconBtn()}>
          <span>{theme === 'dark' ? '☀' : '☾'}</span>
        </button>
        <button onClick={handleLogout} title="Sign out" style={{ ...iconBtn(), color: 'rgba(239,68,68,0.6)' }}>
          <span>↩</span>
        </button>
        {/* Avatar */}
        <div style={{ width: 32, height: 32, borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.7)', marginTop: 4, userSelect: 'none' }}>
          {userEmail ? userEmail[0].toUpperCase() : 'U'}
        </div>
      </div>
    </aside>
  )
}
