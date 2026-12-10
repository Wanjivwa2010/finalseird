import React from 'react'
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

const SERIES = [
  { key: 'S', label: 'Susceptible', color: '#525252' },
  { key: 'E', label: 'Exposed', color: '#d97706' },
  { key: 'I', label: 'Infectious', color: '#dc2626' },
  { key: 'R', label: 'Recovered', color: '#047857' },
  { key: 'D', label: 'Deceased', color: '#171717' },
]

export default function SeirdChart({ result, height = 340, alertThresholdCount = 0, alertThresholdPct = 10 }) {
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
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
        <XAxis
          dataKey="day"
          tick={{ fontSize: 11, fill: '#525252' }}
          label={{ value: 'Day', position: 'insideBottom', offset: -4, fontSize: 11, fill: '#525252' }}
        />
        <YAxis tick={{ fontSize: 11, fill: '#525252' }} width={56} />
        <Tooltip
          contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid #e5e5e5', backgroundColor: '#ffffff' }}
          formatter={(value, name) => [value.toLocaleString(), name]}
          labelFormatter={(d) => `Day ${d}`}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {alertThresholdCount > 0 && (
          <ReferenceLine
            y={alertThresholdCount}
            stroke="#b91c1c"
            strokeDasharray="4 4"
            label={{
              value: `${alertThresholdPct}% alert threshold`,
              position: 'insideTopRight',
              fill: '#b91c1c',
              fontSize: 10,
            }}
          />
        )}
        {SERIES.map((s) => (
          <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} dot={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
