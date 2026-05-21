// App shell — routing + tweaks + Live Feed page

const { useState: aUseState, useEffect: aUseEffect } = React;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "density": "comfy",
  "showScanlines": true,
  "accent": "#00ff88"
}/*EDITMODE-END*/;

function App(){
  const [page, setPage] = aUseState("dashboard");
  const [tweaks, setTweak] = window.useTweaks ? window.useTweaks(TWEAK_DEFAULTS) : [TWEAK_DEFAULTS, () => {}];

  // Apply accent + density to document
  aUseEffect(() => {
    const root = document.documentElement;
    const c = tweaks.accent || "#00ff88";
    root.style.setProperty("--acc", c);
    // also rewrite tailwind acc color tokens via CSS variables fallback for our custom classes
    const styleId = "__aens_acc";
    let s = document.getElementById(styleId);
    if (!s) { s = document.createElement("style"); s.id = styleId; document.head.appendChild(s); }
    s.textContent = `
      .text-acc { color: ${c} !important; }
      .bg-acc   { background-color: ${c} !important; }
      .border-acc { border-color: ${c} !important; }
      .btn-primary { background: ${c} !important; color: #001a0e !important; }
      .nav-item.active { color: ${c} !important; background: linear-gradient(90deg, ${c}14, transparent 70%) !important; }
      .nav-item.active::before { background: ${c} !important; box-shadow: 0 0 12px ${c}b3 !important; }
      .bg-vignette::before { background: radial-gradient(120% 80% at 30% -10%, ${c}0d, transparent 60%), radial-gradient(80% 60% at 110% 110%, ${c}08, transparent 60%) !important; }
      ::selection { background: ${c}40 !important; }
    `;
    document.body.dataset.density = tweaks.density;
    document.body.dataset.scanlines = tweaks.showScanlines ? "on" : "off";
  }, [tweaks.accent, tweaks.density, tweaks.showScanlines]);

  const pageLabels = {
    dashboard:"Dashboard", feed:"Live Feed", leads:"Restaurant Leads",
    traces:"Agent Traces", telegram:"Telegram Group", settings:"Settings",
  };

  return (
    <div className="min-h-screen flex bg-grid">
      <Sidebar active={page} onNav={setPage}/>
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar page={pageLabels[page]}/>
        <main className="flex-1 min-w-0">
          {page === "dashboard" && <Dashboard/>}
          {page === "feed"      && <LiveFeedPage/>}
          {page === "leads"     && <Leads/>}
          {page === "traces"    && <Traces/>}
          {page === "telegram"  && <Telegram/>}
          {page === "settings"  && <Settings/>}
        </main>
      </div>
      <MobileNav active={page} onNav={setPage}/>

      {window.TweaksPanel && (
        <window.TweaksPanel title="Tweaks">
          <window.TweakSection label="Theme"/>
          <window.TweakColor
            label="Accent"
            value={tweaks.accent}
            options={["#00ff88","#00e5ff","#ffb020","#ff4fc4","#b86bff"]}
            onChange={(v) => setTweak('accent', v)}
          />
          <window.TweakToggle
            label="Scanline FX"
            value={tweaks.showScanlines}
            onChange={(v) => setTweak('showScanlines', v)}
          />
          <window.TweakRadio
            label="Density"
            value={tweaks.density}
            options={["compact","comfy"]}
            onChange={(v) => setTweak('density', v)}
          />
        </window.TweaksPanel>
      )}
    </div>
  );
}

/* ===== Live Feed (dedicated full page; expanded version of dashboard feed) ===== */
function LiveFeedPage(){
  return (
    <div className="px-6 py-5 space-y-5" data-screen-label="02 Live Feed">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="micro text-muted flex items-center gap-2">
            <span>Real-time stream</span>
            <span className="text-line2">·</span>
            <span className="text-acc flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-acc pulse-acc"/>streaming</span>
          </div>
          <h1 className="font-display text-[26px] font-semibold text-fg leading-tight mt-1">Live Message Feed</h1>
          <div className="text-muted text-[13px] mt-1">Every inbound, every agent action, every outbound — in order.</div>
        </div>
        <div className="flex items-center gap-2">
          <Pill tone="acc" pulse>WS connected · -42ms</Pill>
          <button className="btn btn-secondary"><IconFilter size={12}/> Filter</button>
          <button className="btn btn-secondary"><IconDownload size={12}/> Export</button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5">
        <div className="space-y-3">
          {/* repeated LiveFeed for primary stream */}
          <LiveFeedExpanded/>
        </div>
        <div className="space-y-4">
          <RateCard/>
          <IntentBreakdown/>
          <ChannelMix/>
        </div>
      </div>
    </div>
  );
}

function LiveFeedExpanded(){
  // Reuse the LiveFeed component but with more items.
  // Use the same source but rendered slightly differently.
  const [items, setItems] = aUseState(window.MOCK.FEED);
  aUseEffect(() => {
    const id = setInterval(() => {
      setItems(curr => {
        const cycle = window.MOCK.FEED[Math.floor(Math.random()*window.MOCK.FEED.length)];
        const seq = (curr[0]?.seq || 0) + 1;
        return [{ ...cycle, id: "R-" + (700 + seq), ts: Date.now(), seq }, ...curr].slice(0, 18);
      });
    }, 4200);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="card overflow-hidden">
      <div className="grid grid-cols-[36px_1.4fr_1.2fr_2fr_120px_110px] gap-x-3 px-4 py-2.5 border-b border-line micro text-muted">
        <span></span><span>Owner</span><span>Restaurant</span><span>Message</span><span>Intent</span><span className="text-right">Time</span>
      </div>
      <div className="divide-y divide-line max-h-[720px] overflow-y-auto">
        {items.map((row, i) => {
          const intent = intentMap[row.intent];
          const isHot = row.intent === "hot";
          const isNew = row.intent === "new";
          const rail = isHot ? "border-l-2 border-danger" : isNew ? "border-l-2 border-acc" : "border-l-2 border-transparent";
          return (
            <div key={row.id+"-"+i} className={"grid grid-cols-[36px_1.4fr_1.2fr_2fr_120px_110px] gap-x-3 px-4 py-3 items-center row-hover " + rail + (i===0 ? " slide-in" : "")}>
              <ChannelGlyph channel={row.channel}/>
              <div className="min-w-0">
                <div className="text-[13px] text-fg truncate">{row.owner}</div>
                <div className="mono text-[10.5px] text-muted truncate">{row.wa}</div>
              </div>
              <div className="min-w-0">
                <div className="text-[13px] text-fg truncate">{row.restaurant}</div>
                <div className="text-[10.5px] text-muted truncate">{row.city}</div>
              </div>
              <div className="text-[12.5px] text-dim truncate" title={row.preview || row.first}>{row.preview || row.first}</div>
              <Pill tone={intent.tone} pulse={isHot}>{intent.label}</Pill>
              <div className="text-right">
                <div className="mono text-[11.5px] text-fg tnum">{relTime(row.ts || row.added)}</div>
                <div className="mono text-[10px] text-muted">{row.id}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RateCard(){
  const [n, setN] = aUseState(0);
  aUseEffect(() => {
    const id = setInterval(() => setN(x => x+1), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="card p-4 relative overflow-hidden">
      <div className="flex items-center justify-between">
        <div className="micro text-muted">Throughput · last 60s</div>
        <Pill tone="acc" pulse>live</Pill>
      </div>
      <div className="font-display text-[40px] text-fg tnum mt-2">{18 + (n % 6)}<span className="text-[16px] text-muted ml-1">msg/min</span></div>
      <Sparkline data={[12,14,15,18,17,19,22,20,23,21,24,22]} width={260} height={48} color="#00ff88"/>
      <div className="mt-2 flex justify-between mono text-[11px] text-muted">
        <span>peak <span className="text-fg">42/min</span> at 11:14 UTC</span>
        <span>p50 <span className="text-fg">19</span></span>
      </div>
    </div>
  );
}

function IntentBreakdown(){
  const data = [
    { k:"New Lead", v: 64, tone:"acc",    c:"#00ff88" },
    { k:"Support",  v: 24, tone:"info",   c:"#5aa9ff" },
    { k:"Hot Lead", v: 9,  tone:"danger", c:"#ff3b3b" },
    { k:"Spam",     v: 3,  tone:"muted",  c:"#444"    },
  ];
  return (
    <div className="card p-4">
      <div className="micro text-muted mb-3">Intent mix · today</div>
      <div className="flex h-2 rounded-full overflow-hidden bg-panel2 border border-line mb-3">
        {data.map(d => <div key={d.k} title={d.k} style={{ width: d.v+"%", background: d.c, opacity: 0.85 }}/>)}
      </div>
      <div className="space-y-1.5">
        {data.map(d => (
          <div key={d.k} className="flex items-center justify-between text-[12px]">
            <span className="flex items-center gap-2 text-fg"><span className="w-1.5 h-1.5 rounded-full" style={{ background:d.c }}/>{d.k}</span>
            <span className="mono text-fg tnum">{d.v}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChannelMix(){
  return (
    <div className="card p-4">
      <div className="micro text-muted mb-3">Channels</div>
      <div className="space-y-2.5">
        <ChannelRow icon={<IconWa size={11}/>} label="WhatsApp" v="91%" pct={91} color="#00ff88"/>
        <ChannelRow icon={<IconTG size={11}/>} label="Telegram" v="9%" pct={9}  color="#5aa9ff"/>
      </div>
      <div className="mt-3 pt-3 border-t border-line text-[11.5px] text-muted">
        <span className="mono">412</span> total messages · <span className="mono">94</span> distinct numbers
      </div>
    </div>
  );
}

function ChannelRow({ icon, label, v, pct, color }){
  return (
    <div>
      <div className="flex items-center justify-between text-[12px]">
        <span className="flex items-center gap-2 text-fg"><span style={{ color }}>{icon}</span> {label}</span>
        <span className="mono text-fg tnum">{v}</span>
      </div>
      <div className="h-1 rounded-full bg-panel2 mt-1 overflow-hidden">
        <div style={{ width: pct+"%", background: color, opacity: 0.85 }} className="h-full"/>
      </div>
    </div>
  );
}

// Mount
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App/>);
