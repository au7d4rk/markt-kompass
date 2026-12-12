import { changeClass, formatKurs, formatNumber, formatPct } from "../format"
import { feeHint, ziel1 } from "../logic/market"
import type { Asset } from "../types"

export function OrderBox({ asset }: { asset: Asset }) {
  const limit = asset.limit_kauf_eur
  const target = ziel1(asset)

  return (
    <div className="order">
      {!asset.bitpanda_kaufbar && (
        <p className="order-unavailable">
          Derzeit nicht auf Bitpanda kaufbar
          {asset.nicht_kaufbar_grund ? ` – ${asset.nicht_kaufbar_grund}` : ""}.
        </p>
      )}
      <div className="order-row">
        <div>
          <div className="kicker">Limit-Kauf</div>
          <div className="order-price">{limit != null ? formatKurs(limit) : "–"}</div>
        </div>
        {asset.limit_abstand_pct != null && (
          <div className={`order-side ${changeClass(asset.limit_abstand_pct)}`}>
            {formatPct(asset.limit_abstand_pct)} zum Kurs
          </div>
        )}
      </div>
      {asset.kaufzone_text && <p className="order-note">{asset.kaufzone_text}</p>}
      {asset.bitpanda_kaufbar && <p className="fee">{feeHint(asset)}</p>}

      {asset.ist_btc_oder_gold ? (
        <div className="nostop">
          <strong>Kein Stop – Nachkaufzonen</strong>
          {asset.nachkaufzonen_eur.length === 0 ? (
            <p>Keine Nachkaufzone hinterlegt.</p>
          ) : (
            <ul>
              {asset.nachkaufzonen_eur.map((zone) => (
                <li key={zone.label}>
                  <span>{zone.label}</span>
                  <b>{formatKurs(zone.kurs_eur)}</b>
                  <span className="down">{formatPct(zone.abstand_pct)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="order-split">
          <div>
            <div className="kicker">Stop</div>
            <div className="order-price sm">{asset.stop_eur != null ? formatKurs(asset.stop_eur) : "–"}</div>
            <div className="muted">
              {asset.stop_abstand_pct != null
                ? `${formatPct(asset.stop_abstand_pct)} zum Kurs`
                : "Kein Stop hinterlegt"}
            </div>
          </div>
          <div>
            <div className="kicker">Trailing-Stop</div>
            <div className="order-price sm">
              {asset.trailing_stop_eur != null ? formatKurs(asset.trailing_stop_eur) : "–"}
            </div>
            <div className="muted">
              {asset.trailing_abstand_pct != null
                ? `${formatPct(asset.trailing_abstand_pct)} zum Kurs`
                : "kein nachziehender Stop"}
            </div>
          </div>
        </div>
      )}

      <div className="ziel-line">
        {target ? (
          <>
            <span>Ziel 1</span>
            <strong>{formatKurs(target.kurs_eur)}</strong>
            <span className={changeClass(target.abstand_pct)}>{formatPct(target.abstand_pct)}</span>
            <span>{target.crv != null ? `CRV ${formatNumber(target.crv, 1, 1)}` : "CRV –"}</span>
          </>
        ) : (
          <span>Kein Kursziel hinterlegt</span>
        )}
      </div>
    </div>
  )
}
