import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'FNDS — AI Fake News Detector',
  description: 'Enterprise AI Truth Engine. Verify headlines, social posts, URLs, and articles in real time.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ backgroundColor: '#1a1a19', minHeight: '100vh', margin: 0 }}>
        {children}
      </body>
    </html>
  )
}
