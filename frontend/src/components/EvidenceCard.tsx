'use client'

import React from 'react'
import { ExternalLink, CheckCircle, AlertTriangle } from 'lucide-react'

interface Citation {
  source_name: string;
  source_url: string;
  matched_text: string;
  similarity_score: number;
}

interface EvidenceCardProps {
  citations: Citation[];
}

export default function EvidenceCard({ citations }: EvidenceCardProps) {
  if (!citations || citations.length === 0) {
    return (
      <div className="flex items-center gap-2 p-4 bg-bg-secondary/40 border border-white/5 rounded-lg">
        <AlertTriangle className="w-5 h-5 text-warning" />
        <p className="text-slate-400 text-sm">No direct fact matching records found in verification indexes.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <h4 className="text-sm font-semibold text-white">Fact Verification Citations</h4>
      <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
        {citations.map((cite, idx) => {
          const isDebunk = cite.matched_text.toLowerCase().includes('debunk') || cite.matched_text.toLowerCase().includes('false');
          return (
            <div key={idx} className="bg-bg-primary/40 border border-white/5 rounded-lg p-3 flex flex-col gap-2 hover:border-white/10 transition-all duration-200">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <CheckCircle className={`w-3.5 h-3.5 ${isDebunk ? 'text-danger' : 'text-success'}`} />
                  {cite.source_name}
                </span>
                <span className="text-[10px] font-semibold text-slate-400">
                  Similarity: {Math.round(cite.similarity_score * 100)}%
                </span>
              </div>
              <p className="text-xs text-slate-300 italic border-l-2 border-primary/40 pl-2 py-0.5 line-clamp-3">
                &ldquo;{cite.matched_text}&rdquo;
              </p>
              <a
                href={cite.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] font-semibold text-primary hover:text-white flex items-center gap-1 mt-1 self-start transition-all"
              >
                View verified reference source <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
          )
        })}
      </div>
    </div>
  )
}
