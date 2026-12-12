import { readFileSync } from "node:fs"
import { loadKompass } from "../src/data"
import { buildSuggestions, verhalten } from "../src/logic/market"
import type { Asset, SavedPosition } from "../src/types"

const data = loadKompass(JSON.parse(readFileSync(new URL("../public/data.json", import.meta.url), "utf8")))
const empty: SavedPosition = { kaufkurs: null, betrag: null, stueck: null }

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message)
}

function sumEuros(id: string, amount: number) {
  const option = buildSuggestions(data.assets, amount).find((item) => item.id === id)
  if (!option) throw new Error(`fehlt ${id}`)
  const cents = Math.round(option.legs.reduce((sum, leg) => sum + leg.euros, 0) * 100)
  return { option, cents }
}

const gestreut200 = sumEuros("gestreut", 200)
assert(gestreut200.option.legs.length === 3, `gestreut 200 hat ${gestreut200.option.legs.length}`)
assert(gestreut200.cents === 20000, `gestreut summe ${gestreut200.cents}`)
assert(new Set(gestreut200.option.legs.map((leg) => leg.asset.gruppe)).size === 3, "gestreut gruppen")
assert(gestreut200.option.legs.every((leg) => leg.asset.signal_konsens && leg.asset.signal_konsens_richtung === 1), "gestreut konsens")
assert(
  gestreut200.option.legs.map((leg) => leg.asset.kurz).join("|") === "Wasser-ETF|India ETF|Robotik-ETF",
  `gestreut namen ${gestreut200.option.legs.map((leg) => leg.asset.kurz).join("|")}`,
)

const gestreut1000 = sumEuros("gestreut", 1000)
assert(gestreut1000.option.legs.length === 4, "gestreut 1000 anzahl")
assert(gestreut1000.cents === 100000, "gestreut 1000 summe")
assert(new Set(gestreut1000.option.legs.map((leg) => leg.asset.gruppe)).size === 4, "gestreut 1000 gruppen")
assert(gestreut1000.option.legs[3]?.asset.heiss_signale.length === 0, "vierte position nicht heiß")

const fokus200 = sumEuros("fokus", 200)
assert(fokus200.option.legs.map((leg) => leg.asset.kurz).join("|") === "Wasser-ETF|India ETF", "fokus namen")
assert(fokus200.option.legs[0]?.euros === 120 && fokus200.option.legs[1]?.euros === 80, "fokus gewichte")
assert(fokus200.option.legs.every((leg) => leg.hint.includes("Auslöser")), "fokus hinweis")

const fokus500 = sumEuros("fokus", 500)
assert(
  fokus500.option.legs.map((leg) => leg.asset.kurz).join("|") === "Wasser-ETF|India ETF|Europa-Immobilien",
  `fokus 500 ${fokus500.option.legs.map((leg) => leg.asset.kurz).join("|")}`,
)
assert(fokus500.cents === 50000, "fokus 500 summe")

const defensiv200 = sumEuros("defensiv", 200)
assert(
  defensiv200.option.legs.map((leg) => leg.asset.kurz).join("|") === "Europa-Immobilien|Roche|Gold",
  `defensiv ${defensiv200.option.legs.map((leg) => leg.asset.kurz).join("|")}`,
)
assert(defensiv200.cents === 20000, "defensiv summe")
const gold = defensiv200.option.legs[2]
assert(gold?.orderKind === "nachkauf" && gold.protection.startsWith("Kein Stop"), "gold ohne stop")
assert(gold?.hint.includes("0,5"), "gold gebühr")
assert(Math.abs(gold!.orderPrice - 3371.8) < 0.001, "gold nachkaufzone")

const defensiv1000 = sumEuros("defensiv", 1000)
assert(
  defensiv1000.option.legs.map((leg) => leg.asset.kurz).join("|") === "Europa-Immobilien|Roche|Nestlé|Gold",
  `defensiv 1000 ${defensiv1000.option.legs.map((leg) => leg.asset.kurz).join("|")}`,
)

const robotik = data.assets.find((asset) => asset.ticker === "GOAI.PA") as Asset
const plain = verhalten(robotik, empty)
assert(plain.text === robotik.halten_text, "ohne kaufkurs der hinterlegte text")
const secured = verhalten(robotik, { kaufkurs: 100, betrag: null, stueck: null })
assert(secured.text.includes("130,70 €") && !secured.text.includes("122,60 € nachziehen"), secured.text)
const basket = data.assets.find((asset) => asset.kurz === "Rohstoffe ex-Agrar") as Asset
const raised = verhalten(basket, { kaufkurs: 30, betrag: null, stueck: null })
assert(raised.text.includes("Trailing-Stop auf 38,83 € nachziehen, damit Gewinn gesichert bleibt"), raised.text)

const btc = data.assets.find((asset) => asset.ticker === "BTC-USD") as Asset
const btcView = verhalten(btc, { kaufkurs: 40000, betrag: 200, stueck: null })
assert(btcView.text.includes("Kein Stop") && btcView.text.includes("40.926,00 €"), btcView.text)
assert(!btcView.text.includes("Stop bei"), btcView.text)

const meta = data.assets.find((asset) => asset.ticker === "META") as Asset
const hot = verhalten(meta, { kaufkurs: meta.kurs_eur * 0.9, betrag: null, stueck: null })
assert(hot.text.includes("Teilgewinn erwägen"), hot.text)

const warned = data.assets.find((asset) => asset.warnsignale.length > 0 && !asset.ist_btc_oder_gold && asset.stop_eur != null && asset.kurs_eur > asset.stop_eur) as Asset
const warnView = verhalten(warned, { kaufkurs: warned.kurs_eur, betrag: null, stueck: null })
assert(warnView.text.includes("Warnsignal aktiv") && warnView.text.includes("prüfen"), `${warned.ticker}: ${warnView.text}`)

const stopped: Asset = { ...robotik, kurs_eur: (robotik.stop_eur ?? 0) - 1 }
const stopView = verhalten(stopped, { kaufkurs: robotik.kurs_eur, betrag: 100, stueck: null })
assert(stopView.kicker === "Stop erreicht", stopView.text)

const suggestions = buildSuggestions(data.assets, 200)
assert(suggestions.length === 3, "drei optionen")
assert(suggestions.every((item) => item.legs.every((leg) => leg.qty > 0 && leg.orderPrice > 0)), "stück und preis")

console.log("selfcheck ok")
console.log(gestreut200.option.legs.map((leg) => `${leg.asset.kurz} ${leg.euros}`).join(", "))
console.log(defensiv200.option.legs.map((leg) => `${leg.asset.kurz} ${leg.euros} ${leg.protection}`).join(" | "))
console.log(secured.text)
console.log(btcView.text)
