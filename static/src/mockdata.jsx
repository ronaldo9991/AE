// REAL data loader. Replaces the design-bundle mockdata.jsx.
// All data is fetched from the FastAPI backend on the same origin.
// Components read window.MOCK.* (kept for compatibility); this loader
// keeps it fresh by polling /api/* every few seconds.

const POLL_MS = 4000;

async function safeJSON(path) {
  try {
    const r = await fetch(path, { cache: "no-store" });
    if (!r.ok) return null;
    return await r.json();
  } catch (_) {
    return null;
  }
}

function shapeLead(row) {
  return {
    id: row.id,
    owner: row.owner || "Unknown",
    wa: row.wa || row.phone || "",
    restaurant: row.restaurant || "—",
    city: row.city || "—",
    cuisine: row.cuisine || "",
    first: row.first || row.preview || "",
    preview: row.preview || row.first || "",
    intent: row.intent || "new",
    status: row.status || "new",
    score: row.score || 0,
    channel: row.channel || "wa",
    added: row.added || Date.now(),
    ts: row.ts || row.added || Date.now(),
    language: row.language || "en",
  };
}

const SEED = {
  LEADS: [],
  FEED: [],
  AGENT_LOG: [],
  TG_FEED: [],
  RAW_TRACES: [],
  TRACE: null,
  STATS: {
    totalLeads:  { value: 0, delta: "—",   trend: "up" },
    active:      { value: 0, delta: "live", trend: "live" },
    autoReplies: { value: 0, delta: "—",   trend: "up" },
    hot:         { value: 0, delta: "—",   trend: "alert" },
  },
};

window.MOCK = SEED;

async function refreshAll() {
  const [leadsResp, statsResp, tracesResp, tgResp, traceResp] = await Promise.all([
    safeJSON("/api/leads?limit=60"),
    safeJSON("/api/stats"),
    safeJSON("/api/traces?limit=120"),
    safeJSON("/api/telegram/feed?limit=20"),
    safeJSON("/api/trace/latest"),
  ]);

  if (leadsResp && Array.isArray(leadsResp.leads)) {
    window.MOCK.LEADS = leadsResp.leads.map(shapeLead);
    window.MOCK.FEED = window.MOCK.LEADS.slice(0, 14).map((l, i) => ({
      ...l, preview: l.first, ts: l.ts || l.added, seq: 1000 - i,
    }));
  }

  if (statsResp) {
    window.MOCK.STATS = {
      totalLeads:  statsResp.totalLeads  || SEED.STATS.totalLeads,
      active:      statsResp.active      || SEED.STATS.active,
      autoReplies: statsResp.autoReplies || SEED.STATS.autoReplies,
      hot:         statsResp.hot         || SEED.STATS.hot,
    };
  }

  if (tracesResp) {
    window.MOCK.AGENT_LOG = tracesResp.log || [];
    window.MOCK.RAW_TRACES = tracesResp.traces || [];
  }

  if (tgResp && Array.isArray(tgResp.posts)) {
    window.MOCK.TG_FEED = tgResp.posts.map(p => ({
      id: p.id, lead: p.lead, owner: p.owner, restaurant: p.restaurant,
      city: p.city, intent: p.intent || "new", voice: p.voice || "sent",
      ago: p.ago || "—",
    }));
  }

  if (traceResp && traceResp.trace) {
    window.MOCK.TRACE = traceResp.trace;
  }

  window.dispatchEvent(new CustomEvent("aens:data"));
}

refreshAll();
setInterval(refreshAll, POLL_MS);

function relTime(ts){
  const s = Math.max(1, Math.floor((Date.now() - ts)/1000));
  if (s < 60) return s + "s ago";
  const m = Math.floor(s/60);
  if (m < 60) return m + "m ago";
  const h = Math.floor(m/60);
  if (h < 24) return h + "h ago";
  return Math.floor(h/24) + "d ago";
}
function clockHHMMSS(d = new Date()){
  const p = n => String(n).padStart(2,"0");
  return `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} UTC`;
}
window.relTime = relTime;
window.clockHHMMSS = clockHHMMSS;
window.AENS_API = { refreshAll, safeJSON };
