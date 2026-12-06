import { LenisProvider } from '@/scroll/LenisProvider'
import { IdentityCanvas } from '@/three/identity/IdentityCanvas'
import { ChapterIndicator } from '@/ui/ChapterIndicator'
import { ChapterTint } from '@/ui/ChapterTint'
import { SiteHeader } from '@/ui/SiteHeader'
import { Acts } from '@/acts'
import { Loader } from '@/ui/loader/Loader'
import { EasterEggs } from '@/ui/eggs/EasterEggs'

export default function Page() {
  return (
    <LenisProvider>
      <Loader />
      <ChapterTint />
      <SiteHeader />
      <IdentityCanvas />
      <main className="relative z-10">
        <Acts />
      </main>
      <ChapterIndicator />
      <EasterEggs />
    </LenisProvider>
  )
}
