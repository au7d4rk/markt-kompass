type SparklineProps = {
  values: number[]
  tone: "up" | "down" | "flat"
}

export function Sparkline({ values, tone }: SparklineProps) {
  if (values.length < 2) return null
  const width = 96
  const height = 32
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const step = width / (values.length - 1)
  const d = values
    .map((value, index) => {
      const x = index * step
      const y = height - ((value - min) / span) * (height - 4) - 2
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(" ")
  return (
    <svg className="spark" viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden="true">
      <path d={d} fill="none" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" className={`spark-${tone}`} />
    </svg>
  )
}
