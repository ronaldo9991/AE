// Restaurant Leads page — full table with filters + expandable drawer

const { useState: lUseState, useMemo: lUseMemo } = React;

function Leads(){
  const [intent, setIntent] = lUseState("all");
  const [status, setStatus] = lUseState("all");
  const [q, setQ] = lUseState("");
  const [openId, setOpenId] = lUseState(null);

  const rows = lUseMemo(() => {
    return window.MOCK.LEADS.filter(r => {
      if (intent !== "all" && r.intent !== intent) return false;
      if (status !== "all" && r.status !== status) return false;
      if (q) {
        const Q = q.toLowerCase();
        if (![r.owner, r.restaurant, r.city, r.wa, r.id].some(s => s.toLowerCase().includes(Q))) return false;
      }
      return true;
    });
  }, [intent, status, q]);

  const counts = lUseMemo(() => {
    const all = window.MOCK.LEADS;
    return {
      all: all.length,
      new: all.filter(r => r.status === "new").length,
      contacted: all.filter(r => r.status === "contacted").length,
      hot: all.filter(r => r.status === "hot").length,
      converted: all.filter(r => r.status === "converted").length,
    };
  }, []);

  return (
    <div className="px-6 py-5 space-y-5" data-screen-label="03 Restaurant Leads">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="micro text-muted">Pipeline</div>
          <h1 className="font-display text-[26px] font-semibold text-fg leading-tight mt-1">Restaurant Leads</h1>
          <div className="text-muted text-[13px] mt-1">{counts.all.toLocaleString()} total · {counts.hot} hot · {counts.new} unhandled new</div>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-secondary"><IconRefresh size={13}/> Sync from WA</button>
          <button className="btn btn-secondary"><IconDownload size={13}/> Export CSV</button>
          <button className="btn btn-primary"><IconPlus size={13}/> Add lead</button>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { k:"all",       label:"All",        v: counts.all,       tone:"muted" },
          { k:"new",       label:"New",        v: counts.new,       tone:"acc" },
          { k:"contacted", label:"Contacted",  v: counts.contacted, tone:"muted" },
          { k:"hot",       label:"Hot Lead",   v: counts.hot,       tone:"danger" },
          { k:"converted", label:"Converted",  v: counts.converted, tone:"info" },
        ].map(b => (
          <button key={b.k} onClick={() => setStatus(b.k === "all" ? "all" : b.k)}
                  className={"card p-3 text-left transition-colors " + (status === (b.k==="all" ? "all" : b.k) ? "!border-acc/40" : "hover:bg-hover")}>
            <div className="flex items-center justify-between">
              <span className="micro text-muted">{b.label}</span>
              <span className={"w-1.5 h-1.5 rounded-full " + (b.tone==="acc" ? "bg-acc" : b.tone==="danger" ? "bg-danger" : b.tone==="info" ? "bg-info" : "bg-line2")}/>
            </div>
            <div className="font-display text-[22px] tnum mt-1.5 text-fg">{b.v}</div>
          </button>
        ))}
      </div>

      {/* Filter bar */}
      <div className="card p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"><IconSearch size={13}/></span>
          <input value={q} onChange={e => setQ(e.target.value)}
                 placeholder="Search owner, restaurant, city, +44…"
                 className="w-full bg-panel2 border border-line rounded-md pl-9 pr-3 py-2 text-[12.5px] placeholder-muted focus:border-acc/60 focus:outline-none"/>
        </div>

        <Segment label="Intent" value={intent} onChange={setIntent}
                 options={[["all","All"],["new","New Lead"],["hot","Hot Lead"],["support","Support"]]}/>
        <Segment label="Status" value={status} onChange={setStatus}
                 options={[["all","All"],["new","New"],["contacted","Contacted"],["hot","Hot"],["converted","Converted"]]}/>

        <button className="btn btn-secondary"><IconFilter size={12}/> Date range · 30d</button>
        <button className="btn btn-secondary"><IconFilter size={12}/> Markets · 12</button>
        <span className="mono text-[11px] text-muted ml-auto">{rows.length} matching · sorted by newest</span>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="grid grid-cols-[110px_1.2fr_140px_1.4fr_120px_2fr_110px_110px_140px_44px] gap-x-3 px-4 py-2.5 border-b border-line micro text-muted">
          <span>Lead ID</span>
          <span>Owner</span>
          <span>WhatsApp</span>
          <span>Restaurant</span>
          <span>City</span>
          <span>First message</span>
          <span>Intent</span>
          <span>Status</span>
          <span>Added</span>
          <span></span>
        </div>
        <div className="divide-y divide-line">
          {rows.map(r => {
            const intentInfo = intentMap[r.intent];
            const statusInfo = statusMap[r.status];
            const isOpen = openId === r.id;
            return (
              <React.Fragment key={r.id}>
                <div className="grid grid-cols-[110px_1.2fr_140px_1.4fr_120px_2fr_110px_110px_140px_44px] gap-x-3 px-4 py-3 items-center row-hover cursor-pointer"
                     onClick={() => setOpenId(isOpen ? null : r.id)}>
                  <span className="mono text-[11.5px] text-acc">{r.id}</span>
                  <div className="flex items-center gap-2 min-w-0">
                    <ChannelGlyph channel={r.channel}/>
                    <span className="text-[13px] text-fg truncate">{r.owner}</span>
                  </div>
                  <span className="mono text-[11.5px] text-fg tnum truncate">{r.wa}</span>
                  <span className="text-[13px] text-fg truncate">{r.restaurant}</span>
                  <span className="text-[12.5px] text-dim truncate">{r.city}</span>
                  <span className="text-[12.5px] text-dim truncate" title={r.first}>{r.first}</span>
                  <Pill tone={intentInfo.tone}>{intentInfo.label}</Pill>
                  <Pill tone={statusInfo.tone} pulse={statusInfo.pulse}>{statusInfo.label}</Pill>
                  <span className="mono text-[11.5px] text-muted tnum">{relTime(r.added)}</span>
                  <IconChevron size={14} className={"text-muted transition-transform " + (isOpen ? "rotate-90" : "")}/>
                </div>
                {isOpen && <LeadDrawer lead={r}/>}
              </React.Fragment>
            );
          })}
        </div>
        <div className="px-4 py-3 border-t border-line flex items-center justify-between text-[11.5px] text-muted">
          <span>Showing <span className="text-fg mono">{rows.length}</span> of <span className="text-fg mono">{window.MOCK.LEADS.length.toLocaleString()}</span></span>
          <div className="flex items-center gap-1">
            <button className="btn btn-ghost !py-1 !px-2 !text-[11px]">‹ Prev</button>
            <span className="mono">1 / 86</span>
            <button className="btn btn-ghost !py-1 !px-2 !text-[11px]">Next ›</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Segment({ label, value, onChange, options }){
  return (
    <div className="flex items-center gap-2">
      <span className="micro text-muted">{label}</span>
      <div className="flex bg-panel2 border border-line rounded-md p-0.5">
        {options.map(([k,l]) => (
          <button key={k} onClick={() => onChange(k)}
                  className={"px-2.5 py-1 text-[11.5px] rounded-[5px] transition-colors " + (value === k ? "bg-panel text-acc" : "text-muted hover:text-fg")}>
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ----- Drawer: conversation history ----- */
function LeadDrawer({ lead }){
  // Generate a small canned conversation per lead
  const intentInfo = intentMap[lead.intent];
  const convo = [
    { from:"customer", at: lead.added,            body: lead.first },
    { from:"agent",    at: lead.added + 3000,     body: greetingFor(lead) },
    { from:"customer", at: lead.added + 38000,    body: followUpFor(lead) },
    { from:"agent",    at: lead.added + 41000,    body: answerFor(lead) },
  ];
  return (
    <div className="bg-[#0c0c0c] border-t border-line">
      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr]">
        {/* conversation */}
        <div className="p-5 border-r border-line">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="micro text-muted">Conversation</div>
              <div className="text-[14px] text-fg mt-0.5">{lead.restaurant} · {lead.owner}</div>
            </div>
            <div className="flex items-center gap-2">
              <Pill tone={intentInfo.tone}>{intentInfo.label}</Pill>
              <Pill tone="muted">via {lead.channel === "tg" ? "Telegram" : "WhatsApp"}</Pill>
            </div>
          </div>

          <div className="space-y-3">
            {convo.map((m,i) => (
              <div key={i} className={"flex gap-3 " + (m.from === "agent" ? "justify-end" : "")}>
                {m.from === "customer" && (
                  <span className="w-7 h-7 rounded-md bg-panel border border-line flex items-center justify-center mono text-[10px] text-fg shrink-0">
                    {initials(lead.owner)}
                  </span>
                )}
                <div className={"max-w-[78%] p-3 rounded-lg text-[13px] " + (m.from === "agent"
                    ? "bg-acc/10 text-fg border border-acc/30"
                    : "bg-panel2 border border-line text-fg")}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="micro text-muted">{m.from === "agent" ? "AENS · Responder" : lead.owner}</span>
                    {m.from === "agent" && <HermesBadge/>}
                  </div>
                  <div className="text-[13px] text-fg leading-snug">{m.body}</div>
                  <div className="mono text-[10px] text-muted mt-2">{relTime(m.at)}</div>
                </div>
                {m.from === "agent" && (
                  <span className="w-7 h-7 rounded-md bg-acc/15 border border-acc/30 flex items-center justify-center text-acc shrink-0">
                    <IconSparkle size={12}/>
                  </span>
                )}
              </div>
            ))}
          </div>

          <div className="mt-4 card-flat p-2 flex items-center gap-2">
            <input className="flex-1 bg-transparent text-[12.5px] placeholder-muted focus:outline-none px-2" placeholder="Reply manually (override agent)…"/>
            <button className="btn btn-ghost !py-1 !px-2 !text-[11px]"><IconVoice size={12}/></button>
            <button className="btn btn-primary !py-1 !px-3 !text-[11px]">Send</button>
          </div>
        </div>

        {/* meta */}
        <div className="p-5 space-y-4">
          <div>
            <div className="micro text-muted mb-2">Lead metadata</div>
            <dl className="grid grid-cols-2 gap-y-2 text-[12px]">
              <Meta k="Lead ID" v={lead.id} mono/>
              <Meta k="Channel" v={lead.channel === "tg" ? "Telegram" : "WhatsApp"}/>
              <Meta k="Phone"   v={lead.wa} mono/>
              <Meta k="Owner"   v={lead.owner}/>
              <Meta k="Venue"   v={lead.restaurant}/>
              <Meta k="City"    v={lead.city}/>
              <Meta k="Added"   v={relTime(lead.added)} mono/>
              <Meta k="Source"  v="instagram_ad_q2"/>
            </dl>
          </div>

          <div>
            <div className="micro text-muted mb-2">Agent decisions</div>
            <div className="space-y-1.5">
              {[
                { a:"Triage", out:`intent=${lead.intent} · conf=0.94`, ok:true },
                { a:"Responder", out:"sent: greeting + pricing brief", ok:true },
                { a:"Broadcast", out:"tg posted · voice 2.4s", ok:true },
              ].map((s,i) => (
                <div key={i} className="flex items-center justify-between text-[12px]">
                  <span className="text-fg">{s.a}</span>
                  <span className="mono text-[11px] text-acc">{s.out}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="micro text-muted mb-2">Quick actions</div>
            <div className="grid grid-cols-2 gap-2">
              <button className="btn btn-secondary justify-center">Mark hot</button>
              <button className="btn btn-secondary justify-center">Reassign</button>
              <button className="btn btn-secondary justify-center">Re-run agents</button>
              <button className="btn btn-secondary justify-center">Open in TG</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Meta({ k, v, mono }){
  return (
    <>
      <dt className="text-muted">{k}</dt>
      <dd className={"text-fg text-right " + (mono ? "mono tnum text-[11.5px]" : "")}>{v}</dd>
    </>
  );
}

function initials(name){ return name.split(" ").map(p=>p[0]).slice(0,2).join("").toUpperCase(); }

function greetingFor(l){
  if (l.intent === "hot") return `Ciao ${l.owner.split(" ")[0]} — 80 covers/night is well within range. Our team will follow up with exact pricing within 2 hours.`;
  if (l.intent === "support") return `Sending the latest menu PDF now. Anything else you need?`;
  return `Hi ${l.owner.split(" ")[0]}, thanks for reaching out about ${l.restaurant}. AENS plans start at €99/mo per location. Want a 10-min demo?`;
}
function followUpFor(l){
  if (l.intent === "hot") return "Great. We get ~200 orders/day on weekends, will the agent handle that?";
  if (l.intent === "support") return "Got it, thanks. Also do you integrate with our POS?";
  return "Yes please, send a calendar link.";
}
function answerFor(l){
  if (l.intent === "hot") return "Yes — agents are stress-tested up to 600 concurrent. I'm flagging an operator now to walk you through volume pricing.";
  if (l.intent === "support") return "We integrate with Toast, Lightspeed, Square, and Olo today. Which one are you on?";
  return "Here's the link: cal.aens.app/demo — choose any 10-min slot. See you soon!";
}

Object.assign(window, { Leads });
