// Restaurant Leads page — full table with filters + expandable drawer + add-owner form

const { useState: lUseState, useMemo: lUseMemo, useEffect: lUseEffect } = React;

function Leads(){
  const [intent, setIntent] = lUseState("all");
  const [status, setStatus] = lUseState("all");
  const [q, setQ] = lUseState("");
  const [openId, setOpenId] = lUseState(null);
  const [leads, setLeads] = lUseState(window.MOCK.LEADS || []);
  const [showAdd, setShowAdd] = lUseState(false);

  lUseEffect(() => {
    const onData = () => setLeads([...(window.MOCK.LEADS || [])]);
    onData();
    window.addEventListener("aens:data", onData);
    return () => window.removeEventListener("aens:data", onData);
  }, []);

  const rows = lUseMemo(() => {
    return leads.filter(r => {
      if (intent !== "all" && r.intent !== intent) return false;
      if (status !== "all" && r.status !== status) return false;
      if (q) {
        const Q = q.toLowerCase();
        if (![r.owner, r.restaurant, r.city, r.wa, r.id].some(s => (s || "").toLowerCase().includes(Q))) return false;
      }
      return true;
    });
  }, [intent, status, q, leads]);

  const counts = lUseMemo(() => ({
    all: leads.length,
    new: leads.filter(r => r.status === "new").length,
    contacted: leads.filter(r => r.status === "contacted").length,
    hot: leads.filter(r => r.status === "hot").length,
    converted: leads.filter(r => r.status === "converted").length,
  }), [leads]);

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
          <button className="btn btn-secondary" onClick={() => window.AENS_API?.refreshAll()}><IconRefresh size={13}/> Sync from WA</button>
          <button className="btn btn-secondary"><IconDownload size={13}/> Export CSV</button>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}><IconPlus size={13}/> Add WhatsApp Owner</button>
        </div>
      </div>

      {showAdd && <AddOwnerModal onClose={() => setShowAdd(false)} onSaved={() => window.AENS_API?.refreshAll()}/>}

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
          <span>Showing <span className="text-fg mono">{rows.length}</span> of <span className="text-fg mono">{leads.length.toLocaleString()}</span></span>
          <div className="flex items-center gap-1">
            <span className="mono text-[10.5px] text-muted">live · auto-refresh</span>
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

/* ----- Drawer: real conversation history from /api/leads/{phone} ----- */
function LeadDrawer({ lead }){
  const intentInfo = intentMap[lead.intent];
  const [data, setData] = lUseState(null);

  lUseEffect(() => {
    let cancelled = false;
    (async () => {
      const j = await window.AENS_API?.safeJSON(`/api/leads/${lead.phone}`);
      if (!cancelled) setData(j || { history: [], traces: [] });
    })();
    return () => { cancelled = true; };
  }, [lead.phone]);

  const convo = (data?.history || []).map(m => ({
    from: m.role === "user" ? "customer" : "agent",
    at: new Date(m.created_at).getTime(),
    body: m.content,
    channel: m.channel,
  }));
  if (convo.length === 0) {
    convo.push({ from: "customer", at: lead.added, body: lead.first || "(no message yet)" });
  }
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
              <Meta k="Score"   v={`${lead.score}/10`} mono/>
            </dl>
          </div>

          <div>
            <div className="micro text-muted mb-2">Agent decisions (live trace)</div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {(data?.traces || []).slice(0,6).map((t, i) => (
                <div key={i} className="flex items-center justify-between text-[12px] gap-2">
                  <span className="text-fg truncate">{t.agent_name}</span>
                  <span className="mono text-[11px] text-acc truncate">{t.tool_called || t.thought?.slice(0,40) || "—"}</span>
                </div>
              ))}
              {(!data?.traces || data.traces.length === 0) && (
                <div className="text-[11.5px] text-muted">No traces yet for this lead.</div>
              )}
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

function initials(name){ return (name||"?").split(" ").map(p=>p[0]).slice(0,2).join("").toUpperCase(); }

/* ----- Add Owner modal ----- */
function AddOwnerModal({ onClose, onSaved }){
  const [phone, setPhone] = lUseState("");
  const [ownerName, setOwnerName] = lUseState("");
  const [restaurant, setRestaurant] = lUseState("");
  const [city, setCity] = lUseState("");
  const [cuisine, setCuisine] = lUseState("");
  const [busy, setBusy] = lUseState(false);
  const [err, setErr] = lUseState("");
  const [owners, setOwners] = lUseState([]);

  const reloadOwners = async () => {
    const j = await window.AENS_API?.safeJSON("/api/owners");
    setOwners(j?.owners || []);
  };
  lUseEffect(() => { reloadOwners(); }, []);

  const submit = async () => {
    setErr("");
    const digits = (phone || "").replace(/\D/g, "");
    if (!digits) { setErr("Phone number required (digits only, with country code)"); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/owners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: digits,
          owner_name: ownerName.trim(),
          restaurant_name: restaurant.trim(),
          city: city.trim(),
          cuisine_type: cuisine.trim(),
        }),
      });
      if (!r.ok) {
        const t = await r.text();
        throw new Error(t || `HTTP ${r.status}`);
      }
      setPhone(""); setOwnerName(""); setRestaurant(""); setCity(""); setCuisine("");
      await reloadOwners();
      onSaved && onSaved();
    } catch (e) {
      setErr(String(e.message || e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (p) => {
    if (!confirm(`Remove ${p} from registered owners?`)) return;
    const r = await fetch(`/api/owners/${p}`, { method: "DELETE" });
    if (r.ok) { await reloadOwners(); onSaved && onSaved(); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <div>
            <div className="micro text-muted">Registry</div>
            <div className="text-[16px] text-fg font-medium mt-0.5">Register WhatsApp Owner for Auto-Reply</div>
            <div className="text-[12px] text-muted mt-1">Only registered numbers receive the full Hermes Agent pipeline. Unregistered numbers get the generic "we'll be with you shortly" reply.</div>
          </div>
          <button className="btn btn-ghost" onClick={onClose}><IconClose size={14}/></button>
        </div>

        <div className="p-5 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="WhatsApp number (with country code, digits only) *" value={phone} onChange={setPhone} placeholder="919876543210" mono/>
            <Field label="Owner name *" value={ownerName} onChange={setOwnerName} placeholder="Raja"/>
            <Field label="Restaurant" value={restaurant} onChange={setRestaurant} placeholder="Spice Garden"/>
            <Field label="City" value={city} onChange={setCity} placeholder="Coimbatore"/>
            <Field label="Cuisine type" value={cuisine} onChange={setCuisine} placeholder="South Indian"/>
          </div>
          {err && <div className="text-[12px] text-danger">{err}</div>}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
            <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" onClick={submit} disabled={busy}>
              {busy ? "Saving…" : <><IconPlus size={12}/> Register & enable auto-reply</>}
            </button>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-line">
          <div className="micro text-muted mb-2">Currently registered ({owners.length})</div>
          {owners.length === 0 ? (
            <div className="text-[12px] text-muted">No owners registered yet. Add one above.</div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {owners.map(o => (
                <div key={o.phone} className="card-flat p-3 flex items-center justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] text-fg truncate">{o.owner_name || "(unnamed)"}</span>
                      <Pill tone={o.source === "env" ? "muted" : "acc"}>{o.source}</Pill>
                    </div>
                    <div className="mono text-[11px] text-muted mt-0.5">+{o.phone} · {o.restaurant_name || "—"} · {o.city || "—"}</div>
                  </div>
                  <button className="btn btn-ghost !text-danger !text-[11px]" onClick={() => remove(o.phone)}><IconClose size={11}/> Remove</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, mono }){
  return (
    <label className="block">
      <span className="micro text-muted block mb-1.5">{label}</span>
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
             className={"input w-full " + (mono ? "mono" : "")}/>
    </label>
  );
}

Object.assign(window, { Leads });
