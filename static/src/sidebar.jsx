// Sidebar nav

const NAV = [
  { id:"dashboard", label:"Dashboard",       icon: "IconDash"     },
  { id:"feed",      label:"Live Feed",       icon: "IconFeed",     badge:"live" },
  { id:"leads",     label:"Restaurant Leads",icon: "IconLeads",    count: 1284 },
  { id:"traces",    label:"Agent Traces",    icon: "IconTrace"    },
  { id:"telegram",  label:"Telegram Group",  icon: "IconTG"       },
  { id:"settings",  label:"Settings",        icon: "IconSettings" },
];

function Sidebar({ active, onNav }){
  const items = NAV.map(n => ({ ...n, Icon: window[n.icon] }));
  return (
    <aside className="hidden md:flex w-[232px] shrink-0 border-r border-line bg-panel2 flex-col">

      {/* Logo */}
      <div className="h-12 border-b border-line flex items-center px-4 gap-2.5">
        <AensMark size={22}/>
        <div className="flex flex-col leading-none">
          <span className="font-display font-bold tracking-[0.22em] text-[13px] text-fg">AENS</span>
          <span className="micro text-muted mt-0.5" style={{ fontSize: 9 }}>RESTAURANT AGENT HUB</span>
        </div>
      </div>

      {/* Workspace switcher */}
      <div className="px-3 py-3 border-b border-line">
        <button className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md hover:bg-hover transition-colors group">
          <span className="w-6 h-6 rounded-md bg-acc/15 text-acc flex items-center justify-center mono text-[10px]">HG</span>
          <div className="flex-1 text-left">
            <div className="text-[12.5px] text-fg">Hermes Global</div>
            <div className="text-[10.5px] text-muted">prod · region eu-west</div>
          </div>
          <IconChevDown size={12} className="text-muted group-hover:text-fg"/>
        </button>
      </div>

      {/* Nav */}
      <nav className="px-3 py-3 flex flex-col gap-1">
        <div className="micro text-muted px-2 mb-1">Workspace</div>
        {items.map(n => (
          <div key={n.id} className={"nav-item " + (active === n.id ? "active" : "")} onClick={() => onNav(n.id)}>
            <n.Icon size={15}/>
            <span className="flex-1">{n.label}</span>
            {n.badge === "live" && (
              <span className="flex items-center gap-1 mono text-[10px] text-acc">
                <span className="w-1.5 h-1.5 rounded-full bg-acc pulse-acc"/>
                LIVE
              </span>
            )}
            {n.count != null && (
              <span className="mono text-[10.5px] text-muted tnum">{n.count.toLocaleString()}</span>
            )}
          </div>
        ))}
      </nav>

      <div className="px-3 mt-3">
        <div className="micro text-muted px-2 mb-2">Agents</div>
        <div className="flex flex-col gap-0.5">
          {[
            { name:"Orchestrator", status:"ok",  ms: 31 },
            { name:"Triage",       status:"ok",  ms: 268 },
            { name:"Responder",    status:"warn",ms: 612 },
            { name:"Broadcast",    status:"ok",  ms: 311 },
          ].map(a => (
            <div key={a.name} className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-hover">
              <span className={"w-1.5 h-1.5 rounded-full " + (a.status==="ok" ? "bg-acc" : a.status==="warn" ? "bg-warn" : "bg-danger")}/>
              <span className="text-[12px] text-fg flex-1">{a.name}</span>
              <span className="mono text-[10.5px] text-muted tnum">{a.ms}ms</span>
            </div>
          ))}
        </div>
      </div>

      {/* System block */}
      <div className="mt-auto p-3 border-t border-line">
        <div className="card p-3">
          <div className="flex items-center justify-between mb-2">
            <div className="micro text-muted">System</div>
            <span className="flex items-center gap-1.5 mono text-[10.5px] text-acc">
              <span className="w-1.5 h-1.5 rounded-full bg-acc pulse-acc"/>
              OPERATIONAL
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 mono text-[10.5px]">
            <div className="flex flex-col">
              <span className="text-muted">UPTIME</span>
              <span className="text-fg tnum">42d 11h</span>
            </div>
            <div className="flex flex-col">
              <span className="text-muted">P95</span>
              <span className="text-fg tnum">218ms</span>
            </div>
            <div className="flex flex-col">
              <span className="text-muted">ERR</span>
              <span className="text-fg tnum">0.04%</span>
            </div>
            <div className="flex flex-col">
              <span className="text-muted">BUILD</span>
              <span className="text-fg tnum">v3.14.2</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}

/* Mobile bottom nav (md:hidden) */
function MobileNav({ active, onNav }){
  const items = NAV.map(n => ({ ...n, Icon: window[n.icon] }));
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-line bg-panel2/95 backdrop-blur flex">
      {items.slice(0,5).map(n => (
        <button key={n.id} onClick={() => onNav(n.id)}
                className={"flex-1 flex flex-col items-center gap-1 py-2 text-[10px] " + (active===n.id ? "text-acc" : "text-muted")}>
          <n.Icon size={16}/>
          <span>{n.label.split(" ")[0]}</span>
        </button>
      ))}
    </nav>
  );
}

Object.assign(window, { Sidebar, MobileNav });
