// Telegram Group Panel

const { useState: tgUseState } = React;

function Telegram(){
  const [draft, setDraft] = tgUseState("");
  const [posts, setPosts] = tgUseState(window.MOCK.TG_FEED);

  const post = () => {
    if (!draft.trim()) return;
    setPosts(p => [{
      id: "tg-manual-" + Date.now(),
      manual: true,
      body: draft,
      voice: "generating",
      ago: "now",
    }, ...p]);
    setDraft("");
    // Flip to "sent" after a beat
    setTimeout(() => {
      setPosts(p => p.map(x => x.voice === "generating" ? { ...x, voice: "sent" } : x));
    }, 1800);
  };

  return (
    <div className="px-6 py-5 space-y-5" data-screen-label="05 Telegram">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="micro text-muted">Operator Channel</div>
          <h1 className="font-display text-[26px] font-semibold text-fg leading-tight mt-1">Telegram Group · @hermes_ops</h1>
          <div className="text-muted text-[13px] mt-1">Live broadcast of lead cards + AI voice notes to 12 operators across 4 timezones.</div>
        </div>
        <div className="flex items-center gap-2">
          <Pill tone="acc" pulse>connected · -1001884552119</Pill>
          <button className="btn btn-secondary"><IconExternal size={13}/> Open in Telegram</button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.4fr_1fr] gap-5">
        {/* feed */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-line">
            <div className="flex items-center gap-3">
              <span className="micro text-muted">Group feed</span>
              <Pill tone="acc" pulse>LIVE</Pill>
            </div>
            <div className="flex items-center gap-2 text-[11.5px] text-muted">
              <span className="mono">128 posts · today</span>
              <span className="text-line2">·</span>
              <span className="mono">94 voice notes</span>
            </div>
          </div>

          <div className="p-4 space-y-3 max-h-[640px] overflow-y-auto">
            {posts.map(p => p.manual ? <ManualPost key={p.id} post={p}/> : <LeadCardPost key={p.id} post={p}/>)}
          </div>
        </div>

        {/* compose + settings */}
        <div className="space-y-5">
          {/* Compose */}
          <div className="card overflow-hidden">
            <div className="px-4 py-3 border-b border-line">
              <div className="micro text-muted">Manual post</div>
              <div className="text-[14px] text-fg mt-0.5">Send to @hermes_ops</div>
            </div>
            <div className="p-4 space-y-3">
              <textarea
                value={draft}
                onChange={e => setDraft(e.target.value)}
                placeholder="Type a message to post to the operator group…"
                rows={4}
                className="input w-full resize-none font-sans"/>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-[12px] text-muted cursor-pointer">
                  <input type="checkbox" defaultChecked className="accent-acc"/>
                  Generate voice note (hermes-en)
                </label>
                <div className="flex items-center gap-2">
                  <button className="btn btn-secondary !py-1.5"><IconSparkle size={12}/> Suggest</button>
                  <button className="btn btn-primary !py-1.5" onClick={post}>
                    <IconArrowR size={12}/> Post
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Recent voice notes */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-line">
              <div>
                <div className="micro text-muted">Voice note status</div>
                <div className="text-[14px] text-fg mt-0.5">Last 6 posts</div>
              </div>
              <Pill tone="acc">hermes-en</Pill>
            </div>
            <div className="divide-y divide-line">
              {window.MOCK.TG_FEED.slice(0,6).map(p => (
                <div key={p.id} className="px-4 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="mono text-[11px] text-acc shrink-0">{p.lead}</span>
                    <span className="text-[12.5px] text-fg truncate">{p.restaurant}</span>
                  </div>
                  <VoiceStatusInline status={p.voice}/>
                </div>
              ))}
            </div>
          </div>

          {/* Audience */}
          <div className="card overflow-hidden">
            <div className="px-4 py-3 border-b border-line flex items-center justify-between">
              <div>
                <div className="micro text-muted">Operators</div>
                <div className="text-[14px] text-fg mt-0.5">12 in group</div>
              </div>
              <button className="btn btn-ghost !py-1 !px-2 !text-[11px]"><IconPlus size={11}/> Invite</button>
            </div>
            <div className="p-4 grid grid-cols-1 gap-2">
              {[
                { name:"@op_001 · Sara",   tz:"UTC+1",  status:"on",  load:8 },
                { name:"@op_002 · Andre",  tz:"UTC-5",  status:"on",  load:3 },
                { name:"@op_003 · Lucia",  tz:"UTC+2",  status:"on",  load:5 },
                { name:"@op_004 · Reza",   tz:"UTC+4",  status:"away",load:0 },
                { name:"@op_005 · Hiro",   tz:"UTC+9",  status:"on",  load:2 },
              ].map(o => (
                <div key={o.name} className="flex items-center justify-between text-[12.5px] py-1">
                  <div className="flex items-center gap-2">
                    <span className={"w-1.5 h-1.5 rounded-full " + (o.status === "on" ? "bg-acc" : "bg-line2")}/>
                    <span className="text-fg">{o.name}</span>
                    <span className="mono text-[11px] text-muted">{o.tz}</span>
                  </div>
                  <span className="mono text-[11px] text-muted tnum">{o.load} active</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LeadCardPost({ post }){
  const intent = intentMap[post.intent];
  return (
    <div className="card-flat overflow-hidden hover:border-line2 transition-colors">
      {/* TG header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-line bg-[#0a0a0a]">
        <div className="flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-acc/15 text-acc flex items-center justify-center"><IconTG size={11}/></span>
          <span className="mono text-[11px] text-fg">AENS Bot</span>
          <span className="mono text-[10.5px] text-muted">→ @hermes_ops</span>
        </div>
        <span className="mono text-[10.5px] text-muted">{post.ago}</span>
      </div>

      {/* Lead card */}
      <div className="p-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-md bg-panel border border-line flex items-center justify-center mono text-[11px] text-acc shrink-0">
            {post.lead.slice(-3)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[13px] font-medium text-fg truncate">{post.owner}</span>
              <Pill tone={intent.tone} pulse={post.intent==="hot"}>{intent.label}</Pill>
            </div>
            <div className="text-[12.5px] text-dim">{post.restaurant} · <span className="text-muted">{post.city}</span></div>
            <div className="mono text-[10.5px] text-muted mt-1">Lead {post.lead}</div>
          </div>
        </div>

        {/* Voice + actions */}
        <div className="mt-3 pt-3 border-t border-line flex items-center justify-between">
          <VoicePlayer status={post.voice}/>
          <div className="flex items-center gap-1">
            <button className="btn btn-ghost !py-1 !px-2 !text-[11px]">Claim</button>
            <button className="btn btn-ghost !py-1 !px-2 !text-[11px]">Reply</button>
            <button className="btn btn-ghost !py-1 !px-2 !text-[11px]">Mute</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ManualPost({ post }){
  return (
    <div className="card-flat overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-line bg-[#0a0a0a]">
        <div className="flex items-center gap-2">
          <span className="w-5 h-5 rounded-full bg-info/15 text-info flex items-center justify-center mono text-[9px]">OP</span>
          <span className="mono text-[11px] text-fg">Manual · @you</span>
        </div>
        <span className="mono text-[10.5px] text-muted">{post.ago}</span>
      </div>
      <div className="p-3">
        <div className="text-[13px] text-fg whitespace-pre-wrap leading-snug">{post.body}</div>
        <div className="mt-3 pt-3 border-t border-line flex items-center justify-between">
          <VoicePlayer status={post.voice}/>
          <span className="mono text-[10.5px] text-muted">posted</span>
        </div>
      </div>
    </div>
  );
}

function VoicePlayer({ status }){
  if (status === "generating") {
    return (
      <div className="flex items-center gap-2 mono text-[11px] text-warn">
        <span className="w-1.5 h-1.5 rounded-full bg-warn pulse-acc"/> ⏳ generating voice…
      </div>
    );
  }
  if (status === "failed") {
    return (
      <div className="flex items-center gap-2 mono text-[11px] text-danger">
        <IconClose size={11}/> ❌ voice failed · retry
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2.5">
      <button className="w-6 h-6 rounded-full bg-acc text-ink flex items-center justify-center hover:bg-acc/80 transition-colors"
              style={{ boxShadow:"0 0 16px -4px #00ff88" }}>
        <IconPlay size={9}/>
      </button>
      <div className="flex items-end gap-[2px] h-4">
        {[3,6,9,5,11,7,8,4,9,5,12,6,8,4].map((h,i) => (
          <span key={i} className="w-[2px] bg-acc/70 rounded-full" style={{ height: h+"px" }}/>
        ))}
      </div>
      <span className="mono text-[10.5px] text-muted">0:02</span>
      <span className="mono text-[10.5px] text-acc">🔊 sent</span>
    </div>
  );
}

function VoiceStatusInline({ status }){
  if (status === "sent")       return <span className="mono text-[11px] text-acc">🔊 sent · 2.4s</span>;
  if (status === "generating") return <span className="mono text-[11px] text-warn">⏳ generating</span>;
  return <span className="mono text-[11px] text-danger">❌ failed</span>;
}

Object.assign(window, { Telegram });
