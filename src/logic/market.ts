import { formatKurs, formatMoneySigned, formatPct } from "../format"
import type { Asset, HaltenStatus, SavedPosition, SortId } from "../types"

export type VerhaltenTon = "positiv" | "neutral" | "achtung" | "warnung" | "gold"

export type Verhalten = {
  ton: VerhaltenTon
  kicker: string
  text: string
  pnlPct: number | null
  pnlEur: number | null
}

export type SuggestionId = "gestreut" | "fokus" | "defensiv"

export type SuggestionLeg = {
  asset: Asset
  euros: number
  weightPct: number
  qty: number
  orderPrice: number
  orderKind: "limit" | "nachkauf"
  protection: string
  hint: string
}

export type Suggestion = {
  id: SuggestionId
  title: string
  recommended: boolean
  summary: string
  legs: SuggestionLeg[]
}

export type EinsatzRechnung = {
  stueck: number
  risikoEur: number | null
  risikoPct: number | null
  keinStop: boolean
  ziele: {
    label: string
    kurs: number
    plusEur: number
    plusPct: number
    crv: number | null
    quelle: string
  }[]
}

const STATUS_KICKER: Record<HaltenStatus, string> = {
  halten: "Halten",
  stop_nachziehen: "Stop nachziehen",
  teilgewinn: "Teilgewinn",
  nachkauf_abwarten: "Nachkauf abwarten",
  warnung_pruefen: "Warnung prüfen",
}

export function isKonsensUp(asset: Asset): boolean {
  return asset.signal_konsens && asset.signal_konsens_richtung === 1
}

export function isKonsensDown(asset: Asset): boolean {
  return asset.signal_konsens && asset.signal_konsens_richtung === -1
}

export function ziel1(asset: Asset) {
  return asset.ziele_eur[0] ?? null
}

export function feeHint(asset: Asset): string {
  const typ = asset.bitpanda_typ
  if (typ === "Krypto") return "Krypto: ca. 0,99–1,75 % Gebühr plus Spread."
  if (typ === "Edelmetall") return "Edelmetall: ca. 0,5 % beim Kauf."
  if (typ === "Aktie" || typ === "ETF") return "ca. 1 € je Order. Limit nur Auslöser, keine Preisgarantie."
  return "ca. 1 € je Order plus Spread."
}

export function matchesQuery(asset: Asset, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const hay = [asset.name, asset.kurz, asset.ticker, asset.bitpanda_symbol ?? "", asset.gruppe, asset.gruppe_label]
    .join(" ")
    .toLowerCase()
  return hay.includes(q)
}

export function sortAssets(list: Asset[], sort: SortId): Asset[] {
  const byName = (a: Asset, b: Asset) => a.kurz.localeCompare(b.kurz, "de")
  return [...list].sort((a, b) => {
    if (sort === "name") return byName(a, b)
    if (sort === "konsens") {
      const rank = (asset: Asset) => (isKonsensUp(asset) ? 0 : isKonsensDown(asset) ? 2 : 1)
      const diff = rank(a) - rank(b)
      if (diff) return diff
      const ra = a.relativer_rang?.rang ?? 9999
      const rb = b.relativer_rang?.rang ?? 9999
      if (ra !== rb) return ra - rb
      return byName(a, b)
    }
    if (sort === "rang") {
      const ra = a.relativer_rang?.rang ?? 9999
      const rb = b.relativer_rang?.rang ?? 9999
      if (ra !== rb) return ra - rb
      return byName(a, b)
    }
    if (sort === "note") {
      const na = a.gesamtnote ?? -1
      const nb = b.gesamtnote ?? -1
      if (na !== nb) return nb - na
      return byName(a, b)
    }
    const ra = a.r30_pct ?? -9999
    const rb = b.r30_pct ?? -9999
    if (ra !== rb) return rb - ra
    return byName(a, b)
  })
}

export function protectionLine(asset: Asset): string {
  if (asset.ist_btc_oder_gold) {
    const zones = asset.nachkaufzonen_eur
    if (zones.length >= 2) {
      return `Kein Stop. Nachkaufzonen ${formatKurs(zones[0].kurs_eur)} und ${formatKurs(zones[1].kurs_eur)}.`
    }
    if (zones.length === 1) return `Kein Stop. Nachkaufzone ${formatKurs(zones[0].kurs_eur)}.`
    return "Kein Stop. Keine Nachkaufzone hinterlegt."
  }
  if (asset.stop_eur == null) return "Kein Stop hinterlegt."
  const distance = asset.stop_abstand_pct != null ? ` (${formatPct(asset.stop_abstand_pct)} zum Kurs)` : ""
  const trail =
    asset.trailing_stop_eur != null ? ` Trailing-Stop ${formatKurs(asset.trailing_stop_eur)}.` : ""
  return `Stop ${formatKurs(asset.stop_eur)}${distance}.${trail}`
}

export function nextBuyZone(asset: Asset) {
  const zones = asset.nachkaufzonen_eur.filter((zone) => zone.kurs_eur > 0)
  if (!zones.length) return null
  const sorted = [...zones].sort((a, b) => b.kurs_eur - a.kurs_eur)
  const below = sorted.filter((zone) => zone.kurs_eur < asset.kurs_eur - 1e-6)
  if (below.length) return below[0]
  return sorted[sorted.length - 1] ?? null
}

export function positionPnL(asset: Asset, position: SavedPosition) {
  if (position.kaufkurs == null || position.kaufkurs <= 0) return null
  const pct = ((asset.kurs_eur - position.kaufkurs) / position.kaufkurs) * 100
  let qty = position.stueck
  if ((qty == null || qty <= 0) && position.betrag != null && position.betrag > 0) {
    qty = position.betrag / position.kaufkurs
  }
  const eur = qty != null && qty > 0 ? (asset.kurs_eur - position.kaufkurs) * qty : null
  return { pct, eur, qty }
}

function lageSatz(pct: number, eur: number | null): string {
  const percent = formatPct(pct)
  const money = eur == null ? "" : `, ${formatMoneySigned(eur)}`
  if (pct > 0.05) return `Im Plus (${percent}${money})`
  if (pct < -0.05) return `Im Minus (${percent}${money})`
  return "Ungefähr am Kaufkurs"
}

function toneForStatus(asset: Asset): VerhaltenTon {
  if (asset.ist_btc_oder_gold && asset.halten_status !== "warnung_pruefen") return "gold"
  if (asset.halten_status === "warnung_pruefen") return "warnung"
  if (asset.halten_status === "teilgewinn" || asset.halten_status === "stop_nachziehen") return "achtung"
  if (asset.halten_status === "nachkauf_abwarten") return "gold"
  return "positiv"
}

export function verhalten(asset: Asset, position: SavedPosition): Verhalten {
  const pnl = positionPnL(asset, position)
  if (!pnl) {
    return {
      ton: toneForStatus(asset),
      kicker: STATUS_KICKER[asset.halten_status] ?? "Halten",
      text: asset.halten_text,
      pnlPct: null,
      pnlEur: null,
    }
  }

  const lage = lageSatz(pnl.pct, pnl.eur)
  const zone = nextBuyZone(asset)
  const zoneText = zone ? formatKurs(zone.kurs_eur) : "der nächsten Marke"

  if (asset.ist_btc_oder_gold) {
    if (asset.warnsignale.length) {
      return {
        ton: "warnung",
        kicker: "Kein Stop",
        text: `${lage} – Warnsignal aktiv (${asset.warnsignale[0]}). Kein Stop – ruhig halten, nächste Nachkaufzone bei ${zoneText}.`,
        pnlPct: pnl.pct,
        pnlEur: pnl.eur,
      }
    }
    if (asset.heiss_signale.length && pnl.pct > 0.05) {
      return {
        ton: "achtung",
        kicker: "Teilgewinn",
        text: `${lage} – Teilgewinn erwägen (${asset.heiss_signale[0]}). Kein Stop, nächste Nachkaufzone bei ${zoneText}.`,
        pnlPct: pnl.pct,
        pnlEur: pnl.eur,
      }
    }
    return {
      ton: "gold",
      kicker: "Kein Stop",
      text: `${lage} – Kein Stop, ruhig halten. Nächste Nachkaufzone bei ${zoneText}.`,
      pnlPct: pnl.pct,
      pnlEur: pnl.eur,
    }
  }

  if (asset.stop_eur != null && asset.kurs_eur <= asset.stop_eur) {
    return {
      ton: "warnung",
      kicker: "Stop erreicht",
      text: `${lage} – Der Kurs liegt auf oder unter dem Stop bei ${formatKurs(asset.stop_eur)}. Position schützen und den Verkauf prüfen.`,
      pnlPct: pnl.pct,
      pnlEur: pnl.eur,
    }
  }

  if (
    asset.trailing_stop_eur != null &&
    asset.kurs_eur <= asset.trailing_stop_eur &&
    (asset.stop_eur == null || asset.kurs_eur > asset.stop_eur)
  ) {
    return {
      ton: "warnung",
      kicker: "Trailing-Stop erreicht",
      text: `${lage} – Der Kurs liegt auf oder unter dem Trailing-Stop bei ${formatKurs(asset.trailing_stop_eur)}. Gewinn sichern oder aussteigen.`,
      pnlPct: pnl.pct,
      pnlEur: pnl.eur,
    }
  }

  if (asset.warnsignale.length) {
    const stopText =
      asset.stop_eur != null ? ` Stop bei ${formatKurs(asset.stop_eur)} prüfen.` : ""
    return {
      ton: "warnung",
      kicker: "Warnsignal",
      text: `${lage} – Warnsignal aktiv –${stopText} ${asset.warnsignale[0]}.`,
      pnlPct: pnl.pct,
      pnlEur: pnl.eur,
    }
  }

  const hot = asset.heiss_signale.length > 0 || asset.halten_status === "teilgewinn"
  if (hot && pnl.pct > 0.05) {
    const why = asset.heiss_signale[0] ? ` (${asset.heiss_signale[0]})` : ""
    const stopText = asset.stop_eur != null ? ` Stop bei ${formatKurs(asset.stop_eur)} bleibt der Schutz.` : ""
    return {
      ton: "achtung",
      kicker: "Teilgewinn",
      text: `${lage} – Teilgewinn erwägen${why}.${stopText}`,
      pnlPct: pnl.pct,
      pnlEur: pnl.eur,
    }
  }

  const trailing = asset.trailing_stop_eur
  const stop = asset.stop_eur
  const trailingIsTighter = trailing != null && (stop == null || trailing > stop + 1e-4)
  if (trailingIsTighter && trailing != null && position.kaufkurs != null) {
    const locksGain = pnl.pct > 0.05 && trailing >= position.kaufkurs
    const belowEntry = trailing < position.kaufkurs
    return {
      ton: "achtung",
      kicker: "Stop nachziehen",
      text: locksGain
        ? `${lage} – Trailing-Stop auf ${formatKurs(trailing)} nachziehen, damit Gewinn gesichert bleibt.`
        : `${lage} – Trailing-Stop auf ${formatKurs(trailing)} nachziehen.${belowEntry ? " Er liegt noch unter dem Kaufkurs." : ""}`,
      pnlPct: pnl.pct,
      pnlEur: pnl.eur,
    }
  }

  const exitPressure = asset.ausstieg_signale.length > 0 && (pnl.pct < -0.05 || asset.halten_status === "warnung_pruefen")
  if (exitPressure) {
    const stopText = asset.stop_eur != null ? ` Stop bei ${formatKurs(asset.stop_eur)} prüfen.` : ""
    return {
      ton: "warnung",
      kicker: "Ausstieg prüfen",
      text: `${lage} – Ausstiegssignal: ${asset.ausstieg_signale[0]}.${stopText}`,
      pnlPct: pnl.pct,
      pnlEur: pnl.eur,
    }
  }

  if (asset.halten_status === "nachkauf_abwarten" && zone && pnl.pct <= 0.05) {
    const stopText = asset.stop_eur != null ? ` Stop bei ${formatKurs(asset.stop_eur)} gilt weiter.` : ""
    return {
      ton: "gold",
      kicker: "Nachkauf abwarten",
      text: `${lage} – Nachkauf erst in der Zone bei ${formatKurs(zone.kurs_eur)}.${stopText}`,
      pnlPct: pnl.pct,
      pnlEur: pnl.eur,
    }
  }

  const stopNah =
    asset.stop_eur != null &&
    asset.kurs_eur > asset.stop_eur &&
    (asset.kurs_eur - asset.stop_eur) / asset.kurs_eur <= 0.02

  if (pnl.pct > 0.05) {
    const stopText =
      asset.stop_eur != null
        ? ` Stop bei ${formatKurs(asset.stop_eur)} beibehalten.`
        : " Es ist kein Stop hinterlegt."
    const trailNote =
      asset.trailing_stop_eur != null && position.kaufkurs != null && asset.trailing_stop_eur < position.kaufkurs
        ? ` Der Trailing-Stop (${formatKurs(asset.trailing_stop_eur)}) liegt noch unter dem Kaufkurs.`
        : ""
    return {
      ton: "positiv",
      kicker: "Halten",
      text: `${lage} – Halten.${stopText}${trailNote}`,
      pnlPct: pnl.pct,
      pnlEur: pnl.eur,
    }
  }

  if (pnl.pct < -0.05) {
    const stopText =
      asset.stop_eur != null
        ? ` Halten, solange der Stop bei ${formatKurs(asset.stop_eur)} nicht reißt.`
        : " Es ist kein Stop hinterlegt."
    return {
      ton: stopNah ? "achtung" : "neutral",
      kicker: stopNah ? "Stop ist nah" : "Halten",
      text: `${lage} –${stopText.startsWith(" Halten") || stopText.startsWith(" Es") ? stopText : ` ${stopText}`}`,
      pnlPct: pnl.pct,
      pnlEur: pnl.eur,
    }
  }

  const stopText = asset.stop_eur != null ? `Stop bei ${formatKurs(asset.stop_eur)} beibehalten.` : "Es ist kein Stop hinterlegt."
  return {
    ton: "neutral",
    kicker: "Halten",
    text: `${lage} – ${stopText}`,
    pnlPct: pnl.pct,
    pnlEur: pnl.eur,
  }
}

export function rechneEinsatz(asset: Asset, einsatz: number): EinsatzRechnung | null {
  const limit = asset.limit_kauf_eur
  if (limit == null || limit <= 0 || !(einsatz > 0)) return null
  const stueck = einsatz / limit
  const keinStop = asset.ist_btc_oder_gold || asset.stop_eur == null
  let risikoEur: number | null = null
  let risikoPct: number | null = null
  if (!keinStop && asset.stop_eur != null) {
    risikoEur = (limit - asset.stop_eur) * stueck
    risikoPct = ((limit - asset.stop_eur) / limit) * 100
  }
  return {
    stueck,
    risikoEur,
    risikoPct,
    keinStop,
    ziele: asset.ziele_eur.slice(0, 3).map((ziel) => ({
      label: ziel.label,
      kurs: ziel.kurs_eur,
      plusEur: (ziel.kurs_eur - limit) * stueck,
      plusPct: ((ziel.kurs_eur - limit) / limit) * 100,
      crv: ziel.crv,
      quelle: ziel.quelle,
    })),
  }
}

function interestingPool(assets: Asset[]): Asset[] {
  return assets.filter(
    (asset) =>
      asset.einstufung === "jetzt_interessant" &&
      asset.bitpanda_kaufbar &&
      asset.limit_kauf_eur != null &&
      asset.limit_kauf_eur > 0,
  )
}

function compareInterest(a: Asset, b: Asset): number {
  const ka = isKonsensUp(a) ? 0 : 1
  const kb = isKonsensUp(b) ? 0 : 1
  if (ka !== kb) return ka - kb
  const ha = a.heiss_signale.length > 0 ? 1 : 0
  const hb = b.heiss_signale.length > 0 ? 1 : 0
  if (ha !== hb) return ha - hb
  const ra = a.relativer_rang?.rang ?? 9999
  const rb = b.relativer_rang?.rang ?? 9999
  if (ra !== rb) return ra - rb
  return (a.atr_pct ?? 99) - (b.atr_pct ?? 99)
}

function onePerGroup(list: Asset[], compare: (a: Asset, b: Asset) => number): Asset[] {
  const best = new Map<string, Asset>()
  for (const asset of list) {
    const current = best.get(asset.gruppe)
    if (!current || compare(asset, current) < 0) best.set(asset.gruppe, asset)
  }
  return [...best.values()].sort(compare)
}

function allocate(totalEur: number, weights: number[]): number[] {
  if (!weights.length) return []
  const cents = Math.max(0, Math.round(totalEur * 100))
  const sum = weights.reduce((acc, weight) => acc + weight, 0) || 1
  const exact = weights.map((weight) => (cents * weight) / sum)
  const floors = exact.map((value) => Math.floor(value))
  let left = cents - floors.reduce((acc, value) => acc + value, 0)
  const order = exact
    .map((value, index) => ({ index, frac: value - Math.floor(value) }))
    .sort((a, b) => b.frac - a.frac || a.index - b.index)
  let cursor = 0
  while (left > 0 && order.length) {
    floors[order[cursor % order.length].index] += 1
    left -= 1
    cursor += 1
  }
  return floors.map((value) => value / 100)
}

function toLeg(asset: Asset, euros: number, total: number, kind: "limit" | "nachkauf"): SuggestionLeg {
  const zone = asset.nachkaufzonen_eur[0]?.kurs_eur
  const orderPrice =
    kind === "nachkauf" ? (zone && zone > 0 ? zone : asset.limit_kauf_eur ?? asset.kurs_eur) : (asset.limit_kauf_eur ?? asset.kurs_eur)
  return {
    asset,
    euros,
    weightPct: total > 0 ? (euros / total) * 100 : 0,
    qty: orderPrice > 0 ? euros / orderPrice : 0,
    orderPrice,
    orderKind: kind,
    protection: protectionLine(asset),
    hint: feeHint(asset),
  }
}

function findGold(assets: Asset[]): Asset | null {
  return (
    assets.find(
      (asset) =>
        asset.bitpanda_kaufbar &&
        asset.ist_btc_oder_gold &&
        (asset.bitpanda_symbol === "XAU" || asset.ticker === "GC=F" || asset.bitpanda_typ === "Edelmetall"),
    ) ?? null
  )
}

function defenseScore(asset: Asset): number {
  let score = 0
  if (isKonsensUp(asset)) score += 4
  if (asset.gruppe === "Anleihen") score += 5
  if (asset.gruppe === "Gesundheit") score += 4
  if (asset.gruppe === "Indizes") score += 3
  score += Math.max(0, 4 - (asset.atr_pct ?? 4))
  if ((asset.r30_pct ?? 0) > 10) score -= 2
  return score
}

export function buildSuggestions(assets: Asset[], amount: number): Suggestion[] {
  const total = amount > 0 ? amount : 0
  const pool = interestingPool(assets)
  const spreadCount = total >= 400 ? 4 : 3
  const spreadReps = onePerGroup(pool, compareInterest).slice(0, spreadCount)
  const spreadWeights = spreadReps.map(() => 1)
  const spreadEuros = allocate(total, spreadWeights)

  const konsens = pool.filter(isKonsensUp).sort(compareInterest)
  const focusCount = Math.min(total >= 400 ? 3 : 2, konsens.length)
  const focus = konsens.slice(0, focusCount)
  const focusWeights = focusCount === 3 ? [0.5, 0.3, 0.2] : focusCount === 2 ? [0.6, 0.4] : focusCount === 1 ? [1] : []
  const focusEuros = allocate(total, focusWeights)

  const blocked = new Set([
    "Rohstoffe",
    "Krypto",
    "Halbleiter",
    "KryptoAktien",
    "Energiewende",
    "Schwellenlaender",
    "China",
  ])
  const stable = pool.filter(
    (asset) =>
      !asset.ist_btc_oder_gold &&
      asset.heiss_signale.length === 0 &&
      asset.stop_eur != null &&
      !blocked.has(asset.gruppe),
  )
  const byDefense = (a: Asset, b: Asset) => {
    const diff = defenseScore(b) - defenseScore(a)
    if (Math.abs(diff) > 0.001) return diff
    return compareInterest(a, b)
  }
  const stableCount = total >= 400 ? 3 : 2
  const stables = onePerGroup(stable, byDefense).sort(byDefense).slice(0, stableCount)
  const gold = findGold(assets)
  const defensiveAssets = gold ? [...stables, gold] : stables
  const defensiveWeights = gold
    ? [...stables.map(() => (stables.length ? 0.7 / stables.length : 0)), 0.3]
    : stables.map(() => 1)
  const defensiveEuros = allocate(total, defensiveWeights)

  const gestreut: Suggestion = {
    id: "gestreut",
    title: "Gestreut (Empfehlung)",
    recommended: true,
    summary:
      spreadReps.length >= 3
        ? `Verteilt den Betrag auf ${spreadReps.length} Gruppen. Signal-Konsens ▲ kommt zuerst, danach der beste relative Rang je Gruppe.`
        : "Weniger als drei verschiedene Gruppen sind gerade interessant. Der Betrag liegt auf den vorhandenen Werten.",
    legs: spreadReps.map((asset, index) => toLeg(asset, spreadEuros[index] ?? 0, total, "limit")),
  }

  const fokus: Suggestion = {
    id: "fokus",
    title: "Fokus Signal-Konsens ▲",
    recommended: false,
    summary: focus.length
      ? "Konzentriert auf die stärksten kaufbaren Werte mit Signal-Konsens ▲, sortiert nach relativem Rang."
      : "Gerade gibt es keinen kaufbaren Wert mit Signal-Konsens ▲ unter Jetzt interessant.",
    legs: focus.map((asset, index) => toLeg(asset, focusEuros[index] ?? 0, total, "limit")),
  }

  const defensiv: Suggestion = {
    id: "defensiv",
    title: "Defensiver mit Gold",
    recommended: false,
    summary: gold
      ? "Zwei bis drei ruhige Werte aus Jetzt interessant plus eine Gold-Tranche an der Nachkaufzone, ohne Stop."
      : "Ruhige Werte aus Jetzt interessant. Gold ist im Datenstand nicht kaufbar, deshalb ohne Gold-Tranche.",
    legs: defensiveAssets.map((asset, index) =>
      toLeg(asset, defensiveEuros[index] ?? 0, total, asset.ist_btc_oder_gold ? "nachkauf" : "limit"),
    ),
  }

  return [gestreut, fokus, defensiv]
}
