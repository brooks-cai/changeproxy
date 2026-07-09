// Author: caizh <brookstscai@gmail.com>

import { useCallback, useEffect, useState } from "react";
import { main } from "../wailsjs/go/models";
import { CheckCodexCLI, DeleteProfile, GetCurrentState, ImportFromConfig, ListProfiles, RestartExtensionHost, SaveProfile, UseProfile } from "../wailsjs/go/main/App";
import { BrowserOpenURL } from "../wailsjs/runtime/runtime";
import ProfileList from "./components/ProfileList";
import ProfileDetail from "./components/ProfileDetail";
import ProfileForm from "./components/ProfileForm";
import Toast from "./components/Toast";

export type ToastState = { msg: string; type: "success" | "error" } | null;

const EMPTY: main.Profile = {
  name: "", type: "claude",
  claude_url: "", claude_key: "", claude_model: "",
  codex_url: "", codex_key: "", codex_model: "", codex_reasoning_effort: "",
};

const EMPTY_CURRENT: main.CurrentState = { claude: "", codex: "" };

function profileType(profile: main.Profile) {
  return profile.type === "codex" ? "codex" : "claude";
}

function profileLabel(profile: main.Profile) {
  return profileType(profile) === "codex" ? "Codex" : "Claude Code";
}

export default function App() {
  const [profiles, setProfiles] = useState<main.Profile[]>([]);
  const [current, setCurrent]   = useState<main.CurrentState>(EMPTY_CURRENT);
  const [selected, setSelected] = useState<main.Profile | null>(null);
  const [editing, setEditing]   = useState<main.Profile | null>(null);
  const [toast, setToast]       = useState<ToastState>(null);
  const [showCodexInstallNotice, setShowCodexInstallNotice] = useState(false);
  const [showCodexInstallModal, setShowCodexInstallModal] = useState(false);
  const [codexInstalled, setCodexInstalled] = useState<boolean | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleOpenSite = () => {
    BrowserOpenURL("https://seamod.ai");
  };

  const reload = useCallback(async () => {
    const [list, cur] = await Promise.all([ListProfiles(), GetCurrentState()]);
    const safe = list || [];
    setProfiles(safe);
    setCurrent(cur || EMPTY_CURRENT);
    setSelected(prev => prev ? (safe.find(p => p.name === prev.name) ?? null) : null);
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const promptCodexInstall = useCallback(async () => {
    if (codexInstalled === true) {
      return true;
    }
    if (codexInstalled === false) {
      setShowCodexInstallNotice(true);
      return false;
    }
    try {
      const status = await CheckCodexCLI();
      const installed = !!status?.installed;
      setCodexInstalled(installed);
      if (!installed) {
        setShowCodexInstallNotice(true);
        return false;
      }
      return true;
    } catch {
      setCodexInstalled(false);
      setShowCodexInstallNotice(true);
      return false;
    }
  }, [codexInstalled]);

  useEffect(() => {
    void promptCodexInstall();
  }, [promptCodexInstall]);

  const handleSelect = async (profile: main.Profile) => {
    setSelected(profile);
    if (profileType(profile) === "codex") {
      await promptCodexInstall();
    }
  };

  const handleUse = async (profile: main.Profile) => {
    if (profileType(profile) === "codex") {
      await promptCodexInstall();
    }
    try {
      await UseProfile(profile.name);
      await reload();
      showToast(`${profileLabel(profile)} 已切换至「${profile.name}」`);
    } catch (e: any) {
      showToast(String(e), "error");
    }
  };

  const handleSave = async (p: main.Profile) => {
    try {
      await SaveProfile(p);
      await reload();
      setEditing(null);
      showToast(`配置「${p.name}」已保存`);
    } catch (e: any) {
      showToast(String(e), "error");
    }
  };

  const handleRestartExt = async () => {
    try {
      await RestartExtensionHost();
      showToast("VSCode 扩展已重启，新配置已生效");
    } catch (e: any) {
      showToast(String(e), "error");
    }
  };

  const handleDelete = async (name: string) => {
    try {
      await DeleteProfile(name);
      setSelected(null);
      await reload();
      showToast(`已删除「${name}」`);
    } catch (e: any) {
      showToast(String(e), "error");
    }
  };

  const handleImport = async () => {
    try {
      const imported = await ImportFromConfig();
      setEditing(imported);
      if (profileType(imported) === "codex") {
        await promptCodexInstall();
      }
    } catch (e: any) {
      showToast(String(e), "error");
    }
  };

  const currentCount = Number(!!current.claude) + Number(!!current.codex);

  return (
    <div style={{ padding: 10, height: "100vh", background: "var(--color-bg-base)", boxSizing: "border-box" }}>
    <div style={{ display:"flex", flexDirection:"column", height:"100%", borderRadius:12, overflow:"hidden", border:"1px solid var(--color-border)" }}>

      {/* 顶栏 */}
      <header
        className="flex items-center justify-between px-7 shrink-0"
        style={{
          height: 60,
          background: "var(--color-bg-surface)",
          borderBottom: "1px solid var(--color-border)",
          WebkitAppRegion: "drag",
        } as any}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleOpenSite}
            title="打开 https://seamod.ai"
            style={{
              display:"inline-flex", alignItems:"center", gap:12,
              background:"transparent", border:"none", padding:0,
              cursor:"pointer", WebkitAppRegion:"no-drag",
            } as any}
          >
          <div style={{ width:34, height:34, borderRadius:10, background:"var(--color-accent)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 6h16M4 12h16M4 18h7"/>
              <circle cx="18" cy="18" r="3"/>
              <path d="m21 21-1.5-1.5"/>
            </svg>
          </div>
          <span style={{ color:"var(--color-text-primary)", fontWeight:600, fontSize:15, letterSpacing:"0.02em" }}>seamod.ai</span>
          </button>
          {currentCount > 0 && (
            <span style={{
              display:"inline-flex", alignItems:"center", gap:8,
              background:"var(--color-accent-dim)", border:"1px solid rgba(59,130,246,0.25)",
              color:"var(--color-text-secondary)", fontSize:12, padding:"4px 12px", borderRadius:99,
            }}>
              <span style={{ width:6, height:6, borderRadius:"50%", background:"var(--color-success)", display:"inline-block" }} />
              {current.claude ? `Claude: ${current.claude}` : ""}
              {current.claude && current.codex ? " / " : ""}
              {current.codex ? `Codex: ${current.codex}` : ""}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3" style={{ WebkitAppRegion: "no-drag" } as any}>
          <button onClick={handleImport} style={{
            fontSize:13, color:"var(--color-text-secondary)",
            padding:"8px 18px", borderRadius:10,
            border:"1px solid var(--color-border)",
            background:"transparent", cursor:"pointer", transition:"all 0.15s",
          }}
            onMouseEnter={e => { (e.target as HTMLButtonElement).style.color = "var(--color-text-primary)"; (e.target as HTMLButtonElement).style.borderColor = "var(--color-border-hover)"; }}
            onMouseLeave={e => { (e.target as HTMLButtonElement).style.color = "var(--color-text-secondary)"; (e.target as HTMLButtonElement).style.borderColor = "var(--color-border)"; }}
          >
            导入当前配置
          </button>
          <button onClick={() => setEditing({ ...EMPTY })} style={{
            fontSize:13, fontWeight:500, color:"#fff",
            padding:"8px 20px", borderRadius:10,
            background:"var(--color-accent)", border:"none", cursor:"pointer",
            transition:"background 0.15s", display:"flex", alignItems:"center", gap:7,
          }}
            onMouseEnter={e => ((e.target as HTMLButtonElement).style.background = "var(--color-accent-hover)")}
            onMouseLeave={e => ((e.target as HTMLButtonElement).style.background = "var(--color-accent)")}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            新增配置
          </button>
        </div>
      </header>

      {/* 主体 */}
      <div className="flex flex-1 overflow-hidden">
        <ProfileList profiles={profiles} current={current} selected={selected} onSelect={handleSelect} />
        <div className="flex-1 overflow-y-auto" style={{ background: "var(--color-bg-base)" }}>
          {selected
            ? <ProfileDetail
                profile={selected}
                current={current}
                onUse={() => handleUse(selected)}
                onRestartExt={handleRestartExt}
                onEdit={() => setEditing({ ...selected })}
                onDelete={() => handleDelete(selected.name)}
              />
            : <EmptyHint onAdd={() => setEditing({ ...EMPTY })} />
          }
        </div>
      </div>

      {/* 状态栏 */}
      <footer style={{
        display:"flex", alignItems:"center", padding:"0 28px", height:38,
        background:"var(--color-bg-surface)", borderTop:"1px solid var(--color-border)",
        flexShrink:0,
      }}>
        <span style={{ display:"flex", alignItems:"center", gap:8, fontSize:12, color:"var(--color-text-muted)" }}>
          <span style={{ width:6, height:6, borderRadius:"50%", background: currentCount ? "var(--color-success)" : "var(--color-text-muted)", display:"inline-block" }} />
          {currentCount ? `已激活 ${currentCount} 个工具配置` : "未激活任何配置"}
        </span>
        <span style={{ flex:1 }} />
        <span style={{ fontSize:12, color:"var(--color-text-muted)" }}>{profiles.length} 个配置</span>
      </footer>

      {editing !== null && <ProfileForm initial={editing} onSave={handleSave} onCancel={() => setEditing(null)} onCodexSelected={promptCodexInstall} />}
      {showCodexInstallNotice && (
        <CodexInstallNotice
          onClose={() => setShowCodexInstallNotice(false)}
          onOpenInstall={() => setShowCodexInstallModal(true)}
        />
      )}
      {showCodexInstallModal && <CodexInstallModal onClose={() => setShowCodexInstallModal(false)} />}
      {toast && <Toast msg={toast.msg} type={toast.type} />}
    </div>
    </div>
  );
}

function EmptyHint({ onAdd }: { onAdd: () => void }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", height:"100%", gap:16 }}>
      <div style={{ width:64, height:64, borderRadius:18, background:"var(--color-bg-card)", border:"1px solid var(--color-border)", display:"flex", alignItems:"center", justifyContent:"center" }}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 9h6M9 13h4"/>
        </svg>
      </div>
      <div style={{ textAlign:"center" }}>
        <p style={{ color:"var(--color-text-secondary)", fontSize:14, fontWeight:500, marginBottom:6 }}>暂无配置</p>
        <p style={{ color:"var(--color-text-muted)", fontSize:12 }}>从左侧选择，或新建一个配置</p>
      </div>
      <button onClick={onAdd} style={{
        fontSize:13, fontWeight:500, color:"#fff", padding:"9px 22px", borderRadius:10,
        background:"var(--color-accent)", border:"none", cursor:"pointer", marginTop:4,
      }}>
        + 新增配置
      </button>
    </div>
  );
}

function CodexInstallNotice({ onClose, onOpenInstall }: { onClose: () => void; onOpenInstall: () => void }) {
  return (
    <div style={{
      position:"fixed", top:76, right:18, width:360, zIndex:40,
      background:"var(--color-bg-elevated)", border:"1px solid var(--color-border)",
      borderRadius:14, boxShadow:"0 18px 48px rgba(0,0,0,0.28)", overflow:"hidden",
    }}>
      <div style={{ display:"flex", alignItems:"flex-start", gap:12, padding:"16px 16px 14px" }}>
        <div style={{ width:30, height:30, borderRadius:10, background:"var(--color-codex-dim)", border:"1px solid rgba(167,139,250,0.25)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-codex)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
        </div>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ color:"var(--color-text-primary)", fontSize:13, fontWeight:600, marginBottom:4 }}>未检测到 Codex</div>
          <div style={{ color:"var(--color-text-secondary)", fontSize:12, lineHeight:1.6 }}>
            这是安装提醒，不会影响你继续查看、编辑或切换配置。
          </div>
        </div>
        <button onClick={onClose} style={{
          width:28, height:28, borderRadius:8, border:"1px solid var(--color-border)",
          background:"transparent", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center",
          color:"var(--color-text-muted)", fontSize:16, lineHeight:1, flexShrink:0,
        }}>×</button>
      </div>
      <div style={{ display:"flex", justifyContent:"flex-end", gap:10, padding:"0 16px 16px" }}>
        <button onClick={onClose} style={{
          padding:"8px 14px", borderRadius:10, fontSize:12,
          border:"1px solid var(--color-border)", background:"transparent",
          color:"var(--color-text-secondary)", cursor:"pointer",
        }}>
          稍后再说
        </button>
        <button onClick={onOpenInstall} style={{
          padding:"8px 14px", borderRadius:10, fontSize:12, fontWeight:500,
          background:"var(--color-accent)", color:"#fff", border:"none", cursor:"pointer",
        }}>
          查看安装
        </button>
      </div>
    </div>
  );
}

function CodexInstallModal({ onClose }: { onClose: () => void }) {
  return (
    <div style={{
      position:"fixed", inset:0, background:"rgba(0,0,0,0.72)",
      display:"flex", alignItems:"center", justifyContent:"center", zIndex:70,
      animation:"fade-in 0.15s ease-out",
    }}>
      <div style={{
        width:520, background:"var(--color-bg-elevated)", border:"1px solid var(--color-border)",
        borderRadius:18, boxShadow:"0 24px 80px rgba(0,0,0,0.62)", overflow:"hidden",
        animation:"slide-up 0.2s cubic-bezier(0.16,1,0.3,1)",
      }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"22px 26px", borderBottom:"1px solid var(--color-border)" }}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <div style={{ width:34, height:34, borderRadius:10, background:"var(--color-codex-dim)", border:"1px solid rgba(167,139,250,0.25)", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--color-codex)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
            </div>
            <div>
              <h2 style={{ fontSize:15, fontWeight:600, color:"var(--color-text-primary)", marginBottom:3 }}>未检测到 Codex</h2>
              <p style={{ fontSize:12, color:"var(--color-text-muted)" }}>这只是提醒，不会阻止你保存或切换配置</p>
            </div>
          </div>
          <button onClick={onClose} style={{
            width:32, height:32, borderRadius:8, border:"1px solid var(--color-border)",
            background:"transparent", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center",
            color:"var(--color-text-muted)", fontSize:18, lineHeight:1,
          }}>×</button>
        </div>
        <div style={{ padding:"24px 26px", display:"flex", flexDirection:"column", gap:16 }}>
          <Step index="1" title="安装 Node.js LTS">
            如果当前机器没有 npm，先安装 Node.js LTS，并确认 npm 已加入 PATH。
          </Step>
          <Step index="2" title="安装 Codex CLI 或桌面版">
            <Command text="npm install -g @openai/codex" />
          </Step>
          <Step index="3" title="验证命令">
            <Command text="codex --version" />
          </Step>
        </div>
        <div style={{ display:"flex", justifyContent:"flex-end", padding:"18px 26px", borderTop:"1px solid var(--color-border)", background:"rgba(11,14,22,0.4)" }}>
          <button onClick={onClose} style={{
            padding:"9px 22px", borderRadius:10, fontSize:13, fontWeight:500,
            background:"var(--color-accent)", color:"#fff", border:"none", cursor:"pointer",
          }}>知道了</button>
        </div>
      </div>
    </div>
  );
}

function Step({ index, title, children }: { index:string; title:string; children:React.ReactNode }) {
  return (
    <div style={{ display:"grid", gridTemplateColumns:"28px 1fr", gap:12 }}>
      <div style={{ width:24, height:24, borderRadius:8, background:"var(--color-bg-card)", border:"1px solid var(--color-border)", display:"flex", alignItems:"center", justifyContent:"center", color:"var(--color-codex)", fontSize:12, fontWeight:700 }}>
        {index}
      </div>
      <div>
        <div style={{ color:"var(--color-text-primary)", fontSize:13, fontWeight:600, marginBottom:6 }}>{title}</div>
        <div style={{ color:"var(--color-text-secondary)", fontSize:12, lineHeight:1.7 }}>{children}</div>
      </div>
    </div>
  );
}

function Command({ text }: { text:string }) {
  return (
    <code style={{
      display:"block", padding:"10px 12px", borderRadius:9,
      background:"var(--color-bg-input)", border:"1px solid var(--color-border)",
      color:"var(--color-text-primary)", fontSize:12, fontFamily:"Consolas, monospace", userSelect:"text",
    }}>{text}</code>
  );
}
