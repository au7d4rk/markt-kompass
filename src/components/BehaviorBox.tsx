import { changeClass, formatMoneySigned, formatPct } from "../format"
import { verhalten } from "../logic/market"
import type { Asset, SavedPosition } from "../types"

export function BehaviorBox({ asset, position }: { asset: Asset; position: SavedPosition }) {
  const view = verhalten(asset, position)
  return (
    <div className={`behavior ton-${view.ton}`} aria-live="polite">
      <div className="behavior-top">
        <strong>{view.kicker}</strong>
        {view.pnlPct != null && <span className={changeClass(view.pnlPct)}>{formatPct(view.pnlPct)}</span>}
      </div>
      <p>{view.text}</p>
      {view.pnlEur != null && <p className="behavior-eur">{formatMoneySigned(view.pnlEur)} gegen den Kaufkurs</p>}
    </div>
  )
}
