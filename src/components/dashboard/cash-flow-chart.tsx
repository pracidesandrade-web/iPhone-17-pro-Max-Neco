"use client";

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { formatMoney } from "@/lib/format";

export function CashFlowChart({ data }: { data: { label: string; saldo: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ left: 0, right: 10, top: 10, bottom: 0 }}>
        <defs>
          <linearGradient id="saldoGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#0f6f4f" stopOpacity={0.35} />
            <stop offset="95%" stopColor="#0f6f4f" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e6e8ec" />
        <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#6b7280" }} axisLine={false} tickLine={false} />
        <YAxis
          tick={{ fontSize: 12, fill: "#6b7280" }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
          width={40}
        />
        <Tooltip formatter={(value) => formatMoney(Number(value ?? 0))} contentStyle={{ borderRadius: 12, border: "1px solid #e6e8ec" }} />
        <Area type="monotone" dataKey="saldo" stroke="#0f6f4f" strokeWidth={2} fill="url(#saldoGradient)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
