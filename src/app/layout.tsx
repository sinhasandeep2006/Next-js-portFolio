import type { Metadata } from 'next'
import { JetBrains_Mono, League_Spartan, DM_Serif_Display } from 'next/font/google'
import './globals.css'

const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains-mono' })
const grotesk = League_Spartan({ subsets: ['latin'], variable: '--font-league-spartan' })
const serif = DM_Serif_Display({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-dm-serif-display',
})

export const metadata: Metadata = {
  title: 'Sandeep Sinha — Software Engineer',
  description: 'From nothing to code to system to build to deploy to live.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${mono.variable} ${grotesk.variable} ${serif.variable}`}>
      {/*
        No background on <body>: negative z-index descendants paint BEFORE an
        element's own background, so an opaque body would cover the chapter
        wash entirely. <html> carries the ground colour instead.
      */}
      <body className="text-ramp-6 antialiased">
        {children}
        <div className="grain" aria-hidden="true" />
      </body>
    </html>
  )
}
