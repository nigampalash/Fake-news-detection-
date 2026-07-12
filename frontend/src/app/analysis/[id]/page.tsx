'use client'

import React, { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { ShieldCheck, ArrowLeft, Loader, Brain, ShieldAlert, Sparkles, CheckCircle2, Link as LinkIcon } from 'lucide-react'
import { useAuthStore } from '../../store'
import Sidebar from '../../../components/Sidebar'
import ReliabilityGauge from '../../../components/ReliabilityGauge'
import TokenEntropyMap from '../../../components/TokenEntropyMap'
import EvidenceCard from '../../../components/EvidenceCard'

export default function AnalysisView() {
  const router = useRouter()
  const { id } = useParams()
  const token = useAuthStore((state) => state.token)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState('')
  const [loadingStep, setLoadingStep] = useState(0)

  const loadingPhrases = [
    'Sanitizing Input & Checking Traversal Signatures...',
    'Extracting Sentence Transformer Embeddings...',
    'Querying Vector Indexes in Elasticsearch...',
    'Executing PyTorch Neural Ensemble Inference...',
    'Structuring Explainability Heatmaps...'
  ]

  // Protect route
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login')
    }
  }, [isAuthenticated, router])

  // Polling loop for status
  useEffect(() => {
    if (!isAuthenticated || !id) return

    let intervalId: NodeJS.Timeout
    let stepInterval: NodeJS.Timeout

    // Rotate phrases in loading panel
    stepInterval = setInterval(() => {
      setLoadingStep((prev) => (prev + 1) % loadingPhrases.length)
    }, 1500)

    const checkStatus = async () => {
      try {
        const res = await fetch(`/api/v1/analyze/status/${id}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
        
        if (!res.ok) {
          const errData = await res.json()
          throw new Error(errData.detail || 'Failed to fetch status.')
        }

        const resData = await res.json()

        if (resData.status === 'SUCCESS') {
          setData(resData)
          setLoading(false)
          clearInterval(intervalId)
          clearInterval(stepInterval)
        }
      } catch (err: any) {
        setError(err.message || 'Error occurred while loading analysis.')
        setLoading(false)
        clearInterval(intervalId)
        clearInterval(stepInterval)
      }
    }

    checkStatus()
    intervalId = setInterval(checkStatus, 2000) // Poll every 2 seconds

    return () => {
      clearInterval(intervalId)
      clearInterval(stepInterval)
    }
  }, [id, token, isAuthenticated])

  if (!isAuthenticated) return null

  return (
    <div className="min-h-screen flex bg-bg-primary pl-64">
      <Sidebar />

      <main className="flex-grow p-8 max-w-7xl mx-auto flex flex-col gap-6">
        {/* Header Navigation */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/dashboard')}
            className="p-2 bg-bg-secondary border border-white/5 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-outfit font-bold text-2xl text-white">Analysis Results</h1>
            <p className="text-xs text-slate-400">Deep explainability dashboard mapping neural predictors.</p>
          </div>
        </div>

        {/* LOADING STATE VIEW */}
        {loading && (
          <div className="flex-grow flex flex-col items-center justify-center gap-4 py-24 glass-card rounded-2xl">
            <Loader className="w-10 h-10 text-primary animate-spin" />
            <div className="text-center">
              <h3 className="font-outfit font-semibold text-lg text-white">Running Truth Verification</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto animate-pulse">
                {loadingPhrases[loadingStep]}
              </p>
            </div>
          </div>
        )}

        {/* ERROR STATE VIEW */}
        {error && (
          <div className="flex-grow flex flex-col items-center justify-center gap-4 py-24 glass-card rounded-2xl">
            <ShieldAlert className="w-12 h-12 text-danger" />
            <div className="text-center">
              <h3 className="font-outfit font-semibold text-lg text-white">Verification Failed</h3>
              <p className="text-xs text-danger mt-1 max-w-xs mx-auto">{error}</p>
            </div>
            <button
              onClick={() => router.push('/dashboard')}
              className="bg-primary text-white text-xs font-semibold px-4 py-2 rounded-lg mt-2 transition-all cursor-pointer"
            >
              Return to Ingestion Console
            </button>
          </div>
        )}

        {/* SUCCESS DATA RENDERING */}
        {data && !loading && !error && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* LEFT PANEL: Submitted Content Preview */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="glass-card rounded-2xl p-6 flex flex-col gap-4 shadow-xl">
                <div className="flex justify-between items-center border-b border-white/5 pb-3">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Submitted Document Context</span>
                  <span className="text-[10px] text-slate-500 font-medium uppercase bg-white/5 px-2 py-0.5 rounded">
                    {data.input_type}
                  </span>
                </div>
                
                <div className="bg-bg-primary/40 border border-white/5 rounded-xl p-4 max-h-[350px] overflow-y-auto">
                  {data.input_type === 'URL' ? (
                    <div className="flex items-center gap-2 text-primary font-medium text-sm break-all">
                      <LinkIcon className="w-4 h-4 shrink-0" />
                      <span>{data.explanation.includes('debunk') ? 'Parsed URL Payload' : data.citations[0]?.source_url || 'Target Link'}</span>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {/* Highlight text matching claims */}
                      {data.citations && data.citations.length > 0 ? (
                        <span>
                          {data.citations[0].matched_text.slice(0, 150)}...
                          <span className="bg-danger/20 border-b-2 border-danger text-danger px-1 rounded mx-1">
                            Flagged segment: suspect statement matches verification database indices
                          </span>
                          ...{data.explanation.split(' ').slice(10, 30).join(' ')}
                        </span>
                      ) : (
                        data.explanation
                      )}
                    </p>
                  )}
                </div>

                {/* Narrative Summary card */}
                <div className="bg-bg-primary/60 border border-white/5 rounded-xl p-4 flex flex-col gap-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-primary" /> Model Summary Explanation
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {data.explanation}
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT PANEL: Radial Gauge & Explainability Details */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              
              {/* Score & Gauge Card */}
              <div className="glass-card rounded-2xl p-6 flex flex-col items-center justify-center gap-6 shadow-xl">
                <ReliabilityGauge
                  score={data.reliability_score}
                  category={data.category}
                  label="Content Integrity"
                />
              </div>

              {/* Token Predictability Entropy Heatmap */}
              {data.ai_reasoning?.entropy_map && (
                <div className="glass-card rounded-2xl p-6 shadow-xl">
                  <h3 className="font-outfit font-semibold text-sm text-white mb-4 flex items-center gap-1.5">
                    <Brain className="w-4 h-4 text-primary" /> AI Linguistic Heatmap
                  </h3>
                  <TokenEntropyMap
                    tokens={data.ai_reasoning.entropy_map}
                    linguisticScore={data.ai_reasoning.linguistic_score || 0.0}
                  />
                </div>
              )}

              {/* Citations Card */}
              <div className="glass-card rounded-2xl p-6 shadow-xl">
                <EvidenceCard citations={data.citations} />
              </div>

            </div>

          </div>
        )}
      </main>
    </div>
  )
}
