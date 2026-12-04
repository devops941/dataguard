import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';

interface TrendPoint {
  date: string;
  score: number;
  label?: string;
}

interface QualityTrendChartProps {
  data: TrendPoint[];
  height?: number;
  threshold?: number;
}

const CustomTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value: number; color: string }[];
  label?: string;
}) => {
  if (active && payload && payload.length) {
    const score = payload[0].value;
    const color = score >= 90 ? '#16834A' : score >= 75 ? '#174A7E' : score >= 60 ? '#D97706' : '#DC2626';
    return (
      <div className="bg-white border border-[#DCE3EA] rounded-[3px] px-3 py-2 text-xs shadow-erp-md">
        <p className="text-[#64748B] font-medium">{label}</p>
        <p className="font-bold text-sm" style={{ color }}>
          Quality Index: {score.toFixed(1)} / 100
        </p>
      </div>
    );
  }
  return null;
};

export const QualityTrendChart: React.FC<QualityTrendChartProps> = ({
  data,
  height = 200,
  threshold = 75,
}) => {
  if (!data || data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-[#94A3B8] text-xs h-full"
        style={{ minHeight: height }}
      >
        No historical quality cycle data available
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 10, bottom: 0, left: -10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#EDF2F7" vertical={false} />
        <XAxis
          dataKey="date"
          tick={{ fill: '#64748B', fontSize: 10 }}
          axisLine={{ stroke: '#CBD5E1' }}
          tickLine={false}
        />
        <YAxis
          domain={[40, 100]}
          ticks={[40, 55, 70, 85, 100]}
          tick={{ fill: '#64748B', fontSize: 10 }}
          axisLine={{ stroke: '#CBD5E1' }}
          tickLine={false}
          width={32}
        />
        <Tooltip content={<CustomTooltip />} />
        {threshold && (
          <ReferenceLine
            y={threshold}
            stroke="#D97706"
            strokeDasharray="3 3"
            label={{ value: 'SLA', fill: '#D97706', fontSize: 10, position: 'right' }}
          />
        )}
        <Line
          type="monotone"
          dataKey="score"
          stroke="#174A7E"
          strokeWidth={2}
          dot={{ fill: '#174A7E', r: 3, strokeWidth: 0 }}
          activeDot={{ fill: '#174A7E', r: 5, strokeWidth: 1, stroke: '#FFFFFF' }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
};
