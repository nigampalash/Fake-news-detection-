'use client'

import React from 'react'
import { motion } from 'framer-motion'

interface ReliabilityGaugeProps {
  score: number;
  label: string;
  category: string;
}

export default function ReliabilityGauge({ score, label, category }: ReliabilityGaugeProps) {
  // Convert 0-100 score to circle stroke dash offset
  const radius = 50
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (score / 100) * circumference

  // Select color mapping based on Category
  const getColor = (cat: string) => {
    switch (cat.toUpperCase()) {
      case 'REAL':
        return 'stroke-success text-success'
      case 'FAKE':
        return 'stroke-danger text-danger'
      case 'PARTIALLY_MISLEADING':
        return 'stroke-warning text-warning'
      case 'AI_GENERATED':
        return 'stroke-info text-info'
      default:
        return 'stroke-slate-500 text-slate-500'
    }
  }

  const colorClasses = getColor(category)

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-32 h-32">
        {/* SVG Circle Track */}
        <svg className="w-full h-full transform -rotate-90">
          {/* Background circle track */}
          <circle
            cx="64"
            cy="64"
            r={radius}
            className="stroke-slate-800"
            strokeWidth="8"
            fill="transparent"
          />
          {/* Animated score circle */}
          <motion.circle
            cx="64"
            cy="64"
            r={radius}
            className={colorClasses.split(' ')[0]}
            strokeWidth="8"
            fill="transparent"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            strokeLinecap="round"
          />
        </svg>
        {/* Floating Centered Score Value */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-outfit font-bold text-2xl text-white">{Math.round(score)}%</span>
          <span className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">Score</span>
        </div>
      </div>
      <div className="text-center">
        <p className="text-sm font-semibold text-white">{label}</p>
        <span className={`text-[11px] font-bold tracking-wider uppercase px-2 py-0.5 rounded bg-white/5 ${colorClasses.split(' ')[1]}`}>
          {category.replace('_', ' ')}
        </span>
      </div>
    </div>
  )
}
