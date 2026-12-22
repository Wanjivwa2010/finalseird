import React, { useEffect, useState } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'

function useIsDarkMode() {
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  )

  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const root = document.documentElement
    const observer = new MutationObserver(() => {
      setIsDark(root.classList.contains('dark'))
    })
    observer.observe(root, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  return isDark
}

export default function SeirdChart({ result, height = 340, alertThresholdCount = 0, alertThresholdPct = 10 }) {
  const isDark = useIsDarkMode()

  const series = [
    { key: 'S', label: 'Susceptible', color: isDark ? '#9A9387' : '#3D5546' },
    { key: 'E', label: 'Exposed', color: '#C9A227' },
    { key: 'I', label: 'Infectious', color: '#DC2626' },
    { key: 'R', label: 'Recovered', color: isDark ? '#4ADE80' : '#15803D' },
    { key: 'D', label: 'Deceased', color: isDark ? '#EDE6DB' : '#1F3D2B' },
  ]

  const gridColor = isDark ? '#284031' : '#D6CCBC'
  const axisColor = isDark ? '#C4BCAE' : '#5C6B61'
  const tooltipBg = isDark ? '#1A2E22' : '#EDE6DB'
  const tooltipBorder = isDark ? '#3A5644' : '#D6CCBC'
  const tooltipText = isDark ? '#EDE6DB' : '#1F3D2B'

  const data = result.S.map((_, i) => ({
    day: i,
    S: Math.round(result.S[i]),
    E: Math.round(result.E[i]),
    I: Math.round(result.I[i]),
    R: Math.round(result.R[i]),
    D: Math.round(result.D[i]),
  }))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
        <XAxis
          dataKey="day"
          tick={{ fontSize: 11, fill: axisColor }}
          stroke={gridColor}
          label={{ value: 'Day', position: 'insideBottom', offset: -4, fontSize: 11, fill: axisColor }}
        />
        <YAxis tick={{ fontSize: 11, fill: axisColor }} stroke={gridColor} width={56} />
        <Tooltip
          contentStyle={{
            fontSize: 12,
            borderRadius: 4,
            border: `1px solid ${tooltipBorder}`,
            backgroundColor: tooltipBg,
            color: tooltipText,
          }}
          itemStyle={{ color: tooltipText }}
          labelStyle={{ color: axisColor, marginBottom: 4 }}
          formatter={(value, name) => [value.toLocaleString(), name]}
          labelFormatter={(d) => `Day ${d}`}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: axisColor }} />
        {alertThresholdCount > 0 && (
          <ReferenceLine
            y={alertThresholdCount}
            stroke={isDark ? '#F87171' : '#B91C1C'}
            strokeDasharray="4 4"
            label={{
              value: `${alertThresholdPct}% alert threshold`,
              position: 'insideTopRight',
              fill: isDark ? '#F87171' : '#B91C1C',
              fontSize: 10,
            }}
          />
        )}
        {series.map((s) => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.label}
            stroke={s.color}
            strokeWidth={2}
            dot={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
