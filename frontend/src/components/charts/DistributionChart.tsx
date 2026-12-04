import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

interface DistributionItem {
  value: string | number;
  count: number;
}

interface DistributionChartProps {
  data: DistributionItem[];
  color?: string;
  height?: number;
}

const CustomTooltip = ({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { value: number; payload: DistributionItem }[];
}) => {
  if (active && payload && payload.length) {
    const item = payload[0].payload;
    return (
      <div className="bg-white border border-[#DCE3EA] rounded-[3px] px-2.5 py-1.5 text-xs shadow-erp-md">
        <p className="text-[#64748B] font-medium truncate max-w-xs">{String(item.value)}</p>
        <p className="font-bold text-[#174A7E] tabular-nums">Frequency: {item.count.toLocaleString()}</p>
      </div>
    );
  }
  return null;
};

export const DistributionChart: React.FC<DistributionChartProps> = ({
  data,
  color = '#174A7E',
  height = 140,
}) => {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center text-[#94A3B8] text-xs" style={{ height }}>
        No distribution histogram available
      </div>
    );
  }

  const chartData = data.slice(0, 15).map((d) => ({
    ...d,
    label: String(d.value).slice(0, 10),
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -15 }}>
        <CartesianGrid strokeDasharray="2 2" stroke="#EDF2F7" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fill: '#64748B', fontSize: 10 }}
          axisLine={{ stroke: '#CBD5E1' }}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: '#64748B', fontSize: 10 }}
          axisLine={{ stroke: '#CBD5E1' }}
          tickLine={false}
          width={35}
        />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="count" fill={color} radius={[2, 2, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
};
