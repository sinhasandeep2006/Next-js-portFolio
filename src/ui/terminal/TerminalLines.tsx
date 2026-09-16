import type { Line } from './runtime'

const KIND_COLOUR: Record<Line['kind'], string> = {
  cmd: 'var(--color-ramp-8)',
  out: 'var(--color-ramp-5)',
  ok: 'var(--color-accent-mint)',
  fail: 'var(--color-accent-magenta)',
  progress: 'var(--color-ramp-6)',
}

/** Renders runner output: coloured by kind, with inline progress bars. */
export function TerminalLines({ lines, cursor }: { lines: Line[]; cursor: boolean }) {
  return (
    <>
      {lines.map((line, i) => (
        <p
          key={`${i}-${line.text}`}
          style={{ color: KIND_COLOUR[line.kind] }}
          className="whitespace-pre-wrap"
        >
          {line.kind === 'ok' && '✓ '}
          {line.kind === 'fail' && '✕ '}
          {line.text}
          {line.kind === 'progress' && (
            <span className="ml-3 inline-flex items-center gap-2 align-middle">
              <span className="inline-block h-1 w-28 bg-ramp-2 sm:w-40">
                <span
                  className="block h-full"
                  style={{
                    width: `${Math.round((line.pct ?? 0) * 100)}%`,
                    background: 'var(--tint-b)',
                  }}
                />
              </span>
              {Math.round((line.pct ?? 0) * 100)}%
            </span>
          )}
        </p>
      ))}
      {cursor && (
        <span className="inline-block h-[1.1em] w-[0.55em] translate-y-[0.15em] animate-[breathe_1.1s_steps(2,end)_infinite] bg-ramp-7" />
      )}
    </>
  )
}
