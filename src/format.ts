const numberFormat = (digits: number, min = digits) =>
  new Intl.NumberFormat("de-DE", {
    minimumFractionDigits: min,
    maximumFractionDigits: digits,
  })

export function formatNumber(value: number, digits = 1, minDigits = digits): string {
  return numberFormat(digits, minDigits).format(value)
}

export function formatSigned(value: number, digits = 2): string {
  const body = formatNumber(Math.abs(value), digits, digits)
  if (value > 0) return `+${body}`
  if (value < 0) return `-${body}`
  return body
}

/** Geldbetrag, immer zwei Nachkommastellen: 1.234,56 € */
export function formatMoney(value: number): string {
  return `${formatNumber(value, 2, 2)} €`
}

export function formatMoneySigned(value: number): string {
  const body = formatMoney(Math.abs(value))
  if (value > 0.004) return `+${body}`
  if (value < -0.004) return `-${body}`
  return formatMoney(0)
}

/** Kurs mit genug Nachkommastellen für günstige Werte. */
export function formatKurs(value: number): string {
  const abs = Math.abs(value)
  const digits = abs >= 100 ? 2 : abs >= 10 ? 3 : 4
  return `${formatNumber(value, digits, 2)} €`
}

export function formatPct(value: number, digits = 1): string {
  const rounded = Math.round(value * 10 ** digits) / 10 ** digits
  const normal = rounded === 0 ? 0 : rounded
  const body = formatNumber(normal, digits, digits)
  if (normal > 0) return `+${body} %`
  return `${body} %`
}

export function formatQty(value: number): string {
  const abs = Math.abs(value)
  const digits = abs >= 1 ? 2 : abs >= 0.01 ? 3 : 4
  return formatNumber(value, digits, 0)
}

export function formatEditable(value: number): string {
  const negative = value < 0
  const [integer, fraction = ""] = Math.abs(value).toFixed(4).split(".")
  const trimmed = fraction.replace(/0+$/, "")
  const frac = trimmed.length === 0 ? "" : trimmed.length < 2 ? trimmed.padEnd(2, "0") : trimmed
  return `${negative ? "-" : ""}${integer}${frac ? `,${frac}` : ""}`
}

export function parseDeNumber(input: string): number | null {
  let raw = input.trim().replace(/\s/g, "").replace(/€/g, "")
  if (!raw) return null
  raw = raw.replace(/[.,]$/, "")
  if (!raw) return null
  if (raw.includes(",") && raw.includes(".")) {
    if (raw.lastIndexOf(",") > raw.lastIndexOf(".")) raw = raw.replace(/\./g, "").replace(",", ".")
    else raw = raw.replace(/,/g, "")
  } else if (raw.includes(",")) {
    raw = raw.replace(/\./g, "").replace(",", ".")
  }
  if (!/^-?\d+(\.\d+)?$/.test(raw)) return null
  const value = Number(raw)
  return Number.isFinite(value) ? value : null
}

export function ampelLabel(ampel: string): string {
  if (ampel === "gruen") return "Grün"
  if (ampel === "gelb") return "Gelb"
  if (ampel === "rot") return "Rot"
  return ampel
}

export function einstufungLabel(id: string): string {
  if (id === "jetzt_interessant") return "Jetzt interessant"
  if (id === "beobachten") return "Beobachten"
  if (id === "meiden") return "Meiden"
  return id
}

export function changeClass(value: number | null | undefined): "up" | "down" | "flat" {
  if (value == null || Math.round(value * 10) / 10 === 0) return "flat"
  return value > 0 ? "up" : "down"
}
