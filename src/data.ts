import type { Asset, KompassDaten } from "./types"

function asArray<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : []
}

export function loadKompass(raw: unknown): KompassDaten {
  if (!raw || typeof raw !== "object") {
    throw new Error("ungültig")
  }
  const data = raw as KompassDaten
  if (!data.meta || !Array.isArray(data.assets)) {
    throw new Error("ungültig")
  }
  return {
    meta: data.meta,
    assets: data.assets.map((asset) => normalizeAsset(asset)),
  }
}

function normalizeAsset(asset: Asset): Asset {
  return {
    ...asset,
    spark30: asArray(asset.spark30),
    warnsignale: asArray(asset.warnsignale),
    heiss_signale: asArray(asset.heiss_signale),
    ausstieg_signale: asArray(asset.ausstieg_signale),
    nachkaufzonen_eur: asArray(asset.nachkaufzonen_eur),
    ziele_eur: asArray(asset.ziele_eur),
    bitpanda_kaufbar: Boolean(asset.bitpanda_kaufbar),
    ist_btc_oder_gold: Boolean(asset.ist_btc_oder_gold),
    signal_konsens: Boolean(asset.signal_konsens),
  }
}
