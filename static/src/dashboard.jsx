// Dashboard page

const { useState: dUseState, useEffect: dUseEffect, useRef: dUseRef, useMemo: dUseMemo } = React;

function Dashboard(){
  return (
    <div className="px-6 py-5 space-y-5" data-screen-label="01 Dashboard">
      <DashHeader/>
      <StatsRow/>
      <LiveFeed/>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <AgentLog/>
        <TelegramPreview/>
      </div>
    </div>
  );
}

function DashHeader(){
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <div className="micro text-muted flex items-center gap-2">
          <span>Mission Control</span>
          <span className="text-line2">·</span>
          <span className="text-acc flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-acc pulse-acc"/> Live</span>
        </div>
        <h1 className="font-display text-[26px] font-semibold text-fg leading-tight mt-1">Restaurant Agent Hub</h1>
        <div className="text-muted text-[13px] mt-1">Inbound conversations, agent pipeline output, and ops broadcast — all from one console.</div>
      </div>
      <div className="flex items-center gap-2">
        <button className="btn btn-secondary"><IconRefresh size={13}/> Sync</button>
        <button className="btn btn-secondary"><IconDownload size={13}/> Export</button>
        <button className="btn btn-primary"><IconPlus size={13}/> New campaign</button>
      </div>
    </div>
  );
}

/* ---------- stat cards ---------- */
const SPARK_DATA = {
  leads:   [11,14,12,18,16,22,19,24,28,26,31,33,35,32,38,40,42],
  active:  [12,14,15,11,13,16,18,21,19,22,24,23,26,28,25,27,27],
  replies: [220,260,250,280,310,290,330,360,390,370,402,412],
  hot:     [3,4,3,5,7,6,5,8,7,6,8,9],
};

function StatCard({ eyebrow, value, delta, tone="acc", spark, sparkColor, footer, icon }){
  const toneCls = tone === "acc" ? "text-acc" : tone === "danger" ? "text-danger" : tone === "warn" ? "text-warn" : "text-fg";
  return (
    <div className="card p-4 relative overflow-hidden group">
      <div className="flex items-start justify-between">
        <div>
          <div className="micro text-muted">{eyebrow}</div>
          <div className="font-display text-[34px] leading-none mt-3 text-fg tnum">{value}</div>
        </div>
        <div className="w-7 h-7 rounded-md border border-line flex items-center justify-center text-muted group-hover:text-acc transition-colors">
          {icon}
        </div>
      </div>
      <div className="flex items-center justify-between mt-3">
        <div className={"flex items-center gap-1.5 text-[12px] " + toneCls}>
          {tone === "acc" ? <IconArrowUp size={11}/> :
           tone === "danger" ? <span className="w-1.5 h-1.5 rounded-full bg-danger pulse-danger"/> :
           tone === "warn" ? <span className="w-1.5 h-1.5 rounded-full bg-warn"/> : null}
          <span>{delta}</span>
        </div>
        <div className="opacity-90"><Sparkline data={spark} color={sparkColor} width={110} height={26}/></div>
      </div>
      {footer && <div className="mt-3 pt-3 border-t border-line text-[11.5px] text-muted">{footer}</div>}
    </div>
  );
}

function StatsRow(){
  const [activeCount, setActiveCount] = dUseState(27);
  dUseEffect(() => {
    const id = setInterval(() => setActiveCount(c => Math.max(20, Math.min(34, c + (Math.random() > .5 ? 1 : -1)))), 2500);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      <StatCard
        eyebrow="Total Restaurant Leads"
        value="1,284"
        delta="+18.3% · 7d"
        tone="acc"
        spark={SPARK_DATA.leads}
        sparkColor="#00ff88"
        icon={<IconLeads size={14}/>}
        footer={<>+42 new today · <span className="text-fg">12 markets</span></>}
      />
      <StatCard
        eyebrow="Active Conversations"
        value={String(activeCount).padStart(2,"0")}
        delta={<span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-acc pulse-acc"/>live · realtime</span>}
        tone="acc"
        spark={SPARK_DATA.active}
        sparkColor="#00ff88"
        icon={<IconFeed size={14}/>}
        footer={<>Avg response <span className="text-fg mono">2.1s</span> · queue <span className="text-fg mono">0</span></>}
      />
      <StatCard
        eyebrow="Auto-Replies Sent · Today"
        value="412"
        delta="+62 vs yesterday"
        tone="acc"
        spark={SPARK_DATA.replies}
        sparkColor="#00ff88"
        icon={<IconSparkle size={14}/>}
        footer={<>94% handled by agents · <span className="text-fg">6% escalated</span></>}
      />
      <StatCard
        eyebrow="Hot Leads · needs attention"
        value="09"
        delta="3 escalated · 2h SLA"
        tone="danger"
        spark={SPARK_DATA.hot}
        sparkColor="#ff3b3b"
        icon={<IconBell size={14}/>}
        footer={<>Oldest: <span className="text-fg">R-0476 · 58m</span></>}
      />
    </div>
  );
}

/* ---------- live message feed ---------- */
function LiveFeed(){
  const [feed, setFeed] = dUseState(window.MOCK.FEED);
  const [paused, setPaused] = dUseState(false);
  const [pulseId, setPulseId] = dUseState(feed[0]?.id);

  // Simulate new inbound messages by rotating through additional canned messages
  const CANNED = dUseMemo(() => [
    { owner:"Diego Vargas",  wa:"+54 11 4422 8819", restaurant:"Asado La Boca",     city:"Buenos Aires", preview:"Hola, vimos su mensaje en Instagram. Cuanto cuesta?", intent:"new",     channel:"wa" },
    { owner:"Faisal Al-Otaibi", wa:"+966 50 998 4421", restaurant:"Al Wadi Kitchen", city:"Jeddah",       preview:"We need urgent reply, customer waiting 20 minutes!", intent:"hot",     channel:"wa" },
    { owner:"Mei Lin",       wa:"+65 9114 8820",   restaurant:"Lion City Noodle",   city:"Singapore",    preview:"Where is the menu file you sent earlier?",           intent:"support", channel:"wa" },
    { owner:"Greta Hansen",  wa:"+45 31 90 44 12",  restaurant:"Smørrebrød Hus",    city:"Copenhagen",   preview:"Free trial available?",                              intent:"new",     channel:"tg" },
  ], []);

  dUseEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      setFeed(curr => {
        const next = CANNED[Math.floor(Math.random()*CANNED.length)];
        const seq = (curr[0]?.seq || 0) + 1;
        const newRow = { ...next, id: "R-" + (500 + seq).toString(), ts: Date.now(), seq };
        setPulseId(newRow.id);
        return [newRow, ...curr].slice(0, 12);
      });
    }, 5200);
    return () => clearInterval(id);
  }, [paused, CANNED]);

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-line">
        <div className="flex items-center gap-3">
          <span className="micro text-muted">Live Message Feed</span>
          <span className="flex items-center gap-1.5 mono text-[10.5px] text-acc">
            <span className="w-1.5 h-1.5 rounded-full bg-acc pulse-acc"/>
            STREAMING · WHATSAPP + TG
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-ghost !py-1 !px-2 !text-[11px]" onClick={() => setPaused(p => !p)}>
            {paused ? <IconPlay size={11}/> : <span className="w-2 h-2.5 inline-block" style={{ borderLeft:"2px solid currentColor", borderRight:"2px solid currentColor" }}/>}
            {paused ? "Resume" : "Pause"}
          </button>
          <button className="btn btn-ghost !py-1 !px-2 !text-[11px]"><IconFilter size={11}/> Filter</button>
        </div>
      </div>

      <div className="grid grid-cols-[36px_1.4fr_1.2fr_2fr_120px_110px] gap-x-3 px-4 py-2 border-b border-line micro text-muted">
        <span></span>
        <span>Owner</span>
        <span>Restaurant</span>
        <span>Message</span>
        <span>Intent</span>
        <span className="text-right">Received</span>
      </div>

      <div className="divide-y divide-line max-h-[420px] overflow-y-auto">
        {feed.map(row => {
          const intent = intentMap[row.intent];
          const isHot = row.intent === "hot";
          const isNew = row.intent === "new";
          const rail = isHot ? "border-l-2 border-danger" : isNew ? "border-l-2 border-acc" : "border-l-2 border-transparent";
          const isPulse = row.id === pulseId;
          return (
            <div key={row.id}
                 className={"grid grid-cols-[36px_1.4fr_1.2fr_2fr_120px_110px] gap-x-3 px-4 py-3 items-center row-hover " + rail + (isPulse ? " slide-in" : "")}>
              <ChannelGlyph channel={row.channel}/>
              <div className="min-w-0">
                <div className="text-[13px] text-fg truncate">{row.owner}</div>
                <div className="mono text-[10.5px] text-muted truncate">{row.wa}</div>
              </div>
              <div className="min-w-0">
                <div className="text-[13px] text-fg truncate">{row.restaurant}</div>
                <div className="text-[10.5px] text-muted truncate">{row.city}</div>
              </div>
              <div className="text-[12.5px] text-dim truncate" title={row.preview}>{row.preview}</div>
              <div>
                <Pill tone={intent.tone} pulse={isHot}>{intent.label}</Pill>
              </div>
              <div className="text-right">
                <div className="mono text-[11.5px] text-fg tnum">{relTime(row.ts || row.added)}</div>
                <div className="mono text-[10px] text-muted">{row.id}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-4 py-2.5 border-t border-line flex items-center justify-between text-[11px] text-muted">
        <span>Showing newest {feed.length} of <span className="text-fg mono">1,284</span></span>
        <span className="mono">avg ack <span className="text-acc">412ms</span> · last sync <LiveClock/></span>
      </div>
    </div>
  );
}

/* ---------- agent log ---------- */
function AgentLog(){
  const [lines, setLines] = dUseState(window.MOCK.AGENT_LOG);
  const ref = dUseRef(null);

  dUseEffect(() => {
    const id = setInterval(() => {
      const variants = [
        { agent:"orchestrator", level:"info", msg:"inbound wa://+34611... routed → triage" },
        { agent:"triage",       level:"info", msg:"intent=new_lead confidence=0.86" },
        { agent:"triage",       level:"tool", msg:"kb.lookup(query=\"price 2 locations\") → 2 hits" },
        { agent:"responder",    level:"info", msg:"draft generated · 318 tokens" },
        { agent:"responder",    level:"tool", msg:"wa.send_message(to=+34611...) → ok" },
        { agent:"broadcast",    level:"tool", msg:"tg.post_card(lead=R-0482) → ok" },
        { agent:"broadcast",    level:"tool", msg:"tts.synth(voice=hermes-en) → 1.9s ogg" },
      ];
      const v = variants[Math.floor(Math.random()*variants.length)];
      const t = new Date();
      const p = (n,d=2) => String(n).padStart(d,"0");
      const ts = `${p(t.getUTCHours())}:${p(t.getUTCMinutes())}:${p(t.getUTCSeconds())}.${p(t.getUTCMilliseconds(),3)}`;
      setLines(L => [...L.slice(-60), { t: ts, ...v }]);
    }, 2200);
    return () => clearInterval(id);
  }, []);

  dUseEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [lines]);

  const colorFor = (lvl) => lvl === "err" ? "text-danger" : lvl === "warn" ? "text-warn" : lvl === "tool" ? "text-info" : "text-acc";
  const tagFor = (lvl) => lvl === "err" ? "ERR " : lvl === "warn" ? "WARN" : lvl === "tool" ? "TOOL" : "INFO";

  return (
    <div className="card overflow-hidden relative">
      <div className="flex items-center justify-between px-4 py-3 border-b border-line">
        <div>
          <div className="micro text-muted">Agent Activity Log</div>
          <div className="text-[14px] text-fg mt-0.5 font-medium">Pipeline trace · streaming</div>
        </div>
        <div className="flex items-center gap-2">
          <Pill tone="acc" pulse>tail -f</Pill>
          <button className="btn btn-ghost !py-1 !px-2 !text-[11px]"><IconCopy size={11}/></button>
        </div>
      </div>
      <div ref={ref} className="bg-[#070707] mono text-[11.5px] leading-[1.65] p-4 h-[300px] overflow-y-auto relative scanline">
        {lines.map((l, i) => (
          <div key={i} className="flex gap-3">
            <span className="text-muted tnum w-[90px] shrink-0">{l.t}</span>
            <span className={"w-[44px] shrink-0 " + colorFor(l.level)}>{tagFor(l.level)}</span>
            <span className="text-dim w-[100px] shrink-0">[{l.agent}]</span>
            <span className="text-fg flex-1 break-all">{l.msg}</span>
          </div>
        ))}
        <div className="text-acc"><span className="text-muted tnum w-[90px] inline-block">{new Date().toISOString().slice(11,19)}</span> <span className="text-acc blink-cursor">_</span></div>
      </div>
    </div>
  );
}

/* ---------- telegram group preview ---------- */
function TelegramPreview(){
  const items = window.MOCK.TG_FEED.slice(0,5);
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-line">
        <div>
          <div className="micro text-muted flex items-center gap-2"><IconTG size={11}/>Telegram Group Feed</div>
          <div className="text-[14px] text-fg mt-0.5 font-medium">@hermes_ops · 12 operators</div>
        </div>
        <button className="btn btn-ghost !py-1 !px-2 !text-[11px]"><IconExternal size={11}/> Open</button>
      </div>
      <div className="p-4 space-y-3 max-h-[300px] overflow-y-auto">
        {items.map(it => {
          const intent = intentMap[it.intent];
          return (
            <div key={it.id} className="card-flat p-3 hover:border-line2 transition-colors">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-md bg-panel border border-line flex items-center justify-center mono text-[10px] text-acc shrink-0">{it.lead.slice(-3)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-[13px] text-fg truncate">{it.owner}</span>
                    <Pill tone={intent.tone}>{intent.label}</Pill>
                  </div>
                  <div className="text-[12px] text-dim truncate">{it.restaurant} · <span className="text-muted">{it.city}</span></div>
                  <div className="flex items-center gap-3 mt-2">
                    <VoiceNoteBadge status={it.voice}/>
                    <span className="mono text-[10.5px] text-muted">{it.lead}</span>
                    <span className="mono text-[10.5px] text-muted">{it.ago}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="px-4 py-2.5 border-t border-line flex items-center justify-between text-[11px] text-muted">
        <span>{items.length} of <span className="text-fg mono">128</span> today</span>
        <span className="mono">last post · <LiveClock/></span>
      </div>
    </div>
  );
}

function VoiceNoteBadge({ status }){
  if (status === "sent") {
    return (
      <span className="inline-flex items-center gap-1.5 mono text-[10.5px] text-acc">
        <IconVoice size={11}/>
        <span className="flex items-end gap-[1.5px] h-3" aria-hidden="true">
          {[3,5,8,4,6,2].map((h,i) => <span key={i} className="w-[2px] bg-acc rounded-full" style={{ height: h+"px", animation:`wave 1.2s ${i*0.08}s ease-in-out infinite`, transformOrigin:"center bottom" }}/>)}
        </span>
        voice sent · 2.4s
      </span>
    );
  }
  if (status === "generating") {
    return <span className="inline-flex items-center gap-1.5 mono text-[10.5px] text-warn"><span className="w-1.5 h-1.5 rounded-full bg-warn pulse-acc"/>generating…</span>;
  }
  return <span className="inline-flex items-center gap-1.5 mono text-[10.5px] text-danger"><IconClose size={10}/> voice failed</span>;
}

Object.assign(window, { Dashboard });
