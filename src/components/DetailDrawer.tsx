import { useEffect, useRef, useState } from "react"
import {
  ampelLabel,
  changeClass,
  einstufungLabel,
  formatKurs,
  formatMoney,
  formatMoneySigned,
  formatNumber,
  formatPct,
  formatQty,
  parseDeNumber,
} from "../format"
import { isKonsensDown, isKonsensUp, rechneEinsatz } from "../logic/market"
import type { Asset, Meta, SavedPosition } from "../types"
import { OrderBox } from "./OrderBox"
import { PositionEditor } from "./PositionEditor"
import { Sparkline } from "./Sparkline"

type DetailDrawerProps = {
  asset: Asset
  meta: Meta
  position: SavedPosition | undefined
  onClose: () => void
  onToggle: (on: boolean) => void
  onKaufkurs: (value: number | null) => void
  onBetrag: (value: number | null) => void
  onStueck: (value: number | null) => void
}

export function DetailDrawer({
  asset,
  meta,
  position,
  onClose,
  onToggle,
  onKaufkurs,
  onBetrag,
  onStueck,
}: DetailDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = panelRef.current
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    node?.querySelector<HTMLElement>("[data-close]")?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose()
        return
      }
      if (event.key !== "Tab" || !node) return
      const items = [...node.querySelectorAll<HTMLElement>("button, input, select, textarea, a")].filter(
        (el) => !el.hasAttribute("disabled"),
      )
      const first = items[0]
      const last = items[items.length - 1]
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener("keydown", onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = previousOverflow
      previous?.focus()
    }
  }, [onClose, asset.ticker])

  const signal = isKonsensUp(asset)
    ? "Signal-Konsens ▲"
    : isKonsensDown(asset)
      ? "Signal-Konsens ▼"
      : "Kein Signal-Konsens"
  const spark = changeClass(asset.r30_pct)

  return (
    <div className="drawer-root">
      <button type="button" className="backdrop" aria-label="Schließen" onClick={onClose} />
      <div
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        ref={panelRef}
        data-testid="drawer"
      >
        <header className="drawer-head">
          <div>
            <p className="kicker">
              {einstufungLabel(asset.einstufung)} · {asset.gruppe_label}
            </p>
            <h2 id="drawer-title">{asset.kurz}</h2>
            {asset.name !== asset.kurz && <p className="card-sub">{asset.name}</p>}
          </div>
          <button type="button" className="btn" data-close onClick={onClose}>
            Schließen
          </button>
        </header>

        <div className="drawer-body">
          <div className="price-row">
            <div>
              <div className="kicker">Kurs in Euro</div>
              <div className="price">{formatKurs(asset.kurs_eur)}</div>
              <p className="muted">Schlusskurs {asset.kurs_datum}</p>
            </div>
            <Sparkline values={asset.spark30} tone={spark === "flat" ? "flat" : spark} />
          </div>

          <dl className="facts">
            <Fact label="1 Tag" value={asset.r1_pct == null ? "–" : formatPct(asset.r1_pct)} tone={changeClass(asset.r1_pct)} />
            <Fact label="5 Tage" value={asset.r5_pct == null ? "–" : formatPct(asset.r5_pct)} tone={changeClass(asset.r5_pct)} />
            <Fact label="30 Tage" value={asset.r30_pct == null ? "–" : formatPct(asset.r30_pct)} tone={changeClass(asset.r30_pct)} />
            <Fact label="Ampel" value={`${ampelLabel(asset.ampel)} · ${asset.ampel_score}/8`} />
            <Fact label="Signal" value={signal} />
            <Fact
              label="Gesamtnote"
              value={asset.gesamtnote == null ? "–" : String(asset.gesamtnote)}
            />
            <Fact label="Relativer Rang" value={asset.relativer_rang ? String(asset.relativer_rang.rang) : "–"} />
            <Fact label="RSI 14" value={asset.rsi14 == null ? "–" : formatNumber(asset.rsi14, 1, 1)} />
            <Fact label="Tagesschwankung" value={asset.atr_pct == null ? "–" : formatPct(asset.atr_pct).replace("+", "")} />
            <Fact
              label="Abstand zum Hoch"
              value={asset.abstand_hoch_pct == null ? "–" : formatPct(asset.abstand_hoch_pct)}
            />
            {asset.bitpanda_symbol && <Fact label="Bitpanda" value={`${asset.bitpanda_symbol} · ${asset.bitpanda_typ ?? ""}`} />}
            {asset.isin && <Fact label="ISIN" value={asset.isin} />}
            {asset.qualitaet && (
              <Fact label="Qualität" value={`${formatNumber(asset.qualitaet.note, 1, 1)} · ${asset.qualitaet.klasse}`} />
            )}
            {asset.bitpanda_kurs_eur != null && <Fact label="Bitpanda-Referenz" value={formatKurs(asset.bitpanda_kurs_eur)} />}
          </dl>

          {asset.gesamtnote_satz && <p className="reason">{asset.gesamtnote_satz}</p>}
          <p className="reason">{asset.kurz_begruendung}</p>
          <p className="muted">
            Chart: {asset.chart_text || "–"}
            {asset.umfeld_text && asset.umfeld_text !== "–" ? ` · Umfeld: ${asset.umfeld_text}` : ""}
          </p>

          <h3>Bitpanda-Order</h3>
          <OrderBox asset={asset} />

          <h3>Kursziele</h3>
          {asset.ziele_eur.length === 0 ? (
            <p className="muted">Kein Kursziel hinterlegt.</p>
          ) : (
            <ul className="mark-list">
              {asset.ziele_eur.map((ziel) => (
                <li key={ziel.label}>
                  <span>{ziel.label}</span>
                  <b>{formatKurs(ziel.kurs_eur)}</b>
                  <span className={changeClass(ziel.abstand_pct)}>{formatPct(ziel.abstand_pct)}</span>
                  <span>{ziel.crv != null ? `CRV ${formatNumber(ziel.crv, 1, 1)}` : "CRV –"}</span>
                  <span className="muted">{ziel.quelle}</span>
                </li>
              ))}
            </ul>
          )}

          <h3>Nachkaufzonen</h3>
          {asset.nachkaufzonen_eur.length === 0 ? (
            <p className="muted">Keine Nachkaufzone hinterlegt.</p>
          ) : (
            <ul className="mark-list">
              {asset.nachkaufzonen_eur.map((zone) => (
                <li key={zone.label}>
                  <span>{zone.label}</span>
                  <b>{formatKurs(zone.kurs_eur)}</b>
                  <span className="down">{formatPct(zone.abstand_pct)}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="signal-grid">
            <SignalBlock title="Heiß gelaufen" items={asset.heiss_signale} empty="Kein Überhitzungssignal." />
            <SignalBlock title="Ausstiegssignale" items={asset.ausstieg_signale} empty="Kein Ausstiegssignal." />
            <SignalBlock title="Warnsignale" items={asset.warnsignale} empty="Kein Warnsignal." />
          </div>

          <h3>Bitpanda</h3>
          <p className="hint-block">{meta.bitpanda_hinweis}</p>
          {asset.trailing_faktor != null && asset.trailing_stop_eur != null && (
            <p className="muted">Trailing-Stop mit Faktor {formatNumber(asset.trailing_faktor, 1, 0)} zur Tagesschwankung.</p>
          )}

          <h3>Positions- & Risiko-Rechner</h3>
          <RiskCalculator asset={asset} />

          <h3>Bestehende Position</h3>
          <PositionEditor
            asset={asset}
            position={position}
            onToggle={onToggle}
            onKaufkurs={onKaufkurs}
            onBetrag={onBetrag}
            onStueck={onStueck}
          />
        </div>
      </div>
    </div>
  )
}

function Fact({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="fact">
      <dt>{label}</dt>
      <dd className={tone}>{value}</dd>
    </div>
  )
}

function SignalBlock({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <section>
      <h3>{title}</h3>
      {items.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ul className="signals">
          {items.map((item, index) => (
            <li key={`${item}-${index}`}>{item}</li>
          ))}
        </ul>
      )}
    </section>
  )
}

function RiskCalculator({ asset }: { asset: Asset }) {
  const [text, setText] = useState("200")
  const amount = parseDeNumber(text)
  const result = amount != null && amount > 0 ? rechneEinsatz(asset, amount) : null

  return (
    <div className="rechner">
      <label className="field">
        <span>Einsatz (€)</span>
        <input inputMode="decimal" autoComplete="off" value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      {!result && <p className="muted">Einsatz eintragen, um Stückzahl, Risiko und Ziele zu sehen.</p>}
      {result && asset.limit_kauf_eur != null && (
        <div className="rechner-out">
          <p>
            <span>Stück zum Limit {formatKurs(asset.limit_kauf_eur)}</span>
            <b>ca. {formatQty(result.stueck)}</b>
          </p>
          {result.keinStop || result.risikoEur == null ? (
            <p className="nostop inline">
              <strong>Kein Stop</strong>
              <span>
                {asset.ist_btc_oder_gold
                  ? "Risiko ist nicht über einen Stop begrenzt. Nachkauf nur in den Nachkaufzonen."
                  : "Für diesen Wert ist kein Stop hinterlegt."}
              </span>
            </p>
          ) : (
            <p>
              <span>Risiko bis Stop {asset.stop_eur != null ? formatKurs(asset.stop_eur) : ""}</span>
              <b>
                {formatMoney(Math.abs(result.risikoEur))}
                {result.risikoPct != null ? ` · ${formatNumber(Math.abs(result.risikoPct), 1, 1)} %` : ""}
              </b>
            </p>
          )}
          {result.risikoEur != null && result.risikoEur < 0 && (
            <p className="muted">Der Stop liegt über dem Limit-Kauf.</p>
          )}
          {result.ziele.map((ziel) => (
            <p key={ziel.label}>
              <span>
                {ziel.label} {formatKurs(ziel.kurs)} · {formatPct(ziel.plusPct)}
                {ziel.crv != null ? ` · CRV ${formatNumber(ziel.crv, 1, 1)}` : ""}
              </span>
              <b className={changeClass(ziel.plusEur)}>{formatMoneySigned(ziel.plusEur)}</b>
            </p>
          ))}
          {result.ziele.length === 0 && <p className="muted">Kein Kursziel hinterlegt.</p>}
        </div>
      )}
      {amount != null && amount > 0 && asset.limit_kauf_eur == null && (
        <p className="muted">Kein Limit-Preis hinterlegt, die Stückzahl lässt sich nicht rechnen.</p>
      )}
    </div>
  )
}
