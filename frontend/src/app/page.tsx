'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'

export default function LandingPage() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#1a1a19', color: '#ececec', fontFamily: "'Inter', system-ui, sans-serif", display: 'flex', flexDirection: 'column' }}>
      
      {/* Nav */}
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 48px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 22, color: '#d97757' }}>✦</span>
          <span style={{ fontWeight: 700, fontSize: 18, color: '#fff', letterSpacing: '-0.02em' }}>FNDS</span>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Link href="/login" style={{ color: 'rgba(255,255,255,0.55)', fontSize: 14, fontWeight: 500, textDecoration: 'none' }}>Sign in</Link>
          <Link href="/login?tab=register" style={{ backgroundColor: '#d97757', color: '#fff', fontSize: 13, fontWeight: 600, padding: '8px 18px', borderRadius: 8, textDecoration: 'none', letterSpacing: '-0.01em' }}>
            Get started
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 48px', textAlign: 'center', position: 'relative' }}>
        {/* Ambient glow */}
        <div style={{ position: 'absolute', top: '10%', left: '50%', transform: 'translateX(-50%)', width: 600, height: 400, background: 'radial-gradient(ellipse at center, rgba(217,119,87,0.08) 0%, transparent 70%)', pointerEvents: 'none' }} />

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(217,119,87,0.1)', border: '1px solid rgba(217,119,87,0.2)', borderRadius: 99, padding: '4px 12px', marginBottom: 32, fontSize: 11, fontWeight: 600, color: '#d97757', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#d97757', display: 'inline-block', animation: 'pulse 2s infinite' }} />
          Live AI Detection
        </div>

        <h1 style={{ fontSize: 'clamp(36px, 6vw, 72px)', fontWeight: 700, color: '#fff', letterSpacing: '-0.04em', lineHeight: 1.05, marginBottom: 24, maxWidth: 760, fontFamily: "'Lora', Georgia, serif" }}>
          Detect fake news <span style={{ color: '#d97757', fontStyle: 'italic' }}>instantly</span>
        </h1>

        <p style={{ fontSize: 17, color: 'rgba(255,255,255,0.45)', lineHeight: 1.65, maxWidth: 520, marginBottom: 44 }}>
          Submit any article, headline, URL, or social post. Our ensemble AI models analyse linguistic bias, cross-reference fact databases, and return a confidence verdict in under a second.
        </p>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 80 }}>
          <Link href="/login" style={{ backgroundColor: '#d97757', color: '#fff', fontWeight: 600, fontSize: 15, padding: '13px 28px', borderRadius: 10, textDecoration: 'none', letterSpacing: '-0.01em', boxShadow: '0 8px 32px rgba(217,119,87,0.3)' }}>
            Start verifying →
          </Link>
          <Link href="#how" style={{ backgroundColor: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.75)', fontWeight: 500, fontSize: 15, padding: '13px 28px', borderRadius: 10, textDecoration: 'none', border: '1px solid rgba(255,255,255,0.08)' }}>
            See how it works
          </Link>
        </div>

        {/* Live Demo Card */}
        <div style={{ width: '100%', maxWidth: 640, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 20, padding: 24, textAlign: 'left', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#4ade80', boxShadow: '0 0 8px rgba(74,222,128,0.5)' }} />
            <span style={{ fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.3)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Live analysis preview</span>
          </div>

          {/* Fake claim */}
          <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 12, padding: '14px 16px', marginBottom: 14, border: '1px solid rgba(255,255,255,0.05)', fontSize: 14, color: 'rgba(255,255,255,0.75)', lineHeight: 1.55 }}>
            "COVID-19 vaccines contain metallic tracking chips that respond to 5G signals."
          </div>

          {/* Result row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '8px 14px' }}>
              <span style={{ fontSize: 16 }}>⚠</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: '#f87171', letterSpacing: '-0.01em' }}>FAKE</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)' }}>88% confidence</div>
              </div>
            </div>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.15)', borderRadius: 8, padding: '8px 14px' }}>
              <span style={{ fontSize: 16 }}>✓</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: '#4ade80', letterSpacing: '-0.01em' }}>Fact-checked</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)' }}>snopes.com + reuters</div>
              </div>
            </div>

            <span style={{ marginLeft: 'auto', fontSize: 11, color: 'rgba(255,255,255,0.25)', fontWeight: 500 }}>0.38s</span>
          </div>
        </div>
      </main>

      {/* Features strip */}
      <section id="how" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', padding: '64px 48px' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 32 }}>
          {[
            { icon: '🧠', title: 'Ensemble ML Models', desc: 'RoBERTa, DistilBERT, and XGBoost run in parallel to detect bias, synthetic origins, and semantic inconsistencies.' },
            { icon: '🔍', title: 'Vector Fact Search', desc: 'Cross-references inputs against Elasticsearch indices of debunked claims, domain trust scores, and source records.' },
            { icon: '🛡️', title: 'Enterprise Security', desc: 'Rate limiting, XSS filters, HTTPOnly cookie rotation, and reCAPTCHA layers protect every request.' },
          ].map((f, i) => (
            <div key={i} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 16, padding: 28 }}>
              <div style={{ fontSize: 28, marginBottom: 12 }}>{f.icon}</div>
              <h3 style={{ fontSize: 15, fontWeight: 600, color: '#fff', marginBottom: 8, letterSpacing: '-0.02em' }}>{f.title}</h3>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', lineHeight: 1.65, margin: 0 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer style={{ padding: '24px 48px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.2)' }}>© 2026 FNDS · AI-Powered News Integrity Platform</span>
      </footer>
    </div>
  )
}
