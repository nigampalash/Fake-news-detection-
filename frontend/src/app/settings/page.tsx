'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ShieldCheck, Key, Lock, Eye, Copy, RefreshCw, Smartphone } from 'lucide-react'
import { useAuthStore } from '../store'
import Sidebar from '../../components/Sidebar'

export default function SettingsPage() {
  const router = useRouter()
  const token = useAuthStore((state) => state.token)
  const userEmail = useAuthStore((state) => state.userEmail)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

  const [apiKey, setApiKey] = useState('')
  const [keyVisible, setKeyVisible] = useState(false)
  const [copied, setCopied] = useState(false)
  const [rotating, setRotating] = useState(false)
  const [mfaEnabled, setMfaEnabled] = useState(false)

  // Route protection
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login')
    }
  }, [isAuthenticated, router])

  const handleGenerateKey = () => {
    setRotating(true)
    setTimeout(() => {
      const generated = 'fnds_live_' + Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
      setApiKey(generated)
      setRotating(false)
      setKeyVisible(true)
    }, 800)
  }

  const handleCopyKey = () => {
    if (!apiKey) return
    navigator.clipboard.writeText(apiKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!isAuthenticated) return null

  return (
    <div className="min-h-screen flex bg-bg-primary pl-64">
      <Sidebar />

      <main className="flex-grow p-8 max-w-5xl mx-auto flex flex-col gap-6">
        <div>
          <h1 className="font-outfit font-bold text-3xl text-white">Settings Console</h1>
          <p className="text-sm text-slate-400 mt-1">Manage security credentials, MFA authorizations, and developer access APIs.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          
          {/* Column 1: API Configuration Console */}
          <div className="glass-card rounded-2xl p-6 flex flex-col gap-4 shadow-xl">
            <h3 className="font-outfit font-semibold text-base text-white flex items-center gap-2">
              <Key className="w-5 h-5 text-primary" /> Developer API Access
            </h3>
            <p className="text-xs text-slate-400">
              Generate credentials to run automated analysis checks straight from your own moderation pipelines.
            </p>

            <div className="flex flex-col gap-2 mt-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Access Token Prefix</label>
              <div className="flex gap-2">
                <input
                  type={keyVisible ? 'text' : 'password'}
                  readOnly
                  value={apiKey || '••••••••••••••••••••••••••••••••••••••••'}
                  className="flex-grow bg-bg-primary/40 border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
                />
                {apiKey && (
                  <>
                    <button
                      onClick={() => setKeyVisible(!keyVisible)}
                      className="p-2 border border-white/5 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={handleCopyKey}
                      className="p-2 border border-white/5 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <button
              onClick={handleGenerateKey}
              disabled={rotating}
              className="bg-primary/10 border border-primary/20 hover:bg-primary/20 text-white font-semibold text-xs py-2.5 rounded-lg flex items-center justify-center gap-2 transition-all mt-2 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${rotating ? 'animate-spin' : ''}`} />
              {apiKey ? 'Rotate API Credentials' : 'Generate API Credentials'}
            </button>
            
            {copied && (
              <span className="text-[10px] text-success font-semibold text-center mt-1 animate-pulse">
                API credentials copied to clipboard.
              </span>
            )}
          </div>

          {/* Column 2: MFA & Security Console */}
          <div className="glass-card rounded-2xl p-6 flex flex-col gap-4 shadow-xl">
            <h3 className="font-outfit font-semibold text-base text-white flex items-center gap-2">
              <Lock className="w-5 h-5 text-primary" /> Enterprise Security
            </h3>
            <p className="text-xs text-slate-400">
              Enforce multi-factor authentication locks and control browser active sessions.
            </p>

            <div className="flex items-center justify-between bg-bg-primary/40 border border-white/5 p-4 rounded-xl mt-2">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Google Authenticator MFA</h4>
                  <p className="text-[10px] text-slate-400">Require MFA TOTP tokens at sign-in.</p>
                </div>
              </div>
              
              {/* Simple Toggle Switch */}
              <button
                onClick={() => setMfaEnabled(!mfaEnabled)}
                className={`w-10 h-6 flex items-center rounded-full p-1 cursor-pointer transition-all duration-200 ${
                  mfaEnabled ? 'bg-success justify-end' : 'bg-slate-800 justify-start'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-md" />
              </button>
            </div>
            
            {mfaEnabled && (
              <div className="bg-success/5 border border-success/15 rounded-lg p-3 text-[11px] text-success leading-relaxed">
                MFA configurations activated. QR code will be generated on your next login session.
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  )
}
