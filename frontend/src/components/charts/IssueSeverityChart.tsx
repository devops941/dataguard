import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

interface SeverityData {
  name: string;
  value: number;
  color: string;
}

interface IssueSeverityChartProps {
  critical: number;
  warning: number;
  info: number;
  height?: number;
  showLegend?: boolean;
}

const CustomTooltip = ({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { name: string; value: number; payload: { color: string } }[];
}) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-[#DCE3EA] rounded-[3px] px-3 py-1.5 text-xs shadow-erp-md">
        <p style={{ color: payload[0].payload.color }} className="font-bold">
          {payload[0].name} Severity
        </p>
        <p className="text-[#1E293B] tabular-nums font-semibold">{payload[0].value} Issues Flagged</p>
      </div>
    );
  }
  return null;
};

export const IssueSeverityChart: React.FC<IssueSeverityChartProps> = ({
  critical,
  warning,
  info,
  height = 180,
  showLegend = true,
}) => {
  const data: SeverityData[] = [
    { name: 'Critical', value: critical, color: '#DC2626' },
    { name: 'Warning', value: warning, color: '#D97706' },
    { name: 'Informational', value: info, color: '#2563EB' },
  ].filter((d) => d.value > 0);

  const total = critical + warning + info;

  if (total === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center text-[#16834A] text-xs gap-1.5"
        style={{ height }}
      >
        <span className="text-xl">✓</span>
        <span className="font-semibold text-[#1E293B]">Zero Quality Deficiencies</span>
        <span className="text-[#64748B] text-[11px]">All compliance assertions passed.</span>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-4">
      <div style={{ width: height, height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={height * 0.28}
              outerRadius={height * 0.42}
              paddingAngle={2}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={index} fill={entry.color} stroke="#FFFFFF" strokeWidth={1} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {showLegend && (
        <div className="flex-1 space-y-1.5 text-xs">
          {data.map((d) => (
            <div key={d.name} className="flex items-center justify-between border-b border-[#EDF2F7] pb-1">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />
                <span className="text-[#475569]">{d.name}</span>
              </div>
              <span className="font-bold text-[#1E293B] tabular-nums">{d.value}</span>
            </div>
          ))}
          <div className="flex items-center justify-between pt-1 font-bold">
            <span className="text-[#64748B]">Total Defects:</span>
            <span className="text-[#1E293B] tabular-nums">{total}</span>
          </div>
        </div>
      )}
    </div>
  );
};
