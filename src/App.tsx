import { useCallback, useEffect, useMemo, useState } from "react"
import { AssetCard } from "./components/AssetCard"
import { DetailDrawer } from "./components/DetailDrawer"
import { PositionsBackup } from "./components/PositionsBackup"
import { ProposalPanel } from "./components/ProposalPanel"
import { loadKompass } from "./data"
import { einstufungLabel, formatSigned } from "./format"
import { isKonsensUp, matchesQuery, sortAssets } from "./logic/market"
import { usePositions } from "./storage"
import type { KompassDaten, SortId, TabId } from "./types"

const TABS: { id: TabId; label: string }[] = [
  { id: "jetzt_interessant", label: "Jetzt interessant" },
  { id: "beobachten", label: "Beobachten" },
  { id: "meiden", label: "Meiden" },
  { id: "alle", label: "Alle" },
  { id: "positionen", label: "Meine Positionen (lokal)" },
]

const SORTS: { id: SortId; label: string }[] = [
  { id: "konsens", label: "Signal-Konsens zuerst" },
  { id: "rang", label: "Relativer Rang" },
  { id: "note", label: "Gesamtnote" },
  { id: "r30", label: "30T-Veränderung" },
  { id: "name", label: "Name" },
]

function phaseArrow(pfeil: string): { mark: string; label: string; cls: string } {
  if (pfeil === "besser") return { mark: "↑", label: "besser als Vorwoche", cls: "up" }
  if (pfeil === "schlechter") return { mark: "↓", label: "schwächer als Vorwoche", cls: "down" }
  return { mark: "→", label: "unverändert zur Vorwoche", cls: "flat" }
}

export function App() {
  const [data, setData] = useState<KompassDaten | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [query, setQuery] = useState("")
  const [gruppe, setGruppe] = useState("")
  const [nurKaufbar, setNurKaufbar] = useState(true)
  const [nurKonsens, setNurKonsens] = useState(false)
  const [tab, setTab] = useState<TabId>("jetzt_interessant")
  const [sort, setSort] = useState<SortId>("konsens")
  const [selected, setSelected] = useState<string | null>(null)
  const { positions, toggle, setKaufkurs, setBetrag, setStueck, replaceAll } = usePositions()

  useEffect(() => {
    const controller = new AbortController()
    fetch(`${import.meta.env.BASE_URL}data.json`, { cache: "no-cache", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status))
        return loadKompass(await response.json())
      })
      .then((next) => {
        setData(next)
        setError(null)
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return
        setError("Die Marktdaten konnten nicht geladen werden.")
      })
    return () => controller.abort()
  }, [attempt])

  const groups = useMemo(() => {
    const map = new Map<string, string>()
    for (const asset of data?.assets ?? []) map.set(asset.gruppe, asset.gruppe_label)
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1], "de"))
  }, [data])

  const visible = useMemo(() => {
    if (!data) return []
    if (tab === "positionen") {
      return sortAssets(
        data.assets.filter((asset) => positions[asset.ticker] && matchesQuery(asset, query)),
        sort,
      )
    }
    return sortAssets(
      data.assets.filter((asset) => {
        if (nurKaufbar && !asset.bitpanda_kaufbar) return false
        if (nurKonsens && !isKonsensUp(asset)) return false
        if (gruppe && asset.gruppe !== gruppe) return false
        if (tab !== "alle" && asset.einstufung !== tab) return false
        return matchesQuery(asset, query)
      }),
      sort,
    )
  }, [data, tab, positions, query, sort, nurKaufbar, nurKonsens, gruppe])

  const orphans = useMemo(() => {
    if (!data) return []
    const known = new Set(data.assets.map((asset) => asset.ticker))
    return Object.keys(positions).filter((ticker) => !known.has(ticker))
  }, [data, positions])

  const selectedAsset = data?.assets.find((asset) => asset.ticker === selected) ?? null
  const closeDrawer = useCallback(() => setSelected(null), [])
  const positionCount = Object.keys(positions).length

  return (
    <div className="page" data-testid="app">
      <a className="skip" href="#inhalt">
        Zum Inhalt
      </a>
      <header className="top">
        <div className="brandbar">
          <div className="brand">
            <CompassMark />
            <div>
              <p className="eyebrow">Marktlage in Euro</p>
              <h1>Markt-Kompass</h1>
            </div>
          </div>
          <p className="stand">{data ? `Datenstand ${data.meta.stand_text}` : "Daten werden geladen"}</p>
        </div>

        {data && (
          <>
            <div className="phase">
              <div className="phase-main">
                <span className={`phase-name ${phaseTone(data.meta.marktphase.score)}`}>{data.meta.marktphase.phase}</span>
                <span className="phase-score">Score {formatSigned(data.meta.marktphase.score, 2)}</span>
                <span className={phaseArrow(data.meta.marktphase.pfeil).cls}>
                  {phaseArrow(data.meta.marktphase.pfeil).mark} {phaseArrow(data.meta.marktphase.pfeil).label}
                </span>
                <span className="muted">Vorwoche {formatSigned(data.meta.marktphase.vor_woche, 2)}</span>
                <ScoreMeter score={data.meta.marktphase.score} />
              </div>
              <p className="phase-satz">{data.meta.marktphase.satz}</p>
            </div>
            <div className="counts" aria-label="Zähler">
              <CountButton
                label="Jetzt interessant"
                value={data.meta.stufen.jetzt_interessant}
                active={tab === "jetzt_interessant"}
                tone="up"
                onClick={() => setTab("jetzt_interessant")}
              />
              <CountButton
                label="Beobachten"
                value={data.meta.stufen.beobachten}
                active={tab === "beobachten"}
                tone="flat"
                onClick={() => setTab("beobachten")}
              />
              <CountButton
                label="Meiden"
                value={data.meta.stufen.meiden}
                active={tab === "meiden"}
                tone="down"
                onClick={() => setTab("meiden")}
              />
            </div>
          </>
        )}
      </header>

      {error && (
        <div className="banner" role="alert">
          <p>{error}</p>
          <button type="button" className="btn" onClick={() => setAttempt((value) => value + 1)}>
            Erneut versuchen
          </button>
        </div>
      )}

      {!data && !error && <p className="loading">Marktdaten werden geladen …</p>}

      {data && (
        <main id="inhalt">
          <section className="filters" aria-label="Filter">
            <label className="field grow">
              <span>Suche</span>
              <input
                type="search"
                placeholder="Name, Ticker, Symbol oder Gruppe"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            {tab !== "positionen" && (
              <label className="field">
                <span>Gruppe</span>
                <select value={gruppe} onChange={(event) => setGruppe(event.target.value)}>
                  <option value="">Alle Gruppen</option>
                  {groups.map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {tab !== "positionen" && (
              <button
                type="button"
                className={nurKaufbar ? "chip on" : "chip"}
                aria-pressed={nurKaufbar}
                onClick={() => setNurKaufbar((value) => !value)}
              >
                Nur auf Bitpanda kaufbar
              </button>
            )}
            {tab !== "positionen" && (
              <button
                type="button"
                className={nurKonsens ? "chip on" : "chip"}
                aria-pressed={nurKonsens}
                onClick={() => setNurKonsens((value) => !value)}
              >
                Nur Signal-Konsens ▲
              </button>
            )}
            <div className="tabs" role="tablist" aria-label="Ansicht">
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  className={tab === item.id ? "tab on" : "tab"}
                  onClick={() => setTab(item.id)}
                >
                  {item.label}
                  {item.id === "positionen" && positionCount > 0 ? ` · ${positionCount}` : ""}
                </button>
              ))}
            </div>
            <label className="field">
              <span>Sortierung</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as SortId)}>
                {SORTS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </section>

          {tab !== "positionen" && <ProposalPanel assets={data.assets} onOpen={setSelected} />}
          {tab === "positionen" && <PositionsBackup positions={positions} onImport={replaceAll} />}

          <p className="result-count">
            {tab === "positionen"
              ? visible.length === 1
                ? "1 markierte Position"
                : `${visible.length} markierte Positionen`
              : `${visible.length} ${visible.length === 1 ? "Wert" : "Werte"}`}
            {data.meta.anzahl_assets ? ` · ${data.meta.anzahl_assets} im Datenstand` : ""}
          </p>

          {tab === "positionen" && orphans.length > 0 && (
            <p className="banner quiet">
              In der Sicherung, aber nicht im aktuellen Datenstand: {orphans.join(", ")}. Sie bleiben in der JSON-Datei
              erhalten.
            </p>
          )}

          {visible.length === 0 ? (
            <p className="empty-block">
              {tab === "positionen"
                ? "Noch keine Position markiert. Schalte auf einer Karte „Ich bin schon drin“ ein."
                : `Keine Werte für ${tab === "alle" ? "diese Filter" : einstufungLabel(tab)} mit den aktuellen Filtern.`}
            </p>
          ) : (
            <div className="grid">
              {visible.map((asset) => (
                <AssetCard
                  key={asset.ticker}
                  asset={asset}
                  tab={tab}
                  position={positions[asset.ticker]}
                  onOpen={() => setSelected(asset.ticker)}
                  onToggle={(on) => toggle(asset.ticker, on)}
                  onKaufkurs={(value) => setKaufkurs(asset.ticker, value)}
                  onBetrag={(value) => setBetrag(asset.ticker, value)}
                  onStueck={(value) => setStueck(asset.ticker, value)}
                />
              ))}
            </div>
          )}

          <footer className="foot">
            <p>Eigene Positionen bleiben in diesem Browser und werden nicht hochgeladen.</p>
            <p>Kurse und Order-Marken in Euro · {data.meta.anzahl_assets} Werte</p>
          </footer>
        </main>
      )}

      {data && selectedAsset && (
        <DetailDrawer
          asset={selectedAsset}
          meta={data.meta}
          position={positions[selectedAsset.ticker]}
          onClose={closeDrawer}
          onToggle={(on) => toggle(selectedAsset.ticker, on)}
          onKaufkurs={(value) => setKaufkurs(selectedAsset.ticker, value)}
          onBetrag={(value) => setBetrag(selectedAsset.ticker, value)}
          onStueck={(value) => setStueck(selectedAsset.ticker, value)}
        />
      )}
    </div>
  )
}

function phaseTone(score: number): string {
  if (score <= -0.25) return "down"
  if (score >= 0.25) return "up"
  return "flat"
}

function ScoreMeter({ score }: { score: number }) {
  const clamped = Math.max(-1, Math.min(1, score))
  const left = ((clamped + 1) / 2) * 100
  return (
    <span className="meter" aria-hidden="true">
      <span className="meter-marker" style={{ left: `${left}%` }} />
    </span>
  )
}

function CountButton({
  label,
  value,
  active,
  tone,
  onClick,
}: {
  label: string
  value: number
  active: boolean
  tone: string
  onClick: () => void
}) {
  return (
    <button type="button" className={active ? `count on tone-${tone}` : `count tone-${tone}`} onClick={onClick}>
      <b>{value}</b>
      <span>{label}</span>
    </button>
  )
}

function CompassMark() {
  return (
    <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M16 6.5 L18.2 16 L16 14.2 L13.8 16 Z" fill="#3cba84" />
      <path d="M16 25.5 L13.8 16 L16 17.8 L18.2 16 Z" fill="#e27878" />
    </svg>
  )
}
