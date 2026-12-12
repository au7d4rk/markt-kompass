import { DecimalField } from "./DecimalField"
import { BehaviorBox } from "./BehaviorBox"
import type { Asset, SavedPosition } from "../types"

type PositionEditorProps = {
  asset: Asset
  position: SavedPosition | undefined
  onToggle: (on: boolean) => void
  onKaufkurs: (value: number | null) => void
  onBetrag: (value: number | null) => void
  onStueck: (value: number | null) => void
}

export function PositionEditor({ asset, position, onToggle, onKaufkurs, onBetrag, onStueck }: PositionEditorProps) {
  const on = Boolean(position)
  return (
    <div className="position">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        className={on ? "switch on" : "switch"}
        onClick={() => onToggle(!on)}
      >
        <span className="switch-ui" aria-hidden="true">
          <span />
        </span>
        Ich bin schon drin
      </button>
      {position && (
        <>
          <div className="position-fields">
            <DecimalField
              label="Kaufkurs (€)"
              value={position.kaufkurs}
              onChange={onKaufkurs}
              placeholder="z. B. 120,50"
            />
            <DecimalField
              label="Investierter Betrag (€)"
              value={position.betrag}
              onChange={onBetrag}
              placeholder="z. B. 200"
            />
            <DecimalField label="Stückzahl" value={position.stueck} onChange={onStueck} placeholder="oder Stück" />
          </div>
          <BehaviorBox asset={asset} position={position} />
        </>
      )}
    </div>
  )
}
