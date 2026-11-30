import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronDown, Plus } from 'lucide-react'

export type ComboOption = { value: string; label?: string }

type Props = {
  value: string
  options: ComboOption[]
  placeholder?: string
  required?: boolean
  allowAdd?: boolean
  addLabel?: string
  onChange: (value: string) => void
  onPick?: (value: string) => void
  onAdd?: (value: string) => void | Promise<void>
}

/** Searchable dropdown: pick existing, type new, and add it to the list. */
export default function ComboField({
  value,
  options,
  placeholder = 'Type or select…',
  required,
  allowAdd = true,
  addLabel = 'Add to list',
  onChange,
  onPick,
  onAdd
}: Props) {
  const reactId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState(value)
  const [highlight, setHighlight] = useState(0)

  useEffect(() => { setQuery(value) }, [value])

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((o) =>
      o.value.toLowerCase().includes(q) || (o.label ?? '').toLowerCase().includes(q)
    )
  }, [options, query])

  const exactExists = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return options.some((o) => o.value.toLowerCase() === q || (o.label ?? '').toLowerCase() === q)
  }, [options, query])

  const canAdd = allowAdd && query.trim().length > 0 && !exactExists

  const choose = (next: string, fromAdd = false) => {
    const cleaned = next.trim()
    if (!cleaned) return
    onChange(cleaned)
    setQuery(cleaned)
    setOpen(false)
    if (fromAdd) void onAdd?.(cleaned)
    else onPick?.(cleaned)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true)
      return
    }
    if (e.key === 'Escape') {
      setOpen(false)
      return
    }
    const total = filtered.length + (canAdd ? 1 : 0)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlight((h) => (h + 1) % Math.max(total, 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlight((h) => (h - 1 + Math.max(total, 1)) % Math.max(total, 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (canAdd && highlight === filtered.length) choose(query, true)
      else if (filtered[highlight]) choose(filtered[highlight].value)
      else if (canAdd) choose(query, true)
      else if (query.trim()) choose(query)
    }
  }

  return (
    <div className={`combo-field ${open ? 'open' : ''}`} ref={rootRef}>
      <div className="combo-input-wrap">
        <input
          id={reactId}
          value={query}
          required={required}
          placeholder={placeholder}
          autoComplete="off"
          onFocus={() => { setOpen(true); setHighlight(0) }}
          onChange={(e) => {
            setQuery(e.target.value)
            onChange(e.target.value)
            setOpen(true)
            setHighlight(0)
          }}
          onKeyDown={onKeyDown}
        />
        <button type="button" className="combo-caret" tabIndex={-1} onClick={() => setOpen((v) => !v)} aria-label="Open list">
          <ChevronDown size={16} />
        </button>
      </div>
      {open && (
        <div className="combo-menu" role="listbox">
          {filtered.map((o, idx) => (
            <button
              type="button"
              key={`${o.value}-${o.label ?? ''}`}
              className={`combo-option ${idx === highlight ? 'active' : ''}`}
              onMouseEnter={() => setHighlight(idx)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(o.value)}
            >
              <span>{o.label ?? o.value}</span>
              {o.label && o.label !== o.value && <small>{o.value}</small>}
            </button>
          ))}
          {filtered.length === 0 && !canAdd && (
            <div className="combo-empty">No matches. Type a new value to add.</div>
          )}
          {canAdd && (
            <button
              type="button"
              className={`combo-option combo-add ${highlight === filtered.length ? 'active' : ''}`}
              onMouseEnter={() => setHighlight(filtered.length)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(query, true)}
            >
              <Plus size={14} />
              <span>{addLabel}: <b>{query.trim()}</b></span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
