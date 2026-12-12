import { useRef, useState } from "react"
import { exportPayload, sanitizePositions } from "../storage"
import type { PositionMap } from "../types"

type PositionsBackupProps = {
  positions: PositionMap
  onImport: (positions: PositionMap) => void
}

export function PositionsBackup({ positions, onImport }: PositionsBackupProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)
  const count = Object.keys(positions).length

  function download() {
    const blob = new Blob([exportPayload(positions)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "markt-kompass-positionen.json"
    link.click()
    URL.revokeObjectURL(url)
    setMessage("Sicherung heruntergeladen. Die Datei bleibt auf diesem Gerät.")
  }

  function readFile(file: File | undefined) {
    if (!file) return
    if (file.size > 1_000_000) {
      setMessage("Die Datei ist zu groß.")
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = sanitizePositions(JSON.parse(String(reader.result)))
        if (!parsed) {
          setMessage("Die Datei ist keine Markt-Kompass-Sicherung.")
          return
        }
        onImport(parsed)
        const nextCount = Object.keys(parsed).length
        setMessage(
          nextCount === 1 ? "1 Position übernommen." : `${nextCount} Positionen übernommen.`,
        )
      } catch {
        setMessage("Die Datei ließ sich nicht lesen.")
      }
    }
    reader.readAsText(file)
  }

  return (
    <div className="backup">
      <p>
        {count === 0
          ? "Noch nichts markiert. Auf einer Karte „Ich bin schon drin“ einschalten."
          : count === 1
            ? "1 Position ist nur in diesem Browser gespeichert."
            : `${count} Positionen sind nur in diesem Browser gespeichert.`}
      </p>
      <div className="backup-actions">
        <button type="button" className="btn" onClick={download} disabled={count === 0}>
          JSON exportieren
        </button>
        <button type="button" className="btn" onClick={() => inputRef.current?.click()}>
          JSON importieren
        </button>
        <input
          ref={inputRef}
          className="file-input"
          type="file"
          accept="application/json,.json"
          onChange={(event) => {
            readFile(event.target.files?.[0])
            event.target.value = ""
          }}
        />
      </div>
      <p className="muted">Die Sicherung ersetzt die Markierungen in diesem Browser. Nichts wird hochgeladen.</p>
      {message && <p className="backup-msg">{message}</p>}
    </div>
  )
}
