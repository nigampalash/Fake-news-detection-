'use client'

import React, { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '../store'
import Sidebar from '../../components/Sidebar'
import ReliabilityGauge from '../../components/ReliabilityGauge'
import TokenEntropyMap from '../../components/TokenEntropyMap'
import EvidenceCard from '../../components/EvidenceCard'

type ContentType = 'ARTICLE' | 'HEADLINE' | 'URL' | 'SOCIAL'

interface Message {
  id: string
  sender: 'user' | 'bot'
  text: string
  type?: ContentType
  status?: 'PENDING' | 'SUCCESS' | 'ERROR'
  data?: any
}

const TYPE_CONFIG: Record<ContentType, { label: string; icon: string; placeholder: string }> = {
  ARTICLE:  { label: 'Article',  icon: '📄', placeholder: 'Paste full article text to verify…' },
  HEADLINE: { label: 'Headline', icon: '📰', placeholder: 'Enter a news headline or claim…' },
  URL:      { label: 'URL',      icon: '🔗', placeholder: 'https://example.com/news-article' },
  SOCIAL:   { label: 'Social',   icon: '💬', placeholder: 'Paste social media post text…' },
}

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center', padding: '4px 0' }}>
      {[0, 1, 2].map((i) => (
        <div key={i} className="typing-dot" style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: '#d97757', opacity: 0.4 }} />
      ))}
    </div>
  )
}

export default function Dashboard() {
  const router = useRouter()
  const token = useAuthStore((s) => s.token)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const userEmail = useAuthStore((s) => s.userEmail)

  const [messages, setMessages] = useState<Message[]>([])
  const [activeType, setActiveType] = useState<ContentType>('ARTICLE')
  const [inputText, setInputText] = useState('')
  const [greeting, setGreeting] = useState('Hello, researcher')
  const chatEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!isAuthenticated) router.push('/login')
  }, [isAuthenticated, router])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    const h = new Date().getHours()
    if (h >= 20 || h < 5) setGreeting('Hello, night owl')
    else if (h < 12) setGreeting('Hello, early bird')
    else if (h < 17) setGreeting('Good afternoon')
    else setGreeting('Good evening')
  }, [])

  const triggerAnalysis = async (botId: string, content: string, type: ContentType) => {
    try {
      const res = await fetch('/api/v1/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content, input_type: type, recaptcha_token: 'mock_token' })
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.detail || 'Submission failed.')
      pollStatus(botId, d.analysis_id)
    } catch (err: any) {
      updateMsg(botId, 'ERROR', { error: err.message })
    }
  }

  const pollStatus = (botId: string, analysisId: string) => {
    const iv = setInterval(async () => {
      try {
        const res = await fetch(`/api/v1/analyze/status/${analysisId}`, { headers: { Authorization: `Bearer ${token}` } })
        const d = await res.json()
        if (d.status === 'SUCCESS') { clearInterval(iv); updateMsg(botId, 'SUCCESS', d) }
        else if (d.status === 'ERROR') { clearInterval(iv); updateMsg(botId, 'ERROR', { error: 'Analysis failed.' }) }
      } catch { clearInterval(iv); updateMsg(botId, 'ERROR', { error: 'Network error.' }) }
    }, 2000)
  }

  const updateMsg = (id: string, status: 'SUCCESS' | 'ERROR', data: any) => {
    setMessages((prev) => prev.map((m) => m.id === id ? { ...m, status, text: status === 'SUCCESS' ? data.explanation : data.error, data: status === 'SUCCESS' ? data : null } : m))
  }

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!inputText.trim()) return
    const content = inputText.trim()
    setInputText('')
    const uid = `u-${Date.now()}`
    const bid = `b-${Date.now()}`
    setMessages((prev) => [
      ...prev,
      { id: uid, sender: 'user', text: content, type: activeType },
      { id: bid, sender: 'bot', text: '', status: 'PENDING' }
    ])
    triggerAnalysis(bid, content, activeType)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  const quickFill = (type: ContentType, text: string) => { setActiveType(type); setInputText(text); textareaRef.current?.focus() }

  if (!isAuthenticated) return null

  const isEmpty = messages.length === 0

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#1a1a19', color: '#ececec', fontFamily: "'Inter', system-ui, sans-serif", display: 'flex', paddingLeft: 58 }}>
      <Sidebar />

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100vh', position: 'relative' }}>

        {/* Topbar */}
        <div style={{ height: 48, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px', borderBottom: '1px solid rgba(255,255,255,0.05)', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: '#4ade80', boxShadow: '0 0 6px rgba(74,222,128,0.5)' }} />
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', fontWeight: 500 }}>Truth Engine active</span>
          </div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', padding: '4px 12px', borderRadius: 99, cursor: 'pointer' }}>
            Free plan · Upgrade
          </div>
        </div>

        {/* Chat feed */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '0 0 160px' }}>
          {isEmpty ? (
            /* ── EMPTY STATE ── */
            <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 24px', minHeight: 'calc(100vh - 200px)' }}>
              <div style={{ fontSize: 36, color: '#d97757', marginBottom: 16, lineHeight: 1 }}>✦</div>
              <h1 style={{ fontFamily: "'Lora', Georgia, serif", fontSize: 'clamp(28px, 4vw, 44px)', fontWeight: 500, color: '#fff', letterSpacing: '-0.03em', margin: '0 0 12px', textAlign: 'center' }}>
                {greeting}
              </h1>
              <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.35)', marginBottom: 44, textAlign: 'center', maxWidth: 400, lineHeight: 1.6 }}>
                Paste any news claim, URL, or social post and I'll assess its credibility.
              </p>

              {/* Quick action chips */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', maxWidth: 520 }}>
                {[
                  { type: 'HEADLINE' as ContentType, icon: '📰', label: 'Verify a headline' },
                  { type: 'URL'      as ContentType, icon: '🔗', label: 'Check a URL' },
                  { type: 'ARTICLE'  as ContentType, icon: '📄', label: 'Analyse article' },
                  { type: 'SOCIAL'   as ContentType, icon: '💬', label: 'Social post check' },
                ].map((chip) => (
                  <button
                    key={chip.type}
                    onClick={() => quickFill(chip.type, TYPE_CONFIG[chip.type].placeholder.replace('…', ''))}
                    style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 16px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10, fontSize: 13, color: 'rgba(255,255,255,0.6)', cursor: 'pointer', fontFamily: "'Inter', system-ui, sans-serif", transition: 'all 0.15s' }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.07)'; (e.currentTarget as HTMLElement).style.color = '#ececec' }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.04)'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.6)' }}
                  >
                    <span style={{ fontSize: 15 }}>{chip.icon}</span>
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* ── CHAT THREAD ── */
            <div style={{ maxWidth: 780, margin: '0 auto', padding: '28px 24px', display: 'flex', flexDirection: 'column', gap: 28 }}>
              {messages.map((msg) => (
                <div key={msg.id}>
                  {msg.sender === 'user' ? (
                    /* USER BUBBLE */
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <div style={{ maxWidth: '78%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '18px 18px 4px 18px', padding: '12px 16px', fontSize: 14, color: 'rgba(255,255,255,0.85)', lineHeight: 1.6, wordBreak: 'break-word' }}>
                        <div style={{ fontSize: 10, fontWeight: 600, color: 'rgba(255,255,255,0.25)', marginBottom: 5, letterSpacing: '0.07em', textTransform: 'uppercase' }}>
                          {msg.type && TYPE_CONFIG[msg.type].icon} {msg.type}
                        </div>
                        {msg.text}
                      </div>
                    </div>
                  ) : (
                    /* BOT BUBBLE */
                    <div style={{ display: 'flex', gap: 12 }}>
                      <div style={{ width: 30, height: 30, borderRadius: '50%', backgroundColor: 'rgba(217,119,87,0.12)', border: '1px solid rgba(217,119,87,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2, fontSize: 13, color: '#d97757' }}>✦</div>
                      <div style={{ flex: 1 }}>
                        {msg.status === 'PENDING' && <TypingDots />}

                        {msg.status === 'ERROR' && (
                          <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)', borderRadius: 12, padding: '12px 16px', fontSize: 13, color: '#f87171' }}>
                            ⚠ {msg.text}
                          </div>
                        )}

                        {msg.status === 'SUCCESS' && msg.data && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            {/* Verdict banner */}
                            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 20 }}>
                              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.55)', lineHeight: 1.7 }}>{msg.text}</div>
                            </div>

                            {/* Gauge + Heatmap + Evidence */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                              <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <ReliabilityGauge score={msg.data.reliability_score} category={msg.data.category} label="Integrity Score" />
                              </div>
                              {msg.data.ai_reasoning?.entropy_map && (
                                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: 20 }}>
                                  <TokenEntropyMap tokens={msg.data.ai_reasoning.entropy_map} linguisticScore={msg.data.ai_reasoning.linguistic_score || 0} />
                                </div>
                              )}
                            </div>
                            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: 20 }}>
                              <EvidenceCard citations={msg.data.citations} />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
          )}
        </div>

        {/* ── FLOATING INPUT BOX ── */}
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '16px 28px 20px', background: 'linear-gradient(to top, #1a1a19 60%, transparent)' }}>
          <div style={{ maxWidth: 760, margin: '0 auto' }}>
            <form onSubmit={handleSend}>
              <div style={{ background: '#242422', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, overflow: 'hidden', boxShadow: '0 -8px 32px rgba(0,0,0,0.3)' }}>
                
                {/* Textarea */}
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={inputText}
                  onChange={(e) => { setInputText(e.target.value); e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 180) + 'px' }}
                  onKeyDown={handleKeyDown}
                  placeholder={TYPE_CONFIG[activeType].placeholder}
                  style={{ width: '100%', background: 'transparent', border: 'none', outline: 'none', padding: '16px 18px 8px', fontSize: 14, color: '#ececec', fontFamily: "'Inter', system-ui, sans-serif", resize: 'none', lineHeight: 1.6, minHeight: 24, maxHeight: 180, boxSizing: 'border-box', display: 'block' }}
                />

                {/* Toolbar row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px 10px' }}>
                  {/* Type Selector pills */}
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {(Object.entries(TYPE_CONFIG) as [ContentType, typeof TYPE_CONFIG[ContentType]][]).map(([key, cfg]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActiveType(key)}
                        style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 7, border: `1px solid ${activeType === key ? 'rgba(217,119,87,0.35)' : 'rgba(255,255,255,0.06)'}`, background: activeType === key ? 'rgba(217,119,87,0.1)' : 'transparent', color: activeType === key ? '#d97757' : 'rgba(255,255,255,0.35)', fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: "'Inter', system-ui, sans-serif', transition: 'all 0.1s'" }}
                      >
                        <span style={{ fontSize: 13 }}>{cfg.icon}</span> {cfg.label}
                      </button>
                    ))}
                  </div>

                  {/* Right actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)', fontWeight: 500 }}>RoBERTa High</span>
                    <button
                      type="submit"
                      disabled={!inputText.trim()}
                      style={{ width: 34, height: 34, borderRadius: '50%', border: 'none', backgroundColor: inputText.trim() ? '#d97757' : 'rgba(255,255,255,0.07)', color: inputText.trim() ? '#fff' : 'rgba(255,255,255,0.2)', cursor: inputText.trim() ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, transition: 'all 0.15s', boxShadow: inputText.trim() ? '0 2px 12px rgba(217,119,87,0.35)' : 'none' }}
                    >
                      ↑
                    </button>
                  </div>
                </div>
              </div>

              <p style={{ textAlign: 'center', fontSize: 11, color: 'rgba(255,255,255,0.15)', marginTop: 10 }}>
                Press Enter to send · Shift+Enter for new line · Results may be inaccurate
              </p>
            </form>
          </div>
        </div>

      </main>
    </div>
  )
}
