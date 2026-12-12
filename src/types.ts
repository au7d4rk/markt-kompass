export type Ampel = "gruen" | "gelb" | "rot"

export type Einstufung = "jetzt_interessant" | "beobachten" | "meiden"

export type HaltenStatus =
  | "halten"
  | "stop_nachziehen"
  | "teilgewinn"
  | "nachkauf_abwarten"
  | "warnung_pruefen"

export type Kursmarke = {
  label: string
  kurs_eur: number
  abstand_pct: number
}

export type Ziel = Kursmarke & {
  crv: number | null
  quelle: string
}

export type RelativerRang = {
  rang: number
  score: number
}

export type Qualitaet = {
  note: number
  klasse: string
}

export type Asset = {
  ticker: string
  name: string
  kurz: string
  gruppe: string
  gruppe_label: string
  isin: string | null
  bitpanda_kaufbar: boolean
  bitpanda_symbol: string | null
  bitpanda_typ: string | null
  bitpanda_kurs_eur?: number | null
  ist_btc_oder_gold: boolean
  kurs_datum: string
  kurs_eur: number
  kurs_orig: number
  waehrung_orig: string
  fx_eur: number
  r1_pct: number | null
  r5_pct: number | null
  r30_pct: number | null
  abstand_hoch_pct: number | null
  rsi14: number | null
  atr_pct: number | null
  spark30: number[]
  ampel: Ampel
  ampel_score: number
  chart_richtung: number
  chart_text: string
  umfeld_richtung: number
  umfeld_text: string
  signal_konsens: boolean
  signal_konsens_richtung: number
  gesamtnote: number | null
  gesamtnote_satz: string | null
  warnsignale: string[]
  relativer_rang: RelativerRang | null
  qualitaet: Qualitaet | null
  einstufung: Einstufung
  kurz_begruendung: string
  limit_kauf_eur: number | null
  limit_abstand_pct: number | null
  kaufzone_text: string
  stop_eur: number | null
  stop_abstand_pct: number | null
  trailing_stop_eur: number | null
  trailing_abstand_pct: number | null
  trailing_faktor: number | null
  nachkaufzonen_eur: Kursmarke[]
  ziele_eur: Ziel[]
  heiss_signale: string[]
  ausstieg_signale: string[]
  halten_status: HaltenStatus
  halten_text: string
  nicht_kaufbar?: boolean
  nicht_kaufbar_grund?: string
}

export type Marktphase = {
  phase: string
  score: number
  vor_woche: number
  pfeil: string
  satz: string
}

export type Meta = {
  stand: string
  stand_text: string
  erzeugt_am: string
  anzahl_assets: number
  marktphase: Marktphase
  bitpanda_hinweis: string
  fx_eur: Record<string, number>
  stufen: {
    jetzt_interessant: number
    beobachten: number
    meiden: number
  }
  quelle: string
  schema_version: number
}

export type KompassDaten = {
  meta: Meta
  assets: Asset[]
}

export type SavedPosition = {
  kaufkurs: number | null
  betrag: number | null
  stueck: number | null
}

export type PositionMap = Record<string, SavedPosition>

export type TabId = "jetzt_interessant" | "beobachten" | "meiden" | "alle" | "positionen"

export type SortId = "konsens" | "rang" | "note" | "r30" | "name"
