'use client'

import React from 'react'

interface Token {
  token: string;
  entropy: number;
}

interface TokenEntropyMapProps {
  tokens: Token[];
  linguisticScore: number;
}

export default function TokenEntropyMap({ tokens, linguisticScore }: TokenEntropyMapProps) {
  if (!tokens || tokens.length === 0) {
    return <p className="text-slate-400 text-sm">No token breakdown available.</p>
  }

  // Define coloring based on entropy values
  // Low entropy (< 2.0) indicates high probability of AI generation (predictable tokens)
  const getTokenStyle = (entropy: number) => {
    if (entropy < 1.8) {
      return 'bg-info/20 text-info border-info/30 hover:bg-info/30'
    } else if (entropy < 3.0) {
      return 'bg-warning/15 text-warning border-warning/20 hover:bg-warning/25'
    }
    return 'bg-slate-800/40 text-slate-300 border-white/5 hover:bg-slate-800/80'
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between items-center bg-bg-primary/40 border border-white/5 p-3 rounded-lg">
        <div>
          <h4 className="text-sm font-semibold text-white">Linguistic Predictability</h4>
          <p className="text-xs text-slate-400">Tokens highlighted in blue reflect low entropy patterns typical of generative AI.</p>
        </div>
        <div className="text-right">
          <span className="text-xs text-slate-400 font-medium">Ensemble Score:</span>
          <p className="text-lg font-outfit font-bold text-info">{linguisticScore * 100}%</p>
        </div>
      </div>

      {/* Heatmap Area */}
      <div className="flex flex-wrap gap-2 p-4 bg-bg-primary/20 border border-white/5 rounded-lg max-h-48 overflow-y-auto">
        {tokens.map((item, idx) => (
          <div
            key={idx}
            className={`relative group cursor-help px-2 py-1 rounded text-xs border transition-all duration-150 ${getTokenStyle(item.entropy)}`}
          >
            {item.token}
            
            {/* Tooltip */}
            <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-1.5 hidden group-hover:block z-50 bg-bg-secondary border border-white/10 text-white text-[10px] px-2 py-1 rounded shadow-xl whitespace-nowrap">
              Entropy: {item.entropy.toFixed(2)} bits
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
