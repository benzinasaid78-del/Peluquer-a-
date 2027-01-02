"use client";
import { useState } from "react";

/** Gráficos SVG ligeros, sin librería: bundle pequeño y carga rápida en móviles baratos. */
export function AreaChart({ data, labels, format }: { data: number[]; labels: string[]; format: (v: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  const w = 560, h = 180, pad = 8;
  const max = Math.max(...data, 1) * 1.15;
  const pts = data.map((v, i) => [pad + (i * (w - pad * 2)) / Math.max(data.length - 1, 1), h - 24 - (v / max) * (h - 48)] as const);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1][0]},${h - 24} L${pts[0][0]},${h - 24} Z`;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" onMouseLeave={() => setHover(null)}>
        {[0.25, 0.55, 0.85].map((f) => <line key={f} x1={pad} x2={w - pad} y1={h * f} y2={h * f} stroke="#f0f0f2" strokeWidth="1" />)}
        <path d={area} fill="#0f766e" opacity="0.08" />
        <path d={line} fill="none" stroke="#0f766e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <g key={i}>
            <rect x={p[0] - 22} y={0} width={44} height={h} fill="transparent" onMouseEnter={() => setHover(i)} />
            {hover === i && <circle cx={p[0]} cy={p[1]} r="4" fill="#fff" stroke="#0f766e" strokeWidth="2" />}
            <text x={p[0]} y={h - 6} textAnchor="middle" fontSize="11" fill="#a1a1aa">{labels[i]}</text>
          </g>
        ))}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-xs font-medium text-white shadow-pop" style={{ left: `${(pts[hover][0] / w) * 100}%` }}>
          {labels[hover]} · {format(data[hover])}
        </div>
      )}
    </div>
  );
}

export function BarChart({ data, labels, format }: { data: number[]; labels: string[]; format: (v: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data, 1);
  return (
    <div>
      <div className="flex h-36 items-end gap-2 sm:gap-3">
        {data.map((v, i) => (
          <div key={i} className="group relative flex flex-1 flex-col items-center justify-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            {hover === i && <span className="absolute -top-1 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-[11px] font-medium text-white shadow-pop">{format(v)}</span>}
            <div className="w-full max-w-10 rounded-t-md transition-all duration-300" style={{ height: `${Math.max((v / max) * 112, 3)}px`, background: hover === i ? "#0f766e" : "#d4d4d8" }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3">{labels.map((l, i) => <span key={i} className="flex-1 text-center text-[11px] text-zinc-400">{l}</span>)}</div>
    </div>
  );
}

export function Donut({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  const r = 52, c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 128 128" className="h-32 w-32 -rotate-90">
        <circle cx="64" cy="64" r={r} fill="none" stroke="#f4f4f5" strokeWidth="14" />
        {parts.map((p) => {
          const frac = p.value / total; const dash = `${frac * c} ${c}`; const off = -acc * c; acc += frac;
          return <circle key={p.label} cx="64" cy="64" r={r} fill="none" stroke={p.color} strokeWidth="14" strokeDasharray={dash} strokeDashoffset={off} />;
        })}
      </svg>
      <ul className="space-y-2 text-sm">
        {parts.map((p) => <li key={p.label} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} /><span className="text-ink-2">{p.label}</span><span className="font-semibold">{p.value}</span></li>)}
      </ul>
    </div>
  );
}
