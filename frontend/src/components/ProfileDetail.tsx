// Author: caizh <brookstscai@gmail.com>

import { useEffect, useState } from "react";
import { main } from "../../wailsjs/go/models";
import { ClipboardSetText } from "../../wailsjs/runtime/runtime";

interface Props {
  profile: main.Profile;
  current: main.CurrentState;
  onUse: () => void;
  onRestartExt: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function profileType(profile: main.Profile) {
  return profile.type === "codex" ? "codex" : "claude";
}

export default function ProfileDetail({ profile, current, onUse, onRestartExt, onEdit, onDelete }: Props) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const type = profileType(profile);
  const isCodex = type === "codex";
  const isCurrent = isCodex ? profile.name === current.codex : profile.name === current.claude;
  const hasConfig = isCodex
    ? !!(profile.codex_url || profile.codex_key || profile.codex_model || profile.codex_reasoning_effort)
    : !!(profile.claude_url || profile.claude_key || profile.claude_model);

  const title = isCodex ? "Codex" : "Claude Code";
  const accentColor = isCodex ? "var(--color-codex)" : "var(--color-claude)";
  const accentDim = isCodex ? "var(--color-codex-dim)" : "var(--color-claude-dim)";
  const borderColor = isCodex ? "rgba(167,139,250,0.2)" : "rgba(96,165,250,0.2)";
  const icon = isCodex ? <CodeIcon color="var(--color-codex)" /> : <LayersIcon color="var(--color-claude)" />;

  return (
    <div style={{ padding: "36px 40px", maxWidth: 740 }}>

      {/* 页头：名称 + 操作 */}
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:32 }}>
        <div style={{ display:"flex", alignItems:"center", gap:16 }}>
          <div style={{
            width:52, height:52, borderRadius:16, flexShrink:0,
            background: isCurrent ? "var(--color-success-dim)" : accentDim,
            border:`1px solid ${isCurrent ? "rgba(34,197,94,0.25)" : borderColor}`,
            display:"flex", alignItems:"center", justifyContent:"center",
            fontSize:20, fontWeight:700,
            color: isCurrent ? "var(--color-success)" : accentColor,
          }}>
            {profile.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 style={{ fontSize:18, fontWeight:600, color:"var(--color-text-primary)", marginBottom:6 }}>
              {profile.name}
            </h1>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <span style={{
                display:"inline-flex", alignItems:"center", gap:6,
                background:accentDim, border:`1px solid ${borderColor}`,
                color:accentColor, fontSize:11, fontWeight:500,
                padding:"3px 10px", borderRadius:99,
              }}>
                {title}
              </span>
              {isCurrent ? (
                <span style={{
                  display:"inline-flex", alignItems:"center", gap:6,
                  background:"var(--color-success-dim)", border:"1px solid rgba(34,197,94,0.2)",
                  color:"var(--color-success)", fontSize:11, fontWeight:500,
                  padding:"3px 10px", borderRadius:99,
                }}>
                  <span style={{ width:5, height:5, borderRadius:"50%", background:"var(--color-success)", display:"inline-block" }} />
                  当前激活
                </span>
              ) : (
                <span style={{ fontSize:12, color:"var(--color-text-muted)" }}>未激活</span>
              )}
            </div>
          </div>
        </div>

        {/* 右侧操作按钮 */}
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <GhostBtn onClick={onEdit} icon={<EditIcon />}>编辑</GhostBtn>
          {confirmDelete ? (
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <span style={{ fontSize:12, color:"var(--color-danger)" }}>确认删除？</span>
              <DangerBtn onClick={onDelete}>确认</DangerBtn>
              <GhostBtn onClick={() => setConfirmDelete(false)}>取消</GhostBtn>
            </div>
          ) : (
            <IconBtn onClick={() => setConfirmDelete(true)} title="删除">
              <TrashIcon />
            </IconBtn>
          )}
        </div>
      </div>

      {/* 应用按钮区 */}
      <div style={{
        display:"flex", alignItems:"center", gap:10, marginBottom:28,
        padding:"16px 20px",
        background:"var(--color-bg-elevated)", border:"1px solid var(--color-border)", borderRadius:14,
      }}>
        <span style={{ fontSize:12, color:"var(--color-text-muted)", marginRight:4 }}>应用至：</span>

        <PrimaryBtn onClick={onUse} disabled={!hasConfig}>
          {icon} {title}
        </PrimaryBtn>

        <div style={{ flex:1 }} />

        {isCodex && (
          <button onClick={onRestartExt} title="重启 VSCode 扩展宿主，使 Codex 插件立即读取新配置" style={{
            display:"inline-flex", alignItems:"center", gap:7,
            padding:"8px 16px", borderRadius:9, fontSize:12, cursor:"pointer",
            background:"transparent", border:"1px solid var(--color-border)",
            color:"var(--color-text-muted)", transition:"all 0.12s", whiteSpace:"nowrap",
          }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-secondary)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--color-border-hover)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-muted)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--color-border)"; }}
          >
            <ReloadIcon /> 重启 VSCode 扩展
          </button>
        )}
      </div>

      <ConfigCard
        title={title}
        accentDim={accentDim}
        borderColor={borderColor}
        icon={icon}
        fields={isCodex
          ? [
              { label:"Base URL",         value:profile.codex_url },
              { label:"API Key",          value:profile.codex_key, secret:true },
              { label:"Model",            value:profile.codex_model },
              { label:"Reasoning Effort", value:profile.codex_reasoning_effort },
            ]
          : [
              { label:"Base URL", value:profile.claude_url },
              { label:"API Key",  value:profile.claude_key, secret:true },
              { label:"Model",    value:profile.claude_model },
            ]}
      />
    </div>
  );
}

/* 配置卡片 */
function ConfigCard({ title, accentDim, borderColor, icon, fields }: {
  title:string; accentDim:string; borderColor:string;
  icon:React.ReactNode; fields:{label:string;value?:string;secret?:boolean}[];
}) {
  const hasAny = fields.some(f => f.value);
  return (
    <div style={{ background:"var(--color-bg-elevated)", border:"1px solid var(--color-border)", borderRadius:16, overflow:"hidden", maxWidth:520 }}>
      <div style={{ display:"flex", alignItems:"center", gap:12, padding:"14px 20px", borderBottom:"1px solid var(--color-border)" }}>
        <div style={{ width:30, height:30, borderRadius:8, flexShrink:0, background:accentDim, border:`1px solid ${borderColor}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
          {icon}
        </div>
        <span style={{ fontSize:13, fontWeight:600, color:"var(--color-text-primary)" }}>{title}</span>
      </div>
      <div style={{ padding:"4px 0" }}>
        {!hasAny
          ? <div style={{ padding:"20px", textAlign:"center", fontSize:12, color:"var(--color-text-muted)" }}>未配置</div>
          : fields.map((f, i) => f.value ? <SecretField key={i} label={f.label} value={f.value} secret={f.secret} /> : null)
        }
      </div>
    </div>
  );
}

function SecretField({ label, value, secret }: { label:string; value:string; secret?:boolean }) {
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;

    const timer = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    const ok = await ClipboardSetText(value);
    if (ok) setCopied(true);
  };

  return (
    <div style={{ padding:"10px 20px" }}>
      <div style={{ fontSize:11, fontWeight:500, color:"var(--color-text-muted)", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.06em" }}>{label}</div>
      <div style={{ display:"flex", alignItems:"center", gap:8, background:"var(--color-bg-input)", border:"1px solid var(--color-border)", borderRadius:9, padding:"8px 12px" }}>
        <span style={{ flex:1, fontSize:12, color:"var(--color-text-secondary)", fontFamily:"monospace", wordBreak:"break-all", lineHeight:1.5, userSelect:"text", cursor:"text" }}>
          {secret && !show ? "••••••••••••••••" : value}
        </span>
        <button
          onClick={handleCopy}
          title={copied ? "已复制" : "复制"}
          style={{
            background:"none",
            border:"none",
            cursor:"pointer",
            color: copied ? "var(--color-success)" : "var(--color-text-muted)",
            padding:2,
            display:"flex",
            flexShrink:0,
          }}
          onMouseEnter={e => {
            if (!copied) (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-secondary)";
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.color = copied ? "var(--color-success)" : "var(--color-text-muted)";
          }}
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
        </button>
        {secret && (
          <button onClick={() => setShow(!show)} style={{ background:"none", border:"none", cursor:"pointer", color:"var(--color-text-muted)", padding:2, display:"flex", flexShrink:0 }}
            onMouseEnter={e => ((e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-secondary)")}
            onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-muted)")}
          >
            {show ? <EyeOff /> : <Eye />}
          </button>
        )}
      </div>
    </div>
  );
}

/* 按钮 */
function PrimaryBtn({ onClick, disabled, children }: { onClick:()=>void; disabled?:boolean; children:React.ReactNode }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      display:"inline-flex", alignItems:"center", gap:7, padding:"8px 18px", borderRadius:9,
      fontSize:13, fontWeight:500, border:"none", cursor: disabled ? "not-allowed" : "pointer",
      background: disabled ? "rgba(59,130,246,0.2)" : "var(--color-accent)",
      color: disabled ? "rgba(255,255,255,0.4)" : "#fff", transition:"background 0.12s",
    }}
      onMouseEnter={e => { if (!disabled) (e.currentTarget as HTMLButtonElement).style.background = "var(--color-accent-hover)"; }}
      onMouseLeave={e => { if (!disabled) (e.currentTarget as HTMLButtonElement).style.background = "var(--color-accent)"; }}
    >{children}</button>
  );
}

function GhostBtn({ onClick, icon, children }: { onClick:()=>void; icon?:React.ReactNode; children:React.ReactNode }) {
  return (
    <button onClick={onClick} style={{
      display:"inline-flex", alignItems:"center", gap:7, padding:"7px 16px", borderRadius:9,
      fontSize:13, cursor:"pointer", background:"transparent",
      border:"1px solid var(--color-border)", color:"var(--color-text-secondary)", transition:"all 0.12s",
    }}
      onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-primary)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--color-border-hover)"; }}
      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-secondary)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--color-border)"; }}
    >{icon}{children}</button>
  );
}

function DangerBtn({ onClick, children }: { onClick:()=>void; children:React.ReactNode }) {
  return (
    <button onClick={onClick} style={{
      display:"inline-flex", alignItems:"center", padding:"7px 14px", borderRadius:9,
      fontSize:13, cursor:"pointer", background:"var(--color-danger-dim)",
      border:"1px solid rgba(239,68,68,0.35)", color:"var(--color-danger)", transition:"all 0.12s",
    }}>{children}</button>
  );
}

function IconBtn({ onClick, title, children }: { onClick:()=>void; title?:string; children:React.ReactNode }) {
  return (
    <button onClick={onClick} title={title} style={{
      width:34, height:34, borderRadius:9, border:"1px solid var(--color-border)",
      background:"transparent", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center",
      color:"var(--color-text-muted)", transition:"all 0.12s",
    }}
      onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = "var(--color-danger)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(239,68,68,0.4)"; }}
      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-muted)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--color-border)"; }}
    >{children}</button>
  );
}

/* 图标 */
const Eye = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>;
const EyeOff = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>;
const CopyIcon = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>;
const CheckIcon = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
const EditIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const TrashIcon= () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>;
const LayersIcon = ({ color }: { color:string }) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>;
const CodeIcon = ({ color }: { color:string }) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>;
const ReloadIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>;
