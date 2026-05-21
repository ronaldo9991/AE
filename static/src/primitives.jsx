// Shared primitives: icons, badges, cards, etc.
// All exposed to window for cross-script use.

const { useState, useEffect, useRef, useMemo } = React;

/* =========================================================
   Icons (inline SVG, 16px default). Stroke-based, lucide-ish.
   ========================================================= */
const ico = (path, opts={}) => function Icon({ size=16, className="", strokeWidth=1.6, fill="none" }){
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth={strokeWidth}
         strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {path}
    </svg>
  );
};

const IconDash    = ico(<><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></>);
const IconFeed    = ico(<><path d="M4 12h3l2-7 3 14 2-8 2 4h4"/></>);
const IconLeads   = ico(<><path d="M4 6h16M4 12h16M4 18h10"/></>);
const IconTrace   = ico(<><circle cx="5" cy="6" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 6h3l2 6h3l2 6"/></>);
const IconTG      = ico(<><path d="M21 4 3 11l6 2 2 7 4-5 5 4z"/></>);
const IconSettings= ico(<><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></>);
const IconSearch  = ico(<><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></>);
const IconArrowUp = ico(<><path d="M12 19V5M5 12l7-7 7 7"/></>);
const IconArrowR  = ico(<><path d="M5 12h14M12 5l7 7-7 7"/></>);
const IconBell    = ico(<><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/></>);
const IconChevron = ico(<><path d="m9 18 6-6-6-6"/></>);
const IconChevDown= ico(<><path d="m6 9 6 6 6-6"/></>);
const IconClose   = ico(<><path d="M18 6 6 18M6 6l12 12"/></>);
const IconCheck   = ico(<><path d="M20 6 9 17l-5-5"/></>);
const IconCopy    = ico(<><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></>);
const IconDownload= ico(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></>);
const IconFilter  = ico(<><path d="M3 5h18M6 12h12M10 19h4"/></>);
const IconPlay    = ico(<><path d="M6 4v16l14-8z" fill="currentColor" stroke="none"/></>);
const IconSparkle = ico(<><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/></>);
const IconVoice   = ico(<><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></>);
const IconRefresh = ico(<><path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/></>);
const IconPlus    = ico(<><path d="M12 5v14M5 12h14"/></>);
const IconExternal= ico(<><path d="M15 3h6v6M10 14 21 3M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/></>);
const IconWa      = ico(<>
  <path d="M20.5 11.5a8.5 8.5 0 0 1-12.7 7.4L3 20.5l1.7-4.7A8.5 8.5 0 1 1 20.5 11.5Z"/>
  <path d="M8.5 9.5c.3-1 1-1.5 1.7-1.5.7 0 .9.4 1.2 1.1.3.7-.4 1.1-.2 1.6.4 1 1.5 2.2 2.6 2.6.5.2.9-.5 1.6-.2.7.3 1.1.5 1.1 1.2 0 .7-.5 1.4-1.5 1.7-2.1.5-6.5-3.9-6-6Z"/>
</>);

/* =========================================================
   Status / intent pills
   ========================================================= */
function Pill({ tone="muted", children, dot=true, pulse=false, className="" }){
  const map = {
    acc:    { bg:"rgba(0,255,136,0.10)",  fg:"#7CFFBE", d:"#00ff88" },
    danger: { bg:"rgba(255,59,59,0.12)",  fg:"#FF8A8A", d:"#ff3b3b" },
    warn:   { bg:"rgba(255,176,32,0.12)", fg:"#FFD27A", d:"#ffb020" },
    info:   { bg:"rgba(90,169,255,0.12)", fg:"#9CC7FF", d:"#5aa9ff" },
    muted:  { bg:"rgba(255,255,255,0.04)",fg:"#9a9a9a", d:"#666"    },
    mono:   { bg:"rgba(255,255,255,0.04)",fg:"#cfcfcf", d:"#888"    },
  };
  const c = map[tone] || map.muted;
  return (
    <span className={"pill " + className} style={{ background:c.bg, color:c.fg }}>
      {dot && <span className="dot" style={{ background:c.d, boxShadow: pulse ? `0 0 0 0 ${c.d}` : "none" }} />}
      {children}
    </span>
  );
}

const intentMap = {
  new:     { tone:"acc",    label:"New Lead" },
  hot:     { tone:"danger", label:"Hot Lead" },
  support: { tone:"info",   label:"Support" },
};
const statusMap = {
  new:        { tone:"acc",    label:"New" },
  contacted:  { tone:"muted",  label:"Contacted" },
  hot:        { tone:"danger", label:"Hot Lead", pulse:true },
  converted:  { tone:"info",   label:"Converted" },
};

/* =========================================================
   Section header + cards
   ========================================================= */
function SectionHeader({ eyebrow, title, right, status }){
  return (
    <div className="flex items-end justify-between mb-3">
      <div>
        <div className="micro text-muted flex items-center gap-2">
          <span>{eyebrow}</span>
          {status && (
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-acc" style={{ boxShadow:"0 0 8px #00ff88" }} />
              <span className="text-acc">{status}</span>
            </span>
          )}
        </div>
        <div className="text-[15px] font-medium text-fg mt-0.5">{title}</div>
      </div>
      {right}
    </div>
  );
}

/* =========================================================
   Hermes / AENS marks
   ========================================================= */
function AensMark({ size=22 }){
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="aensg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#00ff88"/><stop offset="1" stopColor="#0d5c3b"/>
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="8" fill="#0a0a0a" stroke="url(#aensg)"/>
      <path d="M9 22 L16 8 L23 22 M11.5 18 H20.5" stroke="#00ff88" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      <circle cx="16" cy="8" r="1.6" fill="#00ff88"/>
    </svg>
  );
}
function HermesBadge({ size=14 }){
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md mono"
          style={{ fontSize:10, background:"rgba(0,255,136,0.07)", color:"#7CFFBE", border:"1px solid rgba(0,255,136,0.20)" }}>
      <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
        <path d="M3 13 L8 3 L13 13 M5 10 H11" stroke="#00ff88" strokeWidth="1.4" strokeLinecap="round"/>
      </svg>
      HERMES
    </span>
  );
}

/* =========================================================
   Channel glyph
   ========================================================= */
function ChannelGlyph({ channel }){
  if (channel === "tg") {
    return (
      <span className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background:"rgba(90,169,255,0.10)", color:"#5aa9ff" }}>
        <IconTG size={12}/>
      </span>
    );
  }
  return (
    <span className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background:"rgba(0,255,136,0.10)", color:"#00ff88" }}>
      <IconWa size={12}/>
    </span>
  );
}

/* =========================================================
   Mini sparkline
   ========================================================= */
function Sparkline({ data, color="#00ff88", height=28, width=120 }){
  const min = Math.min(...data), max = Math.max(...data);
  const dx = width / (data.length - 1);
  const norm = v => height - 2 - ((v - min) / Math.max(1, max - min)) * (height - 4);
  const pts = data.map((v,i) => `${i*dx},${norm(v)}`).join(" ");
  const area = `0,${height} ${pts} ${width},${height}`;
  return (
    <svg width={width} height={height} className="overflow-visible">
      <polygon points={area} fill={color} opacity="0.10"/>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx={(data.length-1)*dx} cy={norm(data[data.length-1])} r="2.2" fill={color}/>
    </svg>
  );
}

/* =========================================================
   Live clock
   ========================================================= */
function LiveClock(){
  const [t, setT] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setT(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="mono tnum">{clockHHMMSS(t)}</span>;
}

/* =========================================================
   Tiny status bar at top (system telemetry)
   ========================================================= */
function TopBar({ page, onSearch }){
  return (
    <div className="h-12 border-b border-line bg-panel2/60 backdrop-blur sticky top-0 z-30 flex items-center px-5 gap-5">
      <div className="flex items-center gap-2 text-[12px] text-muted">
        <span className="micro text-acc">AENS // OPS</span>
        <span className="text-line2">/</span>
        <span className="text-fg">{page}</span>
      </div>

      <div className="flex-1 max-w-[440px] ml-4">
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"><IconSearch size={13}/></span>
          <input
            placeholder="Search leads, traces, agents, restaurants…"
            className="w-full bg-panel border border-line rounded-md pl-9 pr-16 py-1.5 text-[12.5px] placeholder-muted focus:border-acc/60 focus:outline-none transition-colors"
            onChange={e => onSearch && onSearch(e.target.value)}
          />
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 mono text-[10px] text-muted border border-line2 rounded px-1.5 py-0.5">⌘K</span>
        </div>
      </div>

      <div className="ml-auto flex items-center gap-5 text-[11.5px] text-muted mono tnum">
        <Telemetry label="LAT" value="142ms" tone="acc"/>
        <Telemetry label="Q" value="0"     tone="acc"/>
        <Telemetry label="MODEL" value="hermes-l-4"     tone="muted"/>
        <span className="hidden md:inline"><LiveClock/></span>
        <span className="w-px h-5 bg-line2"/>
        <button className="btn btn-ghost !py-1 !px-2" title="Notifications"><IconBell size={14}/></button>
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-md bg-panel border border-line flex items-center justify-center text-[11px] mono">OP</span>
        </div>
      </div>
    </div>
  );
}

function Telemetry({ label, value, tone="muted" }){
  const c = tone === "acc" ? "text-acc" : "text-fg";
  return (
    <span className="flex items-center gap-1.5">
      <span className="micro text-muted">{label}</span>
      <span className={c}>{value}</span>
    </span>
  );
}

/* =========================================================
   Empty / placeholder block
   ========================================================= */
function PlaceholderImage({ label="image", className="" }){
  return (
    <div className={"relative overflow-hidden rounded-md " + className} style={{ background:"#0d0d0d", border:"1px dashed #2a2a2a" }}>
      <div className="absolute inset-0 opacity-30" style={{
        backgroundImage:"linear-gradient(45deg, #1a1a1a 25%, transparent 25%, transparent 75%, #1a1a1a 75%), linear-gradient(45deg, #1a1a1a 25%, #0d0d0d 25%, #0d0d0d 75%, #1a1a1a 75%)",
        backgroundSize: "16px 16px",
        backgroundPosition: "0 0, 8px 8px"
      }}/>
      <div className="absolute inset-0 flex items-center justify-center micro text-muted">{label}</div>
    </div>
  );
}

Object.assign(window, {
  // Icons
  IconDash, IconFeed, IconLeads, IconTrace, IconTG, IconSettings, IconSearch,
  IconArrowUp, IconArrowR, IconBell, IconChevron, IconChevDown, IconClose, IconCheck, IconCopy,
  IconDownload, IconFilter, IconPlay, IconSparkle, IconVoice, IconRefresh, IconPlus, IconExternal, IconWa,
  // Components
  Pill, intentMap, statusMap, SectionHeader, AensMark, HermesBadge,
  ChannelGlyph, Sparkline, LiveClock, TopBar, Telemetry, PlaceholderImage,
});
