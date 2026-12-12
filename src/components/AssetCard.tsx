import { ampelLabel, changeClass, einstufungLabel, formatKurs, formatPct } from "../format"
import { isKonsensDown, isKonsensUp } from "../logic/market"
import type { Asset, SavedPosition, TabId } from "../types"
import { OrderBox } from "./OrderBox"
import { PositionEditor } from "./PositionEditor"
import { Sparkline } from "./Sparkline"

type AssetCardProps = {
  asset: Asset
  tab: TabId
  position: SavedPosition | undefined
  onOpen: () => void
  onToggle: (on: boolean) => void
  onKaufkurs: (value: number | null) => void
  onBetrag: (value: number | null) => void
  onStueck: (value: number | null) => void
}

function signalText(asset: Asset): { label: string; cls: string } {
  if (isKonsensUp(asset)) return { label: "Signal-Konsens ▲", cls: "pill-up" }
  if (isKonsensDown(asset)) return { label: "Signal-Konsens ▼", cls: "pill-down" }
  return { label: "Kein Signal-Konsens", cls: "pill-muted" }
}

export function AssetCard({
  asset,
  tab,
  position,
  onOpen,
  onToggle,
  onKaufkurs,
  onBetrag,
  onStueck,
}: AssetCardProps) {
  const signal = signalText(asset)
  const sparkTone = changeClass(asset.r30_pct)
  const tone = sparkTone === "flat" ? "flat" : sparkTone
  const showStufe = tab === "alle" || tab === "positionen"

  return (
    <article className={`card stufe-${asset.einstufung}`} data-testid="asset-card">
      <header className="card-head">
        <div className="card-titles">
          <h2>{asset.kurz}</h2>
          {asset.name !== asset.kurz && <p className="card-sub">{asset.name}</p>}
          <p className="card-meta">
            <span>{asset.gruppe_label}</span>
            {asset.bitpanda_kaufbar && asset.bitpanda_symbol ? (
              <span>
                {asset.bitpanda_symbol}
                {asset.bitpanda_typ ? ` · ${asset.bitpanda_typ}` : ""}
              </span>
            ) : (
              <span>Nicht auf Bitpanda{asset.bitpanda_typ ? ` · ${asset.bitpanda_typ}` : ""}</span>
            )}
            <span className="ticker">{asset.ticker}</span>
          </p>
        </div>
        <Sparkline values={asset.spark30} tone={tone} />
      </header>

      <div className="price-row">
        <div>
          <div className="kicker">Kurs</div>
          <div className="price">{formatKurs(asset.kurs_eur)}</div>
        </div>
        <div className="changes">
          <span>
            1T <b className={changeClass(asset.r1_pct)}>{asset.r1_pct == null ? "–" : formatPct(asset.r1_pct)}</b>
          </span>
          <span>
            30T <b className={changeClass(asset.r30_pct)}>{asset.r30_pct == null ? "–" : formatPct(asset.r30_pct)}</b>
          </span>
        </div>
      </div>

      <div className="pills">
        {showStufe && <span className={`pill pill-${asset.einstufung}`}>{einstufungLabel(asset.einstufung)}</span>}
        <span className={`pill pill-${asset.ampel}`}>{ampelLabel(asset.ampel)}</span>
        <span className={`pill ${signal.cls}`}>{signal.label}</span>
        <span className="pill pill-note" title={asset.gesamtnote_satz ?? undefined}>
          Note {asset.gesamtnote == null ? "–" : asset.gesamtnote}
          {asset.warnsignale.length > 0 && (
            <span className="warn-mark" title={asset.warnsignale.join(" · ")} aria-label="Warnsignal">
              {" "}
              ⚠
            </span>
          )}
        </span>
      </div>

      <p className="reason">{asset.kurz_begruendung}</p>
      <OrderBox asset={asset} />
      <PositionEditor
        asset={asset}
        position={position}
        onToggle={onToggle}
        onKaufkurs={onKaufkurs}
        onBetrag={onBetrag}
        onStueck={onStueck}
      />
      <div className="card-actions">
        <button type="button" className="btn" onClick={onOpen}>
          Details & Rechner
        </button>
      </div>
    </article>
  )
}
