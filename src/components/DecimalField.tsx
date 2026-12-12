import { useEffect, useRef, useState } from "react"
import { formatEditable, parseDeNumber } from "../format"

type DecimalFieldProps = {
  label: string
  value: number | null
  onChange: (value: number | null) => void
  placeholder?: string
}

export function DecimalField({ label, value, onChange, placeholder }: DecimalFieldProps) {
  const [text, setText] = useState(() => (value == null ? "" : formatEditable(value)))
  const focused = useRef(false)

  useEffect(() => {
    if (focused.current) return
    setText(value == null ? "" : formatEditable(value))
  }, [value])

  return (
    <label className="field">
      <span>{label}</span>
      <input
        inputMode="decimal"
        autoComplete="off"
        placeholder={placeholder}
        value={text}
        onFocus={() => {
          focused.current = true
        }}
        onBlur={() => {
          focused.current = false
          const parsed = parseDeNumber(text)
          onChange(parsed)
          setText(parsed == null ? "" : formatEditable(parsed))
        }}
        onChange={(event) => {
          const next = event.target.value
          setText(next)
          if (!next.trim()) {
            onChange(null)
            return
          }
          if (next.endsWith(",") || next.endsWith(".")) return
          const parsed = parseDeNumber(next)
          if (parsed != null) onChange(parsed)
        }}
      />
    </label>
  )
}
