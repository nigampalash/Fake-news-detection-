'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { FileSearch, ArrowRight, ShieldCheck, AlertCircle, FileText } from 'lucide-react'
import { useAuthStore } from '../store'
import Sidebar from '../../components/Sidebar'

export default function HistoryPage() {
  const router = useRouter()
  const token = useAuthStore((state) => state.token)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

  const [history, setHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Route protection
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login')
    }
  }, [isAuthenticated, router])

  useEffect(() => {
    if (!isAuthenticated) return

    const fetchHistory = async () => {
      try {
        const res = await fetch('/api/v1/user/history', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })

        if (!res.ok) {
          throw new Error('Failed to retrieve history logs.')
        }

        const data = await res.json()
        setHistory(data)
      } catch (err: any) {
        setError(err.message || 'An error occurred.')
      } finally {
        setLoading(false)
      }
    }

    fetchHistory()
  }, [token, isAuthenticated])

  const getCategoryColor = (cat: string) => {
    switch (cat.toUpperCase()) {
      case 'REAL':
        return 'text-success bg-success/10 border-success/20'
      case 'FAKE':
        return 'text-danger bg-danger/10 border-danger/20'
      case 'PARTIALLY_MISLEADING':
        return 'text-warning bg-warning/10 border-warning/20'
      case 'AI_GENERATED':
        return 'text-info bg-info/10 border-info/20'
      default:
        return 'text-slate-400 bg-slate-500/10 border-slate-500/20'
    }
  }

  if (!isAuthenticated) return null

  return (
    <div className="min-h-screen flex bg-bg-primary pl-64">
      <Sidebar />

      <main className="flex-grow p-8 max-w-5xl mx-auto flex flex-col gap-6">
        <div>
          <h1 className="font-outfit font-bold text-3xl text-white">Analysis History</h1>
          <p className="text-sm text-slate-400 mt-1">Review past verification requests and diagnostic logs.</p>
        </div>

        {/* LOADING STATE */}
        {loading && (
          <div className="flex-grow flex items-center justify-center py-20">
            <span className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        )}

        {/* ERROR STATE */}
        {error && (
          <div className="bg-danger/10 border border-danger/20 text-danger text-xs p-3 rounded-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* NO DATA STATE */}
        {!loading && !error && history.length === 0 && (
          <div className="flex-grow flex flex-col items-center justify-center gap-4 py-20 glass-card rounded-2xl">
            <FileSearch className="w-12 h-12 text-slate-600" />
            <div className="text-center">
              <h3 className="font-outfit font-semibold text-lg text-white">No requests logged</h3>
              <p className="text-xs text-slate-400 mt-1">Submit content in the dashboard to populate history logs.</p>
            </div>
            <Link
              href="/dashboard"
              className="bg-primary text-white text-xs font-semibold px-4 py-2 rounded-lg mt-2 transition-all"
            >
              Analyze Your First Claim
            </Link>
          </div>
        )}

        {/* DATATABLE LIST */}
        {!loading && !error && history.length > 0 && (
          <div className="glass-card rounded-2xl overflow-hidden shadow-xl border border-white/5">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5 bg-bg-secondary/40 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="px-6 py-4">Verification preview</th>
                    <th className="px-6 py-4">Inference type</th>
                    <th className="px-6 py-4">Prediction</th>
                    <th className="px-6 py-4">Integrity score</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs text-slate-300">
                  {history.map((record) => (
                    <tr key={record.analysis_id} className="hover:bg-white/5 transition-all">
                      <td className="px-6 py-4 font-medium text-white max-w-xs truncate">
                        {record.analysis_id}
                      </td>
                      <td className="px-6 py-4">
                        <span className="bg-white/5 border border-white/5 px-2 py-0.5 rounded uppercase font-semibold text-[10px] text-slate-400">
                          {record.input_type}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`border px-2 py-0.5 rounded font-bold text-[10px] tracking-wide uppercase ${getCategoryColor(record.category)}`}>
                          {record.category.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-outfit font-bold text-sm text-slate-200">
                        {Math.round(record.reliability_score)}%
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {new Date(record.analyzed_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link
                          href={`/analysis/${record.analysis_id}`}
                          className="inline-flex items-center gap-1 text-primary hover:text-white font-semibold transition-all"
                        >
                          Details <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
