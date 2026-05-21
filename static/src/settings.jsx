// Settings page

const { useState: sUseState } = React;

function Settings(){
  const [section, setSection] = sUseState("hermes");
  const sections = [
    { id:"hermes",   label:"Hermes Connection" },
    { id:"telegram", label:"Telegram Bot" },
    { id:"whatsapp", label:"WhatsApp" },
    { id:"kb",       label:"Restaurant KB" },
    { id:"prompts",  label:"Agent Prompts" },
  ];
  return (
    <div className="px-6 py-5" data-screen-label="06 Settings">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <div className="micro text-muted">Configuration</div>
          <h1 className="font-display text-[26px] font-semibold text-fg leading-tight mt-1">Settings</h1>
          <div className="text-muted text-[13px] mt-1">Connections, prompts, and knowledge base for the AENS pipeline.</div>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-secondary">Discard</button>
          <button className="btn btn-primary"><IconCheck size={12}/> Save changes</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-5">
        <aside className="card p-2 h-fit">
          {sections.map(s => (
            <button key={s.id} onClick={() => setSection(s.id)}
                    className={"w-full text-left px-3 py-2 rounded-md text-[12.5px] transition-colors " +
                      (section === s.id ? "bg-acc/10 text-acc" : "text-muted hover:bg-hover hover:text-fg")}>
              {s.label}
            </button>
          ))}
        </aside>

        <div className="space-y-5">
          {section === "hermes"   && <HermesSettings/>}
          {section === "telegram" && <TelegramSettings/>}
          {section === "whatsapp" && <WhatsAppSettings/>}
          {section === "kb"       && <KBSettings/>}
          {section === "prompts"  && <PromptSettings/>}
        </div>
      </div>
    </div>
  );
}

function SettingsCard({ title, eyebrow, right, children }){
  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-4 border-b border-line flex items-center justify-between">
        <div>
          <div className="micro text-muted">{eyebrow}</div>
          <div className="text-[15px] text-fg font-medium mt-0.5">{title}</div>
        </div>
        {right}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function Field({ label, hint, children, mono }){
  return (
    <label className="block">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[12px] text-fg">{label}</span>
        {hint && <span className={"text-[11px] text-muted " + (mono ? "mono" : "")}>{hint}</span>}
      </div>
      {children}
    </label>
  );
}

function HermesSettings(){
  const [testing, setTesting] = sUseState(false);
  const [tested, setTested] = sUseState(true);
  const test = () => {
    setTesting(true); setTested(false);
    setTimeout(() => { setTesting(false); setTested(true); }, 1400);
  };
  return (
    <>
      <SettingsCard
        eyebrow="LLM Backend"
        title="Hermes Connection"
        right={
          <div className="flex items-center gap-2">
            {testing ? (
              <span className="flex items-center gap-2 mono text-[11px] text-warn"><span className="w-1.5 h-1.5 rounded-full bg-warn pulse-acc"/>testing…</span>
            ) : tested ? (
              <span className="flex items-center gap-2 mono text-[11px] text-acc"><span className="w-1.5 h-1.5 rounded-full bg-acc pulse-acc"/>connected · 142ms</span>
            ) : null}
          </div>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Endpoint URL" hint="https" mono>
            <input className="input w-full mono" defaultValue="https://hermes.internal.aens.app/v1"/>
          </Field>
          <Field label="Model" hint="latest" mono>
            <select className="input w-full mono">
              <option>hermes-l-4 · 70B · latest</option>
              <option>hermes-m-4 · 8B</option>
              <option>hermes-s-3 · 3B</option>
            </select>
          </Field>
          <Field label="API Key" hint="rotates 30d" mono>
            <div className="flex gap-2">
              <input type="password" className="input w-full mono" defaultValue="sk_hms_live_8821ff9c2b1844e2"/>
              <button className="btn btn-secondary"><IconCopy size={12}/></button>
            </div>
          </Field>
          <Field label="Temperature" hint="default 0.3">
            <input type="range" min="0" max="1" step="0.05" defaultValue="0.3" className="w-full accent-acc"/>
          </Field>
          <Field label="Max tokens · per reply">
            <input className="input w-full mono" defaultValue="1024"/>
          </Field>
          <Field label="Timeout (ms)">
            <input className="input w-full mono" defaultValue="8000"/>
          </Field>
        </div>

        <div className="flex items-center justify-between mt-4 pt-4 border-t border-line">
          <div className="text-[12px] text-muted">Last successful call <span className="text-fg mono">12s ago</span> · <span className="text-fg mono">p95 218ms</span></div>
          <button className="btn btn-secondary" onClick={test}><IconRefresh size={12}/> Test connection</button>
        </div>
      </SettingsCard>
    </>
  );
}

function TelegramSettings(){
  return (
    <SettingsCard
      eyebrow="Operator Channel"
      title="Telegram Bot"
      right={<Pill tone="acc" pulse>connected</Pill>}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Bot token" hint="@HermesOpsBot" mono>
          <input type="password" className="input w-full mono" defaultValue="6884221192:AAH-mock-token-9zXq2yL8mfRb"/>
        </Field>
        <Field label="Group chat ID" mono>
          <input className="input w-full mono" defaultValue="-1001884552119"/>
        </Field>
        <Field label="Default operator ID" mono>
          <input className="input w-full mono" defaultValue="@op_001"/>
        </Field>
        <Field label="Voice synth" hint="hermes-en">
          <select className="input w-full">
            <option>hermes-en · neutral female</option>
            <option>hermes-en · neutral male</option>
            <option>hermes-it · Italian native</option>
            <option>off · text only</option>
          </select>
        </Field>
        <Field label="Broadcast triggers">
          <div className="flex gap-1.5 flex-wrap">
            {["hot_lead","new_lead","escalation","failed_reply"].map(t => (
              <Toggle key={t} label={t} on={t!=="failed_reply"}/>
            ))}
          </div>
        </Field>
        <Field label="Quiet hours" hint="UTC">
          <input className="input w-full mono" defaultValue="22:00 → 07:00"/>
        </Field>
      </div>
      <div className="flex items-center justify-between mt-4 pt-4 border-t border-line">
        <div className="text-[12px] text-muted">Webhook status <span className="text-acc mono">200 ok</span> · last ping <span className="text-fg mono">3s ago</span></div>
        <button className="btn btn-secondary"><IconRefresh size={12}/> Send test post</button>
      </div>
    </SettingsCard>
  );
}

function WhatsAppSettings(){
  return (
    <SettingsCard
      eyebrow="Inbound channel"
      title="WhatsApp Business"
      right={<Pill tone="acc" pulse>connected via Hermes</Pill>}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Number" mono>
          <input disabled className="input w-full mono opacity-70" defaultValue="+44 7700 900 412"/>
        </Field>
        <Field label="Display name">
          <input disabled className="input w-full opacity-70" defaultValue="AENS · Restaurant Hub"/>
        </Field>
        <Field label="Quality rating" hint="Meta">
          <div className="input w-full flex items-center justify-between">
            <span className="text-acc">GREEN · high</span>
            <Sparkline data={[3,4,4,5,5,5,5,5]} width={80}/>
          </div>
        </Field>
        <Field label="Daily volume cap">
          <div className="input w-full flex items-center justify-between">
            <span className="mono text-fg">412 / 10,000</span>
            <span className="mono text-muted text-[11px]">4.1%</span>
          </div>
        </Field>
      </div>

      <div className="mt-5 card-flat p-4">
        <div className="flex items-start gap-3">
          <span className="w-7 h-7 rounded-md bg-acc/15 text-acc flex items-center justify-center shrink-0"><IconWa size={14}/></span>
          <div className="text-[12.5px] text-dim">
            WhatsApp is provisioned through your Hermes account — credentials are not editable here.
            <span className="text-fg"> Manage from Hermes console →</span>
          </div>
        </div>
      </div>
    </SettingsCard>
  );
}

function KBSettings(){
  const [kb, setKb] = sUseState(JSON.stringify({
    pricing: {
      starter: "€99/mo per location · up to 500 conversations",
      growth:  "€249/mo per location · 2,500 conversations",
      scale:   "Custom · 10k+ conversations · POS integrations included"
    },
    integrations: ["Toast", "Lightspeed", "Square", "Olo", "Deliveroo", "iFood"],
    supported_languages: ["en","it","fr","es","pt","ar","ja","ko","zh"],
    sla: "First reply < 60s · escalation within 2h business hours",
    contact_handoff: "operator_001 routes EU · operator_002 routes AMER",
  }, null, 2));

  return (
    <SettingsCard
      eyebrow="Knowledge"
      title="Restaurant KB · faq.json"
      right={<div className="flex items-center gap-2">
        <Pill tone="acc">v 42</Pill>
        <button className="btn btn-secondary !py-1"><IconExternal size={12}/> History</button>
      </div>}
    >
      <div className="grid grid-cols-1 md:grid-cols-[1fr_240px] gap-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="micro text-muted">JSON editor</span>
            <span className="mono text-[10.5px] text-muted">utf-8 · 312 lines</span>
          </div>
          <textarea
            value={kb}
            onChange={e => setKb(e.target.value)}
            spellCheck={false}
            className="w-full bg-[#070707] border border-line rounded-md mono text-[11.5px] leading-[1.65] text-acc p-3 focus:border-acc/40 focus:outline-none"
            style={{ minHeight: 360 }}
          />
        </div>
        <div className="space-y-3">
          <div className="card-flat p-3">
            <div className="micro text-muted mb-1.5">Validation</div>
            <div className="flex items-center gap-2 text-[12px] text-acc"><IconCheck size={12}/> JSON valid</div>
            <div className="flex items-center gap-2 text-[12px] text-acc mt-1"><IconCheck size={12}/> All keys typed</div>
            <div className="flex items-center gap-2 text-[12px] text-warn mt-1"><span className="w-1.5 h-1.5 rounded-full bg-warn"/> 2 stale entries (≥ 90d)</div>
          </div>
          <div className="card-flat p-3">
            <div className="micro text-muted mb-1.5">Coverage</div>
            <div className="mono text-[11.5px] text-fg">94.3%</div>
            <div className="text-[11px] text-muted mt-0.5">of last 1k inbound queries hit KB</div>
          </div>
          <div className="card-flat p-3">
            <div className="micro text-muted mb-1.5">Top miss</div>
            <div className="text-[12px] text-fg">"integration with iFood"</div>
            <div className="text-[11px] text-muted">7 queries · last 7d</div>
          </div>
        </div>
      </div>
    </SettingsCard>
  );
}

function PromptSettings(){
  const [active, setActive] = sUseState("Responder");
  const agents = ["Orchestrator","Triage","Responder","Telegram Broadcast"];
  const SAMPLES = {
    "Orchestrator": `You are the Orchestrator. Given an inbound message, decide which downstream agent to route to.\nReturn JSON: {"next":"triage|responder|broadcast","reason":"..."}.\nNever respond to the user directly.`,
    "Triage":       `You are the Triage agent. Classify intent into:\n  hot_lead | new_lead | support | spam\nUse the inbound text + the result of kb.lookup. Reply ONLY with JSON.`,
    "Responder":    `You are the Responder for the AENS restaurant agent.\nTone: confident, friendly, brief. Mirror the user's language.\nIf confidence on pricing < 0.75 → escalate to operator AND send an interim reply promising follow-up in <2h.\nNever invent integrations not listed in the KB.`,
    "Telegram Broadcast": `You are the Broadcast agent.\nFor each hot_lead or escalated case, post a lead card to @hermes_ops with name, restaurant, intent.\nGenerate a <30s voice note summarizing the lead in operator's preferred voice.`,
  };
  return (
    <SettingsCard
      eyebrow="Pipeline"
      title="Agent System Prompts"
      right={<button className="btn btn-secondary !py-1"><IconRefresh size={12}/> Reset defaults</button>}
    >
      <div className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-4">
        <div className="space-y-1">
          {agents.map(a => (
            <button key={a} onClick={() => setActive(a)}
                    className={"w-full text-left px-3 py-2 rounded-md text-[12.5px] transition-colors " +
                      (active === a ? "bg-acc/10 text-acc" : "text-muted hover:bg-hover hover:text-fg")}>
              {a}
            </button>
          ))}
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-[13px] text-fg">{active}</span>
              <HermesBadge/>
            </div>
            <div className="mono text-[10.5px] text-muted">v 12 · edited 2d ago</div>
          </div>
          <textarea
            key={active}
            defaultValue={SAMPLES[active]}
            spellCheck={false}
            className="w-full bg-[#070707] border border-line rounded-md mono text-[11.5px] leading-[1.65] text-fg p-3 focus:border-acc/40 focus:outline-none"
            style={{ minHeight: 280 }}
          />
          <div className="flex items-center gap-2 mt-3">
            <button className="btn btn-secondary !py-1"><IconPlay size={11}/> Test prompt</button>
            <button className="btn btn-secondary !py-1"><IconCopy size={11}/> Copy</button>
            <span className="mono text-[11px] text-muted ml-auto">{(SAMPLES[active]||"").length} chars · ~{Math.round((SAMPLES[active]||"").length/4)} tokens</span>
          </div>
        </div>
      </div>
    </SettingsCard>
  );
}

function Toggle({ label, on=false }){
  const [v, setV] = sUseState(on);
  return (
    <button onClick={() => setV(!v)}
            className={"px-2.5 py-1 rounded-md mono text-[11px] border transition-colors " +
              (v ? "bg-acc/10 border-acc/40 text-acc" : "border-line text-muted hover:text-fg")}>
      {v && "✓ "}{label}
    </button>
  );
}

Object.assign(window, { Settings });
