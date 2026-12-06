'use client'
import { useEffect, useRef, useState } from 'react'
import { experience, identity, links, projects, scripts, stack } from '@/content/content'
import { lockScroll, scrollToId } from '@/scroll/LenisProvider'
import { getActProgress, useScrollStore } from '@/scroll/store'
import { pushKey } from './triggers'

type Line = { text: string; kind?: 'cmd' | 'ok' | 'fail' | 'warn' }

const KIND = { cmd: 'text-ramp-8', ok: 'text-[#4ade80]', fail: 'font-bold text-[#f87171]', warn: 'text-[var(--tint-b)]' }
const NOISE = [
  'resolving dependency tree', 'fetching layer sha256:', 'compiling module', 'linking chunk',
  'warming cache shard', 'spawning worker', 'pulling image', 'indexing embeddings', 'rebalancing pods',
]
const hex = () => Math.random().toString(16).slice(2, 10)
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Once per page load: a refresh replays everything. */
const seen = new Set<string>()
function firstTime(key: string) {
  if (seen.has(key)) return false
  seen.add(key)
  return true
}

/**
 * Hidden extras: chaos deploy (type "deploy"), self-destruct (type "sudo rm -rf /"),
 * a classified file (click the name 5×), and a drop-down terminal (~).
 *
 * They also run on their own: the chaos deploy stands in for the deploy act, and
 * the other three fire in random order whenever the visitor pauses scrolling.
 * Each fires at most once per page load, never under reduced motion, and Esc ends anything.
 */
export function EasterEggs() {
  const [chaos, setChaos] = useState<{ lines: Line[]; big: null | 'panic' | 'online'; hot: boolean } | null>(null)
  const [dossier, setDossier] = useState<string | null>(null)
  const [term, setTerm] = useState(false)
  const [termLines, setTermLines] = useState<Line[]>([{ text: "sandeep's portfolio shell — type 'help'" }])
  const [toast, setToast] = useState<string | null>(null)

  const busy = useRef(false)
  const termOn = useRef(false)
  const dossierOn = useRef(false)
  const demo = useRef(false)
  const touched = useRef(false)
  const abort = useRef(false)
  const input = useRef<HTMLInputElement>(null)
  const termOut = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const toastT = useRef<ReturnType<typeof setTimeout>>(undefined)

  const say = (msg: string, ms = 2600) => {
    setToast(msg)
    clearTimeout(toastT.current)
    toastT.current = setTimeout(() => setToast(null), ms)
  }

  /* ---------- 1. chaos deploy ---------- */
  const runChaos = async () => {
    if (busy.current) return
    busy.current = true
    abort.current = false
    lockScroll(true)
    let lines: Line[] = []
    let big: null | 'panic' | 'online' = null
    let hot = false
    const push = (text: string, kind?: Line['kind']) => {
      lines = [...lines, { text, kind }].slice(-40)
      setChaos({ lines, big, hot })
    }
    const burst = async (n: number, ms: number) => {
      for (let i = 0; i < n && !abort.current; i++) {
        push(`  ${NOISE[(Math.random() * NOISE.length) | 0]} ${hex()} … ok`)
        await sleep(ms)
      }
    }
    const bar = async (label: string, ms: number) => {
      for (let i = 0; i <= 20 && !abort.current; i++) {
        lines = [...lines.slice(0, i ? -1 : undefined), { text: `${label} [${'▓'.repeat(i)}${'░'.repeat(20 - i)}] ${i * 5}%`, kind: 'warn' }]
        setChaos({ lines, big, hot })
        await sleep(ms / 20)
      }
    }
    const steps: (() => Promise<unknown>)[] = [
      async () => { push('$ deploy sandeep-sinha --prod --yolo', 'cmd'); await sleep(400) },
      () => burst(16, 35),
      () => bar('Building', 1100),
      async () => { push('$ docker compose up -d', 'cmd'); await burst(8, 30) },
      async () => { push('WARN  coffee levels critical (3%)', 'warn'); await sleep(500) },
      async () => {
        hot = true; big = 'panic'
        push('✗ KERNEL PANIC — coffee.service not found', 'fail')
        for (let i = 0; i < 12 && !abort.current; i++) { push(`  at runtime.panic (0x${hex()})`, 'fail'); await sleep(70) }
        await sleep(900)
      },
      async () => {
        hot = false; big = null
        push('$ sudo systemctl start coffee', 'cmd'); await sleep(500)
        push('☕ brewing… done', 'ok'); await sleep(300)
        push('$ deploy sandeep-sinha --prod --retry', 'cmd')
      },
      () => burst(10, 25),
      () => bar('Deploying', 900),
      async () => {
        push('✓ DEPLOYMENT SUCCESSFUL', 'ok'); push('✓ HEALTH CHECK PASSED', 'ok')
        big = 'online'; setChaos({ lines, big, hot })
        await sleep(1800)
      },
    ]
    for (const s of steps) { if (abort.current) break; await s() }
    setChaos(null)
    lockScroll(false)
    busy.current = false
  }

  /* ---------- 2. sudo rm -rf / ---------- */
  const runRmrf = async () => {
    if (busy.current) return
    busy.current = true
    lockScroll(true)
    say('$ sudo rm -rf / — deleting portfolio…', 2200)
    const all = [...document.querySelectorAll<HTMLElement>('header, main h1, main h2, main h3, main p, main li, main img, main canvas')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0 })
    // Move only outermost pieces, so nested ones don't fall twice as far.
    const els = all.filter((el) => !all.some((o) => o !== el && o.contains(el)))
    // `translate`/`rotate` compose with the acts' own inline transforms instead of replacing them.
    const saved = els.map((el) => el.style.transition)
    els.forEach((el, i) => {
      el.style.transition = `translate 1.1s cubic-bezier(.55,0,.9,.4) ${i * 70}ms, rotate 1.1s ${i * 70}ms`
      el.style.translate = `0 ${innerHeight * 1.3}px`
      el.style.rotate = `${(Math.random() * 60 - 30) | 0}deg`
    })
    await sleep(1700 + els.length * 70)
    say('$ restore --from backup.tar.gz', 1800)
    await sleep(1300)
    els.forEach((el, i) => {
      el.style.transition = `translate .9s ease-out ${i * 40}ms, rotate .9s ${i * 40}ms`
      el.style.translate = ''
      el.style.rotate = ''
    })
    await sleep(900 + els.length * 40)
    els.forEach((el, i) => (el.style.transition = saved[i]))
    say('✓ restored. nice try 😏')
    lockScroll(false)
    busy.current = false
  }

  /* ---------- 4. classified file ---------- */
  const openDossier = async (auto = false) => {
    if (busy.current) return
    busy.current = true
    abort.current = false
    lockScroll(true)
    const file = [
      `SUBJECT ......... ${identity.name}`,
      `CLASS ........... ${identity.role}`,
      `CLEARANCE ....... ${experience[0].role} @ ${experience[0].company}`,
      'KNOWN FOR ....... replacing a paid APM tool',
      'STATUS .......... deploying things on purpose',
      'COFFEE LEVEL .... ██████░░░░ 62%',
      'BUGS SQUASHED ... classified',
      'RECOMMENDATION .. HIRE IMMEDIATELY',
    ].join('\n')
    dossierOn.current = true
    setDossier('')
    setTimeout(() => closeBtn.current?.focus())
    // Typed by elapsed time, not per-char timers: a busy main thread (3D scene,
    // slow phone) then drops frames instead of stretching the file to a minute.
    const t0 = performance.now()
    for (let n = 0; n < file.length && !abort.current; await sleep(30)) {
      n = Math.min(file.length, Math.floor((performance.now() - t0) / 15))
      setDossier(file.slice(0, n))
    }
    // Uninvited, it shouldn't hold the page hostage: it files itself away.
    if (auto && !abort.current) {
      await sleep(4000)
      if (dossierOn.current) closeDossier()
    }
  }
  const closeDossier = () => {
    abort.current = true
    dossierOn.current = false
    setDossier(null)
    lockScroll(false)
    busy.current = false
  }

  /* ---------- 5. terminal ---------- */
  const print = (...ls: Line[]) => setTermLines((t) => [...t, ...ls])
  const openTerm = (on: boolean) => {
    termOn.current = on
    setTerm(on)
  }
  // After render: the input is `inert` until `term` flips, so it can't take focus any earlier.
  // The self-running demo doesn't grab focus (on phones that would pop the keyboard).
  useEffect(() => {
    if (term && !demo.current) input.current?.focus({ preventScroll: true })
    else if (!term) input.current?.blur()
  }, [term])
  /** The terminal opens itself, types a couple of commands, then closes unless the visitor takes over. */
  const demoTerm = async () => {
    demo.current = true
    touched.current = false
    openTerm(true)
    await sleep(700)
    for (const cmd of ['whoami', 'experience']) {
      for (const ch of cmd) {
        if (touched.current || !termOn.current) return void (demo.current = false)
        input.current!.value += ch
        await sleep(70)
      }
      await sleep(250)
      input.current!.value = ''
      run(cmd)
      await sleep(1400)
    }
    print({ text: "…all yours. press ~ anytime, or click here and type 'help'.", kind: 'warn' })
    demo.current = false
    await sleep(5000)
    if (!touched.current && termOn.current) openTerm(false)
  }
  const run = (raw: string) => {
    const cmd = raw.trim().toLowerCase()
    print({ text: `$ ${raw}`, kind: 'cmd' })
    const out: Record<string, () => void> = {
      help: () => print(...Object.entries(scripts.eggCommands).map(([k, v]) => ({ text: `${k.padEnd(14)} ${v.description}` }))),
      whoami: () => print({ text: `${identity.name.toLowerCase()} — ${identity.role.toLowerCase()}. ${experience[0].role} @ ${experience[0].company}.` }),
      experience: () => print(...experience.map((e) => ({ text: `${e.n}  ${e.company.padEnd(18)} ${e.role.padEnd(20)} ${e.duration}` }))),
      projects: () => print(...projects.map((p) => ({ text: `${p.n}  ${p.name}` }))),
      stack: () => print({ text: stack.join(' · ') }),
      github: () => { print({ text: 'opening github…', kind: 'ok' }); window.open(links.github, '_blank', 'noopener') },
      contact: () => { openTerm(false); scrollToId('contact') },
      hire: () => { print({ text: 'excellent choice. opening mail…', kind: 'ok' }); location.href = links.email },
      deploy: () => { openTerm(false); runChaos() },
      'sudo rm -rf /': () => { openTerm(false); runRmrf() },
      clear: () => setTermLines([]),
      exit: () => openTerm(false),
    }
    if (!cmd) return
    ;(out[cmd] ?? (() => print({ text: cmd.startsWith('sudo') ? 'nice try. this incident will be reported.' : `command not found: ${cmd}. try 'help'`, kind: 'fail' })))()
  }
  useEffect(() => { termOut.current?.scrollTo(0, termOut.current.scrollHeight) }, [termLines])

  /* ---------- triggers ---------- */
  useEffect(() => {
    let buf = ''
    let clicks = 0
    let clickT: ReturnType<typeof setTimeout>
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        abort.current = true
        if (dossierOn.current) closeDossier()
        if (termOn.current) openTerm(false)
        return
      }
      const t = e.target as HTMLElement
      const ours = t === input.current
      if (e.key === '`' || e.key === '~') { e.preventDefault(); openTerm(!termOn.current); return }
      if (ours || e.ctrlKey || e.metaKey || e.altKey || t.closest('input, textarea, [contenteditable]')) return
      const r = pushKey(buf, e.key)
      buf = r.buf
      if (r.hit === 'deploy') runChaos()
      if (r.hit === 'rmrf') runRmrf()
    }
    const onClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('[data-egg="name"]')) return
      clicks++
      clearTimeout(clickT)
      clickT = setTimeout(() => (clicks = 0), 1500)
      if (clicks >= 5) { clicks = 0; openDossier() } else if (clicks >= 2) say(`access attempt ${clicks}/5`, 900)
    }
    addEventListener('keydown', onKey)
    addEventListener('click', onClick)

    // Automatic moments. Skipped entirely under reduced motion.
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const born = Date.now()
    let lastScroll = born
    let lastFx = born
    const unsub = calm ? () => {} : useScrollStore.subscribe(() => {
      lastScroll = Date.now()
      // The deploy act hands its moment to the chaos deploy.
      if (!busy.current && getActProgress('13-deploy') > 0.4 && firstTime('chaos')) { lastFx = Date.now(); runChaos() }
    })
    // The rest fire once each, in random order, only when the visitor pauses scrolling:
    // never mid-scroll, never on the first screen, never back to back.
    const queue = (['rmrf', 'dossier', 'term'] as const).slice().sort(() => Math.random() - 0.5)
    const RUN = { rmrf: runRmrf, dossier: () => openDossier(true), term: demoTerm }
    const tick = calm ? undefined : setInterval(() => {
      const now = Date.now()
      const { scrollY, viewportH } = useScrollStore.getState()
      if (busy.current || termOn.current || scrollY < viewportH) return
      if (now - born < 10_000 || now - lastFx < 10_000 || now - lastScroll < 1000) return
      const next = queue.shift()
      if (!next) return clearInterval(tick)
      if (!firstTime(next)) return
      lastFx = now
      RUN[next]()
    }, 1000)
    return () => {
      removeEventListener('keydown', onKey)
      removeEventListener('click', onClick)
      clearInterval(tick)
      unsub()
    }
    // Handlers read refs and setters only, so binding once is safe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      {/* Touch devices have no keyboard: the terminal gets a button instead. */}
      <button
        type="button"
        onClick={() => openTerm(!termOn.current)}
        aria-label="Open terminal"
        className="fixed bottom-5 left-5 z-50 hidden border border-ramp-3 bg-ramp-0/80 px-3 py-2 font-mono text-[12px] text-ramp-7 pointer-coarse:block"
      >
        &gt;_
      </button>

      <div
        role="status"
        className="pointer-events-none fixed left-1/2 top-6 z-[1100] max-w-[calc(100%-32px)] -translate-x-1/2 border bg-ramp-1 px-4 py-3 text-center font-mono text-[12px] uppercase tracking-[0.15em] text-ramp-8 transition-[translate,opacity] duration-300"
        style={{ borderColor: 'var(--tint-b)', opacity: toast ? 1 : 0, translate: toast ? '0 0' : '0 -1rem' }}
      >
        {toast}
      </div>

      {chaos && (
        <div aria-hidden="true" className={`fixed inset-0 z-[1000] overflow-hidden bg-black font-mono text-[clamp(11px,1.4vw,14px)] text-ramp-6 ${chaos.hot ? 'egg-hot' : ''}`}>
          <div className="egg-log absolute inset-0 flex flex-col justify-end p-6">
            {chaos.lines.map((l, i) => (
              <div key={i} className={`whitespace-pre-wrap break-words leading-relaxed ${l.kind ? KIND[l.kind] : ''}`}>{l.text}</div>
            ))}
          </div>
          {chaos.big && (
            <div className={`absolute inset-0 grid place-items-center text-center font-grotesk text-[clamp(2.2rem,9vw,7rem)] font-bold ${chaos.big === 'panic' ? 'text-[#f87171] [text-shadow:0_0_40px_rgba(248,113,113,.7)]' : 'bg-black/60 text-[#4ade80] [text-shadow:0_0_60px_rgba(74,222,128,.7)]'}`}>
              {chaos.big === 'panic' ? 'KERNEL PANIC' : 'SYSTEM ONLINE'}
            </div>
          )}
          <div className="absolute right-4 top-4 text-[11px] tracking-[0.2em] text-ramp-4">ESC TO SKIP</div>
        </div>
      )}

      {dossier !== null && (
        <div role="dialog" aria-modal="true" aria-label="Classified file" className="fixed inset-0 z-[1000] grid place-items-center bg-black/80 p-4">
          <div className="w-[min(560px,100%)] border border-[#4ade80] bg-[#020a04] p-6 font-mono text-[13px] text-[#4ade80] shadow-[0_0_60px_rgba(74,222,128,.25)]">
            <h2 className="text-2xl tracking-[0.15em]">ACCESS GRANTED</h2>
            <div className="my-3 inline-block -rotate-3 border-2 border-[#f87171] px-2 text-[11px] tracking-[0.2em] text-[#f87171]">TOP SECRET</div>
            <pre className="min-h-[13em] whitespace-pre-wrap font-[inherit] leading-[1.7]">{dossier}</pre>
            <button ref={closeBtn} type="button" onClick={closeDossier} className="mt-4 border border-[#4ade80] px-4 py-2 tracking-[0.15em]">
              [ CLOSE FILE ]
            </button>
          </div>
        </div>
      )}

      <div
        aria-hidden={!term}
        inert={!term}
        className="fixed inset-x-0 top-0 z-[900] flex h-[min(50vh,420px)] flex-col border-b-2 bg-ramp-0/95 font-mono text-[13px] shadow-[0_20px_60px_rgba(0,0,0,.6)] transition-transform duration-300"
        style={{ borderColor: 'var(--tint-b)', transform: term ? 'none' : 'translateY(-105%)' }}
      >
        <div ref={termOut} className="flex-1 overflow-y-auto px-4 pb-1 pt-4 leading-relaxed" data-lenis-prevent>
          {termLines.map((l, i) => (
            <div key={i} className={`whitespace-pre-wrap break-words ${l.kind ? KIND[l.kind] : 'text-ramp-6'}`}>{l.text}</div>
          ))}
        </div>
        <form
          className="flex items-center gap-2 px-4 pb-4 pt-2"
          onSubmit={(e) => { e.preventDefault(); run(input.current!.value); input.current!.value = '' }}
        >
          <label htmlFor="egg-term" className="whitespace-nowrap" style={{ color: 'var(--tint-b)' }}>sandeep@portfolio:~$</label>
          <input id="egg-term" ref={input} onKeyDown={() => (touched.current = true)} onPointerDown={() => (touched.current = true)} autoComplete="off" spellCheck={false} className="min-w-0 flex-1 bg-transparent text-ramp-8 outline-none" style={{ caretColor: 'var(--tint-b)' }} />
        </form>
      </div>
    </>
  )
}
