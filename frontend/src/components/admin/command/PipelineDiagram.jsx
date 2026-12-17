import { useReducedMotion } from "framer-motion";
import { Database, Mail, Server, Users, Webhook } from "lucide-react";

/**
 * Live pipeline of the portfolio backend, drawn in the same style as the public site's
 * architecture diagram: dashed connectors that flow, signals that travel them, and a
 * pulsing core. Every status comes from /health and the newsletter integration report.
 */
const CYCLE = 5;
const PATHS = {
  visit: "M210 64 L210 140",
  db: "M150 224 C150 275 70 270 70 320",
  email: "M210 224 L210 320",
  hooks: "M270 224 C270 275 350 270 350 320",
};

const TONE = { ok: "var(--brand-emerald)", warn: "var(--brand-amber)", off: "var(--subtle)" };

function IconTile({ x, y, size, icon: Icon, tone }) {
  const pad = size * 0.25;
  return (
    <g>
      <rect x={x} y={y} width={size} height={size} rx={size * 0.28} style={{ fill: `color-mix(in srgb, ${tone} 14%, transparent)` }} />
      <Icon x={x + pad} y={y + pad} width={size - pad * 2} height={size - pad * 2} style={{ color: tone }} strokeWidth={2} aria-hidden />
    </g>
  );
}

function Box({ x, y, w, h, highlight }) {
  return (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx={14}
      style={{
        fill: "var(--surface)",
        stroke: highlight ? "url(#cc-stroke)" : "var(--line-strong)",
        strokeWidth: highlight ? 1.6 : 1,
        filter: "drop-shadow(0 6px 14px rgb(11 21 48 / 0.08))",
      }}
    />
  );
}

function Signal({ path, tone, keyTimes, keyPoints, showTimes, showValues }) {
  return (
    <circle r={4.5} style={{ fill: tone, filter: `drop-shadow(0 0 6px ${tone})` }} opacity={0}>
      <animateMotion path={path} dur={`${CYCLE}s`} repeatCount="indefinite" calcMode="linear" keyTimes={keyTimes} keyPoints={keyPoints} />
      <animate attributeName="opacity" dur={`${CYCLE}s`} repeatCount="indefinite" calcMode="discrete" keyTimes={showTimes} values={showValues} />
    </circle>
  );
}

/** A signal that runs the path once, starting at fraction `t` of the cycle; inbound runs it end → start. */
const travel = (t, inbound = false) => ({
  keyTimes: `0;${t};${t + 0.25};1`,
  keyPoints: inbound ? "1;1;0;0" : "0;0;1;1",
  showTimes: `0;${t};${t + 0.25}`,
  showValues: "0;1;0",
});

/**
 * @param {object} props
 * @param {boolean|null} props.apiOk       /health answered (null = still checking)
 * @param {boolean|null} props.dbOk        database reported connected
 * @param {object|null}  props.integration newsletter integration block from /admin/newsletter/overview
 * @param {number|null}  props.visitorsToday
 * @param {string}       props.lastWebhook relative time of the last Resend webhook, if any
 */
export default function PipelineDiagram({ apiOk, dbOk, integration, visitorsToday, lastWebhook }) {
  const reduce = useReducedMotion();
  const animate = !reduce && apiOk !== false;
  const state = (ok) => (ok == null ? "off" : ok ? "ok" : "warn");

  const nodes = [
    { id: "db", x: 10, label: "Database", sub: dbOk == null ? "checking…" : dbOk ? "connected" : "unreachable", icon: Database, status: state(dbOk) },
    {
      id: "email",
      x: 150,
      label: "Resend",
      sub: integration == null ? "checking…" : integration.resend_configured ? "email ready" : "not configured",
      icon: Mail,
      status: integration == null ? "off" : state(integration.resend_configured),
    },
    {
      id: "hooks",
      x: 290,
      label: "Webhooks",
      sub: integration == null ? "checking…" : !integration.webhook_configured ? "not set up" : lastWebhook ? `last ${lastWebhook}` : "waiting",
      icon: Webhook,
      status: integration == null ? "off" : state(integration.webhook_configured),
    },
  ];
  const summary = `Pipeline: visitors reach the portfolio API (${apiOk ? "online" : apiOk === false ? "offline" : "checking"}), which stores data in the database (${nodes[0].sub}), sends email through Resend (${nodes[1].sub}) and receives delivery webhooks (${nodes[2].sub}).`;

  return (
    <svg viewBox="0 0 420 412" className="h-auto w-full" role="img" aria-label={summary}>
      <defs>
        <linearGradient id="cc-stroke" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--brand-blue)" />
          <stop offset="100%" stopColor="var(--brand-violet)" />
        </linearGradient>
        <marker id="cc-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 1 L9 5 L0 9 z" style={{ fill: "var(--line-strong)" }} />
        </marker>
      </defs>

      {Object.entries(PATHS).map(([id, d]) => (
        <path key={id} d={d} fill="none" markerEnd="url(#cc-arrow)" strokeDasharray="5 5" style={{ stroke: "var(--line-strong)", strokeWidth: 1.4 }}>
          {animate && <animate attributeName="stroke-dashoffset" from="20" to="0" dur="1.2s" repeatCount="indefinite" />}
        </path>
      ))}
      <text x={220} y={106} className="font-mono" style={{ fill: "var(--subtle)", fontSize: 10 }}>requests</text>

      {/* visitors */}
      <Box x={130} y={8} w={160} h={56} />
      <IconTile x={144} y={22} size={28} icon={Users} tone="var(--brand-blue)" />
      <text x={182} y={33} className="font-display" style={{ fill: "var(--ink)", fontSize: 13, fontWeight: 600 }}>Visitors</text>
      <text x={182} y={49} style={{ fill: "var(--subtle)", fontSize: 10 }}>{visitorsToday == null ? "—" : `${visitorsToday.toLocaleString()} today`}</text>

      {/* API core */}
      <Box x={100} y={140} w={220} h={84} highlight />
      {animate && (
        <rect x={100} y={140} width={220} height={84} rx={14} fill="none" style={{ stroke: "var(--brand-blue)" }} strokeWidth={1.5}>
          <animate attributeName="opacity" values="0.5;0;0.5" dur="2.5s" repeatCount="indefinite" />
        </rect>
      )}
      <IconTile x={116} y={162} size={40} icon={Server} tone="var(--brand-blue)" />
      <text x={168} y={178} className="font-display" style={{ fill: "var(--ink)", fontSize: 15, fontWeight: 600 }}>Portfolio API</text>
      <text x={168} y={196} className="font-mono" style={{ fill: "var(--subtle)", fontSize: 10 }}>validate · store · notify</text>
      <circle cx={174} cy={207.5} r={3} style={{ fill: TONE[state(apiOk)] }} />
      <text x={182} y={211} className="font-mono" style={{ fill: TONE[state(apiOk)], fontSize: 9, letterSpacing: 1 }}>
        {apiOk == null ? "CHECKING" : apiOk ? "ONLINE" : "OFFLINE"}
      </text>

      {nodes.map(({ id, x, label, sub, icon, status }) => (
        <g key={id}>
          <Box x={x} y={320} w={120} h={84} />
          <IconTile x={x + 46} y={332} size={28} icon={icon} tone={status === "ok" ? "var(--brand-violet)" : TONE[status]} />
          <circle cx={x + 108} cy={332} r={3.5} style={{ fill: TONE[status] }} />
          <text x={x + 60} y={378} textAnchor="middle" className="font-display" style={{ fill: "var(--ink)", fontSize: 13, fontWeight: 600 }}>{label}</text>
          <text x={x + 60} y={393} textAnchor="middle" style={{ fill: "var(--subtle)", fontSize: 10 }}>{sub}</text>
        </g>
      ))}

      {animate && (
        <g>
          <Signal path={PATHS.visit} tone="var(--brand-blue)" keyTimes="0;0.18;1" keyPoints="0;1;1" showTimes="0;0.18" showValues="1;0" />
          {dbOk && <Signal path={PATHS.db} tone="var(--brand-cyan)" {...travel(0.22)} />}
          {integration?.resend_configured && <Signal path={PATHS.email} tone="var(--brand-violet)" {...travel(0.45)} />}
          {integration?.webhook_configured && <Signal path={PATHS.hooks} tone="var(--brand-violet)" {...travel(0.65, true)} />}
        </g>
      )}
    </svg>
  );
}
