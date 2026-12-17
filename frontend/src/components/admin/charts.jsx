/**
 * Small dependency-free charts for the newsletter workspace.
 *
 * Series colours are a fixed, ordered palette validated for colour-blind separation and
 * contrast on both admin surfaces. Axes and gridlines use theme tokens; colour only marks
 * the series, and every chart has a legend plus a screen-reader table.
 */
import { useId, useState } from "react";
import { motion } from "framer-motion";
import { EASE } from "./motionPresets";

const SERIES = ["#3987e5", "#d95926", "#199e70"];

export function Legend({ items }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
      {items.map((item, i) => (
        <li key={item} className="flex items-center gap-1.5">
          <span aria-hidden className="h-2 w-2 rounded-full" style={{ backgroundColor: SERIES[i] }} />
          {item}
        </li>
      ))}
    </ul>
  );
}

const shortDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });

/** Daily line chart. `series` = [{ key, label }], `data` = [{ date, [key]: number }]. */
export function TrendChart({ data, series, label }) {
  const [hover, setHover] = useState(null);
  const gradId = useId().replace(/:/g, "");
  const W = 640;
  const H = 200;
  const pad = { top: 12, right: 12, bottom: 24, left: 30 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const peak = Math.max(1, ...data.flatMap((d) => series.map((s) => d[s.key] || 0)));
  const top = peak <= 4 ? 4 : Math.ceil(peak / 4) * 4; // whole-number gridlines
  const x = (i) => pad.left + (data.length > 1 ? (i / (data.length - 1)) * innerW : innerW / 2);
  const y = (v) => pad.top + innerH - (v / top) * innerH;
  const path = (key) => data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d[key] || 0).toFixed(1)}`).join(" ");
  const area = (key) => `${path(key)} L${x(data.length - 1).toFixed(1)},${pad.top + innerH} L${x(0).toFixed(1)},${pad.top + innerH} Z`;
  const ticks = [0, top / 2, top];
  const labelAt = [0, Math.floor((data.length - 1) / 2), data.length - 1];
  const active = hover === null ? null : data[hover];

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth="1" strokeDasharray={t === 0 ? undefined : "3 4"} />
            <text x={pad.left - 8} y={y(t) + 3} textAnchor="end" fontSize="10" fill="var(--subtle)" fontFamily="var(--font-mono)">
              {t}
            </text>
          </g>
        ))}
        {labelAt.map((i) => (
          <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} fontSize="10" fill="var(--subtle)" fontFamily="var(--font-mono)">
            {shortDate(data[i].date)}
          </text>
        ))}
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={SERIES[0]} stopOpacity="0.22" />
            <stop offset="100%" stopColor={SERIES[0]} stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path
          d={area(series[0].key)}
          fill={`url(#${gradId})`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.5, ease: EASE }}
        />
        {series.map((s, i) => (
          <motion.path
            key={s.key}
            d={path(s.key)}
            fill="none"
            stroke={SERIES[i]}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2, delay: 0.1 + i * 0.15, ease: EASE }}
          />
        ))}
        {active && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + innerH} stroke="var(--line-strong)" strokeWidth="1" strokeDasharray="3 3" />
            {series.map((s, i) => (
              <circle key={s.key} cx={x(hover)} cy={y(active[s.key] || 0)} r="4.5" fill={SERIES[i]} stroke="var(--surface)" strokeWidth="2" />
            ))}
          </g>
        )}
        {/* One hit column per day, wider than the marks. */}
        {data.map((d, i) => (
          <rect
            key={d.date}
            x={x(i) - innerW / data.length / 2}
            y={pad.top}
            width={innerW / data.length}
            height={innerH}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
          />
        ))}
      </svg>
      {active && (
        <div
          role="status"
          className="pointer-events-none absolute top-1 z-10 w-max -translate-x-1/2 rounded-lg border border-line bg-surface/95 px-3 py-2 text-[11px] shadow-[var(--shadow-card-hover)] backdrop-blur transition-[left] duration-150 ease-out"
          style={{ left: `${Math.min(88, Math.max(12, (x(hover) / W) * 100))}%` }}
        >
          <p className="mb-1 font-semibold text-ink">{shortDate(active.date)}</p>
          {series.map((s, i) => (
            <p key={s.key} className="flex items-center gap-1.5 text-ink/80">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: SERIES[i] }} />
              {s.label}: <span className="font-semibold tabular-nums text-ink">{active[s.key] || 0}</span>
            </p>
          ))}
        </div>
      )}
      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th>Date</th>
            {series.map((s) => (
              <th key={s.key}>{s.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <td>{d.date}</td>
              {series.map((s) => (
                <td key={s.key}>{d[s.key] || 0}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Horizontal percentage bars (0–100) grouped per row. `rows` = [{ id, title, values: [n|null] }]. */
export function RateBars({ rows, series }) {
  return (
    <ul className="space-y-4">
      {rows.map((row) => (
        <li key={row.id}>
          <p className="mb-1.5 truncate text-xs font-semibold text-ink">{row.title}</p>
          <div className="space-y-1">
            {series.map((name, i) => {
              const value = row.values[i];
              return (
                <div key={name} className="flex items-center gap-2" title={`${name}: ${value == null ? "not reported" : `${value}%`}`}>
                  <span className="sr-only">{name}</span>
                  <div className="h-2 flex-1 rounded-r bg-surface-2">
                    {value != null && (
                      <motion.div
                        className="h-2 origin-left rounded-r"
                        style={{ width: `${Math.min(100, Math.max(value, 0.5))}%`, backgroundColor: SERIES[i] }}
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.9, delay: i * 0.08, ease: EASE }}
                      />
                    )}
                  </div>
                  <span className="w-11 shrink-0 text-right text-[11px] tabular-nums text-ink/80">{value == null ? "—" : `${value}%`}</span>
                </div>
              );
            })}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Single-hue magnitude bars for a funnel (sent → delivered → opened → clicked). */
export function FunnelBars({ steps }) {
  const peak = Math.max(1, ...steps.map((s) => s.value || 0));
  return (
    <ul className="space-y-2.5">
      {steps.map((step) => (
        <li key={step.label} className="flex items-center gap-3 text-xs" title={`${step.label}: ${step.value ?? "not reported"}`}>
          <span className="w-20 shrink-0 text-muted">{step.label}</span>
          <div className="h-2.5 flex-1 rounded-r bg-surface-2">
            {step.value != null && step.value > 0 && (
              <motion.div
                className="h-2.5 origin-left rounded-r"
                style={{ width: `${(step.value / peak) * 100}%`, backgroundColor: SERIES[0] }}
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.9, ease: EASE }}
              />
            )}
          </div>
          <span className="w-24 shrink-0 text-right tabular-nums text-ink">
            {step.value == null ? "—" : step.value.toLocaleString()}
            {step.rate != null && <span className="ml-1.5 text-[10px] text-subtle">{step.rate}%</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Share-of-total donut. Segments draw in on mount; hovering or focusing a legend row (or a
 * segment) highlights it and shows its count in the centre. `data` = [{ label, count }].
 */
export function DonutChart({ data, colors, label }) {
  const [active, setActive] = useState(null);
  const total = data.reduce((acc, item) => acc + item.count, 0) || 1;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const focus = active === null ? null : data[active];
  const lengths = data.map((item) => (item.count / total) * circumference);
  const offsets = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0));

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" role="img" aria-label={label} onMouseLeave={() => setActive(null)}>
          <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--surface-2)" strokeWidth="9" />
          {data.map((item, idx) => {
            const length = lengths[idx];
            const offset = offsets[idx];
            const dim = active !== null && active !== idx;
            return (
              <motion.circle
                key={item.label}
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={colors[idx % colors.length]}
                strokeDashoffset={-offset}
                initial={{ strokeDasharray: `0 ${circumference}` }}
                animate={{ strokeDasharray: `${Math.max(0, length - 0.8)} ${circumference}`, strokeWidth: active === idx ? 12 : 9, opacity: dim ? 0.35 : 1 }}
                transition={{ duration: 0.9, delay: 0.1 + idx * 0.08, ease: EASE, strokeWidth: { duration: 0.2 }, opacity: { duration: 0.2 } }}
                onMouseEnter={() => setActive(idx)}
                className="cursor-pointer"
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-xl font-bold tabular-nums text-ink">{focus ? focus.count : total}</span>
          <span className="max-w-[5.5rem] truncate font-mono text-[9px] uppercase tracking-widest text-subtle">{focus ? focus.label : "Total"}</span>
        </div>
      </div>
      <ul className="w-full flex-1 space-y-1">
        {data.map((item, idx) => {
          const pct = ((item.count / total) * 100).toFixed(1);
          return (
            <li
              key={item.label}
              tabIndex={0}
              onMouseEnter={() => setActive(idx)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(idx)}
              onBlur={() => setActive(null)}
              className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[11px] leading-none transition-colors ${active === idx ? "bg-surface-2" : ""}`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: colors[idx % colors.length] }} />
                <span className="truncate font-medium text-muted">{item.label}</span>
              </span>
              <span className="shrink-0 font-mono font-bold text-ink">
                {item.count} <span className="text-[9px] font-normal text-subtle">({pct}%)</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
