import { useEffect, useRef, useState } from 'react'
import type { Result, WordResult } from '../core/transcribe.ts'

interface Props {
  results: Result[]
  showEnglish: boolean
  onChoose: (key: string, choice: number) => void
}

interface Picker {
  word: WordResult
  left: number
  top: number
}

const hint = (w: WordResult): string | undefined =>
  w.status === 'missing'
    ? `“${w.text}” isn’t in the dictionary`
    : w.status === 'guess'
      ? `“${w.text}” isn’t in the dictionary: this is a computer guess`
      : w.variants.length > 1 && !w.weak
      ? `${w.variants.length} pronunciations: click to choose`
      : undefined

/** One word of IPA, styled by status; words with variants open the picker. */
function Word({ word, onPick }: { word: WordResult; onPick: (w: WordResult, el: HTMLElement) => void }) {
  if (word.status === 'missing') {
    return <span className="w w-missing" title={hint(word)}>{word.text}</span>
  }
  if (word.status === 'guess') {
    return <span className="w w-guess" title={hint(word)}>{word.ipa}</span>
  }
  if (word.variants.length > 1 && !word.weak) {
    return (
      <button type="button" className="w w-variant" title={hint(word)} onClick={(e) => onPick(word, e.currentTarget)}>
        {word.ipa}
      </button>
    )
  }
  return <span className="w">{word.ipa}</span>
}

export function Output({ results, showEnglish, onChoose }: Props) {
  const [picker, setPicker] = useState<Picker | null>(null)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!picker) return
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return
      if (e instanceof MouseEvent && (e.target as HTMLElement).closest('.picker, .w-variant')) return
      setPicker(null)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [picker])

  const openPicker = (word: WordResult, el: HTMLElement) => {
    const box = boxRef.current!.getBoundingClientRect()
    const rect = el.getBoundingClientRect()
    setPicker({ word, left: rect.left - box.left, top: rect.bottom - box.top + 6 })
  }

  const body = showEnglish ? (
    <div className="ipa ipa-interlinear">
      {results.map((r, i) => {
        if (r.kind === 'gap') {
          return r.text.includes('\n') ? <span key={i} className="line-break" /> : null
        }
        const next = results[i + 1]
        const tail = next?.kind === 'gap' ? next.text.replace(/\s/g, '') : ''
        return (
          <span key={i} className="pair">
            <span className="pair-en">{r.text}</span>
            <span className="pair-ipa">
              <Word word={r} onPick={openPicker} />
              {tail}
            </span>
          </span>
        )
      })}
    </div>
  ) : (
    <p className="ipa">
      {results.map((r, i) => (r.kind === 'gap' ? r.ipa : <Word key={i} word={r} onPick={openPicker} />))}
    </p>
  )

  return (
    <div className="output" ref={boxRef} aria-live="polite">
      {body}
      {picker && (
        <div className="picker" role="dialog" aria-label={`Pronunciations of ${picker.word.text}`} style={{ left: picker.left, top: picker.top }}>
          <p className="picker-title">“{picker.word.text}” has {picker.word.variants.length} pronunciations</p>
          {picker.word.variants.map((v, i) => (
            <button
              key={v}
              type="button"
              className="picker-option"
              aria-pressed={i === picker.word.choice}
              autoFocus={i === picker.word.choice}
              onClick={() => {
                onChoose(picker.word.key, i)
                setPicker(null)
              }}
            >
              {v}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
