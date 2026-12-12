import { useMemo, useState } from "react"
import { formatEditable, formatKurs, formatMoney, formatPct, formatQty, parseDeNumber } from "../format"
import { buildSuggestions, isKonsensUp, type SuggestionId } from "../logic/market"
import type { Asset } from "../types"

type ProposalPanelProps = {
  assets: Asset[]
  onOpen: (ticker: string) => void
}

export function ProposalPanel({ assets, onOpen }: ProposalPanelProps) {
  const [open, setOpen] = useState(true)
  const [amount, setAmount] = useState(200)
  const [text, setText] = useState("200")
  const [option, setOption] = useState<SuggestionId>("gestreut")

  const suggestions = useMemo(() => buildSuggestions(assets, amount), [assets, amount])
  const active = suggestions.find((item) => item.id === option) ?? suggestions[0]

  function commit(next: string) {
    setText(next)
    if (!next.trim()) {
      setAmount(0)
      return
    }
    const parsed = parseDeNumber(next)
    if (parsed != null && parsed > 0 && parsed <= 1_000_000) setAmount(parsed)
  }

  function setQuick(value: number) {
    setAmount(value)
    setText(formatEditable(value))
  }

  return (
    <section className="proposal" data-testid="proposal">
      <button type="button" className="proposal-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span>
          <strong>Anlage-Vorschlag</strong>
          <em>
            {formatMoney(amount)}
            {active ? ` · ${active.legs.length} Positionen` : ""}
          </em>
        </span>
        <span className="chevron" aria-hidden="true">
          {open ? "▴" : "▾"}
        </span>
      </button>
      {open && (
        <div className="proposal-body">
          <div className="amount-row">
            <label className="field grow">
              <span>Betrag</span>
              <input
                inputMode="decimal"
                autoComplete="off"
                value={text}
                onChange={(event) => commit(event.target.value)}
              />
            </label>
            <div className="quick" role="group" aria-label="Schnellbeträge">
              {[200, 500, 1000].map((value) => (
                <button
                  key={value}
                  type="button"
                  className={amount === value ? "chip on" : "chip"}
                  onClick={() => setQuick(value)}
                >
                  {formatMoney(value)}
                </button>
              ))}
            </div>
          </div>
          <div className="option-tabs" role="tablist" aria-label="Anlage-Optionen">
            {suggestions.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={item.id === active?.id}
                className={item.id === active?.id ? "option on" : "option"}
                onClick={() => setOption(item.id)}
              >
                {item.title}
              </button>
            ))}
          </div>
          {!(amount > 0) && <p className="empty">Bitte einen Betrag über 0 € eingeben.</p>}
          {amount > 0 && active && (
            <div role="tabpanel">
              <p className="summary">{active.summary}</p>
              {active.legs.length === 0 ? (
                <p className="empty">Für diese Option liegen gerade keine passenden kaufbaren Werte vor.</p>
              ) : (
                <ul className="legs">
                  {active.legs.map((leg) => (
                    <li key={leg.asset.ticker}>
                      <button type="button" className="leg" onClick={() => onOpen(leg.asset.ticker)}>
                        <div className="leg-top">
                          <div>
                            <strong>{leg.asset.kurz}</strong>
                            <span className="card-meta">
                              {leg.asset.gruppe_label}
                              {leg.asset.bitpanda_symbol ? ` · ${leg.asset.bitpanda_symbol}` : ""}
                              {isKonsensUp(leg.asset) ? " · Signal-Konsens ▲" : ""}
                            </span>
                          </div>
                          <div className="leg-money">
                            <b>{formatMoney(leg.euros)}</b>
                            <span>{formatPct(leg.weightPct, 0).replace("+", "")}</span>
                          </div>
                        </div>
                        <p>ca. {formatQty(leg.qty)} Stück</p>
                        <p>
                          {leg.orderKind === "nachkauf" ? "Nachkaufzone" : "Limit-Kauf"} {formatKurs(leg.orderPrice)}
                        </p>
                        <p>{leg.protection}</p>
                        <p className="fee">{leg.hint}</p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {active.legs.length > 0 && (
                <p className="sum-line">
                  Verteilt: {formatMoney(active.legs.reduce((sum, leg) => sum + leg.euros, 0))}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
