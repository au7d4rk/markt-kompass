import { useCallback, useEffect, useState } from "react"
import type { PositionMap, SavedPosition } from "./types"

const STORAGE_KEY = "markt-kompass-positionen-v1"

function clean(value: number | null): number | null {
  if (value == null || !Number.isFinite(value) || value <= 0) return null
  return value
}

function cleanEntry(value: unknown): SavedPosition | null {
  if (!value || typeof value !== "object") return null
  const entry = value as Partial<SavedPosition>
  const kaufkurs = clean(typeof entry.kaufkurs === "number" ? entry.kaufkurs : null)
  const betrag = clean(typeof entry.betrag === "number" ? entry.betrag : null)
  const stueck = clean(typeof entry.stueck === "number" ? entry.stueck : null)
  if (kaufkurs == null && betrag == null && stueck == null) {
    return { kaufkurs: null, betrag: null, stueck: null }
  }
  return { kaufkurs, betrag, stueck }
}

export function sanitizePositions(raw: unknown): PositionMap | null {
  if (!raw || typeof raw !== "object") return null
  const record = raw as Record<string, unknown>
  const source =
    record.positionen && typeof record.positionen === "object"
      ? (record.positionen as Record<string, unknown>)
      : record
  const next: PositionMap = {}
  for (const [ticker, value] of Object.entries(source)) {
    if (!/^[A-Za-z0-9.^=_-]{1,32}$/.test(ticker)) continue
    if (ticker === "version" || ticker === "app" || ticker === "exportiert_am") continue
    const entry = cleanEntry(value)
    if (entry) next[ticker] = entry
  }
  return next
}

export function readPositions(): PositionMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    return sanitizePositions(JSON.parse(raw)) ?? {}
  } catch {
    return {}
  }
}

export function writePositions(positions: PositionMap) {
  const payload = {
    version: 1,
    app: "markt-kompass",
    positionen: positions,
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
}

export function exportPayload(positions: PositionMap): string {
  return JSON.stringify(
    {
      version: 1,
      app: "markt-kompass",
      exportiert_am: new Date().toISOString(),
      positionen: positions,
    },
    null,
    2,
  )
}

export function usePositions() {
  const [positions, setPositions] = useState<PositionMap>(() => readPositions())

  useEffect(() => {
    writePositions(positions)
  }, [positions])

  const toggle = useCallback((ticker: string, on: boolean) => {
    setPositions((prev) => {
      if (!on) {
        if (!prev[ticker]) return prev
        const next = { ...prev }
        delete next[ticker]
        return next
      }
      if (prev[ticker]) return prev
      return { ...prev, [ticker]: { kaufkurs: null, betrag: null, stueck: null } }
    })
  }, [])

  const setKaufkurs = useCallback((ticker: string, kaufkurs: number | null) => {
    setPositions((prev) => {
      const current = prev[ticker]
      if (!current) return prev
      const kurs = clean(kaufkurs)
      let betrag = current.betrag
      let stueck = current.stueck
      if (kurs && betrag) stueck = betrag / kurs
      else if (kurs && stueck) betrag = stueck * kurs
      return { ...prev, [ticker]: { kaufkurs: kurs, betrag, stueck } }
    })
  }, [])

  const setBetrag = useCallback((ticker: string, betrag: number | null) => {
    setPositions((prev) => {
      const current = prev[ticker]
      if (!current) return prev
      const amount = clean(betrag)
      const stueck = amount != null && current.kaufkurs ? amount / current.kaufkurs : current.stueck
      return { ...prev, [ticker]: { ...current, betrag: amount, stueck } }
    })
  }, [])

  const setStueck = useCallback((ticker: string, stueck: number | null) => {
    setPositions((prev) => {
      const current = prev[ticker]
      if (!current) return prev
      const qty = clean(stueck)
      const betrag = qty != null && current.kaufkurs ? qty * current.kaufkurs : current.betrag
      return { ...prev, [ticker]: { ...current, stueck: qty, betrag } }
    })
  }, [])

  const replaceAll = useCallback((next: PositionMap) => {
    setPositions(next)
  }, [])

  return { positions, toggle, setKaufkurs, setBetrag, setStueck, replaceAll }
}
