// Agent Trace Viewer

const { useState: tUseState } = React;

function Traces(){
  const [openIdx, setOpenIdx] = tUseState(0);
  const [trace, setTrace] = tUseState(window.MOCK.TRACE);
  React.useEffect(() => {
    const onData = () => setTrace(window.MOCK.TRACE);
    onData();
    window.addEventListener("aens:data", onData);
    return () => window.removeEventListener("aens:data", onData);
  }, []);

  if (!trace) {
    return (
      <div className="px-6 py-5 space-y-5">
        <div>
          <div className="micro text-muted">Trace</div>
          <h1 className="font-display text-[26px] font-semibold text-fg leading-tight mt-1">Agent Pipeline · waiting for first message</h1>
          <div className="text-muted text-[13px] mt-1">No traces yet. Send a WhatsApp message from a registered number to populate this view.</div>
        </div>
        <div className="card p-8 text-center text-muted">
          <div className="text-[13px]">POST <span className="mono text-acc">/hermes/message</span> to trigger the pipeline.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-6 py-5 space-y-5" data-screen-label="04 Agent Traces">

      {/* Trace selector / header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="micro text-muted flex items-center gap-2">
            <span>Trace</span>
            <span className="text-line2">·</span>
            <span className="mono text-fg">{trace.id}</span>
          </div>
          <h1 className="font-display text-[26px] font-semibold text-fg leading-tight mt-1">Agent Pipeline · Lead {trace.lead}</h1>
          <div className="text-muted text-[13px] mt-1">
            Received <span className="text-fg mono">{new Date(trace.inbound.received_at).toUTCString().replace("GMT","UTC")}</span> via <span className="text-fg">{trace.inbound.channel}</span>
            <span className="text-line2 mx-2">·</span>
            total <span className="text-acc mono">{trace.total_ms}ms</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-secondary"><IconCopy size={13}/> Copy trace</button>
          <button className="btn btn-secondary"><IconExternal size={13}/> View raw JSON</button>
          <button className="btn btn-primary"><IconPlay size={12}/> Re-run</button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[280px_1fr] gap-5">
        {/* recent traces sidebar */}
        <TraceList active={trace.id}/>

        <div className="space-y-5">
          {/* Inbound */}
          <InboundCard inbound={trace.inbound} lead={trace.lead}/>

          {/* Horizontal pipeline */}
          <Pipeline agents={trace.agents} openIdx={openIdx} onOpen={setOpenIdx}/>

          {/* Agent cards */}
          <div className="space-y-3">
            {trace.agents.map((a, i) => (
              <AgentCard key={a.name} agent={a} idx={i} open={openIdx === i} onToggle={() => setOpenIdx(openIdx === i ? -1 : i)}/>
            ))}
          </div>

          {/* Outcome */}
          <OutcomeStrip trace={trace}/>
        </div>
      </div>
    </div>
  );
}

function TraceList({ active }){
  // Group real traces (from /api/traces) by phone — newest first
  const raw = (window.MOCK.RAW_TRACES || []);
  const byPhone = {};
  for (const t of raw) {
    if (!byPhone[t.phone]) byPhone[t.phone] = { id: `trc_${t.id}`, lead: `R-${String(Math.abs(hashCode(t.phone)) % 10000).padStart(4,"0")}`, phone: t.phone, ms: 0, outcome: "success", ts: t.created_at };
    byPhone[t.phone].ms += (t.duration_ms || 0);
    if (t.level === "err") byPhone[t.phone].outcome = "error";
    else if (t.level === "warn" && byPhone[t.phone].outcome !== "error") byPhone[t.phone].outcome = "escalated";
  }
  const items = Object.values(byPhone).slice(0, 12).map(it => ({ ...it, ago: relTime(new Date(it.ts).getTime()) }));
  return (
    <div className="card overflow-hidden h-fit">
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-line">
        <div className="micro text-muted">Recent traces · 24h</div>
        <span className="mono text-[10.5px] text-acc">{items.length}</span>
      </div>
      <div className="max-h-[600px] overflow-y-auto">
        {items.map(it => {
          const tone = it.outcome === "success" ? "acc" : it.outcome === "escalated" ? "warn" : "danger";
          const isActive = it.id === active;
          return (
            <button key={it.id} className={"w-full px-3 py-2.5 text-left border-l-2 transition-colors " +
                  (isActive
                    ? "border-acc bg-acc/5"
                    : "border-transparent hover:bg-hover")}>
              <div className="flex items-center justify-between">
                <span className="mono text-[11px] text-fg truncate">{it.id.slice(0,16)}…</span>
                <Pill tone={tone}>{it.outcome}</Pill>
              </div>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-[11.5px] text-muted">Lead <span className="text-fg mono">{it.lead}</span></span>
                <span className="mono text-[10.5px] text-muted tnum">{it.ms}ms · {it.ago}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function InboundCard({ inbound, lead }){
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="micro text-muted flex items-center gap-2">
          <span>Inbound</span>
          <span className="text-line2">·</span>
          <span className="mono text-fg">{inbound.channel.toUpperCase()}</span>
          <span className="text-line2">·</span>
          <span className="text-acc">Lead {lead}</span>
        </div>
        <div className="mono text-[11px] text-muted">{inbound.received_at}</div>
      </div>
      <div className="flex gap-3 items-start">
        <ChannelGlyph channel="wa"/>
        <div className="flex-1">
          <div className="mono text-[11.5px] text-muted">{inbound.from}</div>
          <blockquote className="text-[14px] text-fg leading-snug mt-1 max-w-[680px]">
            "{inbound.body}"
          </blockquote>
        </div>
      </div>
    </div>
  );
}

/* Horizontal pipeline diagram */
function Pipeline({ agents, openIdx, onOpen }){
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="micro text-muted">Execution pipeline</div>
          <div className="text-[14px] text-fg mt-0.5 font-medium">Orchestrator → Triage → Responder → Telegram Broadcast</div>
        </div>
        <div className="flex items-center gap-3 text-[11.5px]">
          <LegendDot tone="acc" label="Success"/>
          <LegendDot tone="warn" label="Escalated"/>
          <LegendDot tone="danger" label="Error"/>
        </div>
      </div>

      <div className="relative overflow-x-auto">
        <div className="flex items-stretch gap-0 min-w-[820px]">
          {agents.map((a, i) => {
            const isOpen = openIdx === i;
            const tone = a.status === "success" ? "acc" : a.status === "escalated" ? "warn" : "danger";
            const color = tone === "acc" ? "#00ff88" : tone === "warn" ? "#ffb020" : "#ff3b3b";
            return (
              <React.Fragment key={a.name}>
                <button onClick={() => onOpen(i)} className={"flex-1 min-w-[180px] text-left rounded-lg p-3 transition-all border " +
                      (isOpen ? "border-acc/50 bg-acc/[0.04]" : "border-line hover:border-line2 bg-panel2")}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-md flex items-center justify-center mono text-[11px]"
                            style={{ background: `rgba(${tone==='acc'?'0,255,136':tone==='warn'?'255,176,32':'255,59,59'}, 0.10)`, color }}>
                        {String(i+1).padStart(2,"0")}
                      </span>
                      <span className="text-[13px] text-fg font-medium">{a.name}</span>
                    </div>
                    <HermesBadge/>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <Pill tone={tone}>{a.status}</Pill>
                    <span className="mono text-[11px] text-fg tnum">{a.ms}ms</span>
                  </div>
                  <div className="mono text-[10.5px] text-muted mt-2 truncate">{a.tool}</div>
                </button>
                {i < agents.length - 1 && <PipeArrow tone="acc"/>}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Latency bar */}
      <div className="mt-4">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="micro text-muted">Latency breakdown</span>
          <span className="mono text-[11px] text-acc">Σ {agents.reduce((s,a)=>s+a.ms,0)}ms</span>
        </div>
        <div className="flex h-2 rounded-full overflow-hidden bg-panel2 border border-line">
          {agents.map((a,i) => {
            const total = agents.reduce((s,x)=>s+x.ms,0);
            const w = (a.ms/total)*100;
            const tone = a.status === "success" ? "#00ff88" : a.status === "escalated" ? "#ffb020" : "#ff3b3b";
            return <div key={i} title={`${a.name}: ${a.ms}ms`} style={{ width: w+"%", background: tone, opacity: 0.85 }}/>
          })}
        </div>
        <div className="flex justify-between mono text-[10.5px] text-muted mt-1.5">
          {agents.map(a => <span key={a.name}>{a.name}</span>)}
        </div>
      </div>
    </div>
  );
}

function PipeArrow({ tone }){
  const color = tone === "acc" ? "#00ff88" : "#666";
  return (
    <div className="flex items-center px-2 self-center">
      <svg width="40" height="22" viewBox="0 0 40 22" fill="none">
        <path d="M2 11 H32" stroke={color} strokeWidth="1.5" className="ant-path"/>
        <path d="M28 6 L34 11 L28 16" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      </svg>
    </div>
  );
}

function LegendDot({ tone, label }){
  const bg = tone === "acc" ? "bg-acc" : tone === "warn" ? "bg-warn" : "bg-danger";
  return <span className="flex items-center gap-1.5 text-muted"><span className={"w-1.5 h-1.5 rounded-full " + bg}/>{label}</span>;
}

/* Individual agent card with collapsible reasoning */
function AgentCard({ agent, idx, open, onToggle }){
  const tone = agent.status === "success" ? "acc" : agent.status === "escalated" ? "warn" : "danger";
  const accent = tone === "acc" ? "#00ff88" : tone === "warn" ? "#ffb020" : "#ff3b3b";

  return (
    <div className="card overflow-hidden">
      <button onClick={onToggle} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-hover transition-colors text-left">
        <span className="w-8 h-8 rounded-md flex items-center justify-center mono text-[12px] font-medium"
              style={{ background: `rgba(${tone==='acc'?'0,255,136':tone==='warn'?'255,176,32':'255,59,59'}, 0.10)`, color: accent, border: `1px solid ${accent}33` }}>
          {String(idx+1).padStart(2,"0")}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[14px] text-fg font-medium">{agent.name}</span>
            <HermesBadge/>
            <Pill tone={tone}>{agent.status}</Pill>
          </div>
          <div className="mono text-[11px] text-muted mt-0.5 truncate">{agent.tool}</div>
        </div>
        <div className="text-right">
          <div className="mono text-[12px] text-fg tnum">{agent.ms}ms</div>
          <div className="mono text-[10.5px] text-muted">latency</div>
        </div>
        <IconChevron size={14} className={"text-muted ml-2 transition-transform " + (open ? "rotate-90" : "")}/>
      </button>

      {open && (
        <div className="border-t border-line bg-[#0c0c0c] grid grid-cols-1 lg:grid-cols-2">
          {/* Reasoning */}
          <div className="p-4 border-r border-line">
            <div className="micro text-muted mb-2 flex items-center gap-2">
              <IconSparkle size={11}/> Thought · chain-of-reasoning
            </div>
            <p className="text-[13px] text-fg leading-relaxed">{agent.thought}</p>

            <div className="micro text-muted mt-4 mb-2">Tool</div>
            <div className="mono text-[12px] text-acc">{agent.tool}</div>
          </div>

          {/* I/O */}
          <div className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="micro text-muted">Tool input</span>
              <button className="btn btn-ghost !py-0.5 !px-1.5 !text-[10.5px]"><IconCopy size={10}/> copy</button>
            </div>
            <pre className="mono text-[11.5px] leading-[1.6] text-info bg-[#070707] border border-line rounded-md p-3 overflow-x-auto">
{prettyJSON(agent.input)}
            </pre>

            <div className="flex items-center justify-between mb-2 mt-3">
              <span className="micro text-muted">Tool output</span>
              <button className="btn btn-ghost !py-0.5 !px-1.5 !text-[10.5px]"><IconCopy size={10}/> copy</button>
            </div>
            <pre className="mono text-[11.5px] leading-[1.6] bg-[#070707] border border-line rounded-md p-3 overflow-x-auto"
                 style={{ color: accent }}>
{prettyJSON(agent.output)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

function prettyJSON(obj){
  return JSON.stringify(obj, null, 2);
}

function OutcomeStrip({ trace }){
  return (
    <div className="card p-4 flex flex-wrap items-center justify-between gap-3" style={{ background: "linear-gradient(90deg, rgba(0,255,136,0.05), transparent 70%)" }}>
      <div className="flex items-center gap-3">
        <span className="w-10 h-10 rounded-md bg-acc/15 border border-acc/30 text-acc flex items-center justify-center">
          <IconCheck size={18}/>
        </span>
        <div>
          <div className="micro text-muted">Outcome</div>
          <div className="text-[14px] text-fg font-medium">Lead replied · escalated to operator · TG broadcast sent</div>
        </div>
      </div>
      <div className="flex items-center gap-5 mono text-[11.5px]">
        <span className="text-muted">total <span className="text-acc tnum">{trace.total_ms}ms</span></span>
        <span className="text-muted">agents <span className="text-fg tnum">{(trace.agents || []).length}</span></span>
        <span className="text-muted">model <span className="text-fg">hermes3:8b</span></span>
      </div>
    </div>
  );
}

function hashCode(s){ let h=0; for (const c of String(s||"")) { h = ((h<<5)-h) + c.charCodeAt(0); h |= 0; } return h; }

Object.assign(window, { Traces });
