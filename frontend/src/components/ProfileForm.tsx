// Author: caizh <brookstscai@gmail.com>

import { useState } from "react";
import { main } from "../../wailsjs/go/models";

interface Props {
  initial: main.Profile;
  onSave: (p: main.Profile) => void;
  onCancel: () => void;
  onCodexSelected?: () => void;
}

type ProfileType = "claude" | "codex";

const DEFAULT_CLAUDE_URL = "https://api.35api.com/sclaude";
const DEFAULT_CODEX_URL = "https://api.35api.com/sopenai/v1";
const DEFAULT_CODEX_MODEL = "gpt-5.5";
const DEFAULT_CODEX_REASONING_EFFORT = "high";

function getProfileType(profile: main.Profile): ProfileType {
  return profile.type === "codex" ? "codex" : "claude";
}

function withTypeDefaults(profile: main.Profile, type: ProfileType) {
  if (type === "codex") {
    return {
      ...sanitizeForType(profile, type),
      claude_url: "",
      claude_key: "",
      claude_model: "",
      codex_url: profile.codex_url || DEFAULT_CODEX_URL,
      codex_model: profile.codex_model || DEFAULT_CODEX_MODEL,
      codex_reasoning_effort: profile.codex_reasoning_effort || DEFAULT_CODEX_REASONING_EFFORT,
    };
  }
  return {
    ...sanitizeForType(profile, type),
    claude_url: profile.claude_url || DEFAULT_CLAUDE_URL,
    codex_url: "",
    codex_key: "",
    codex_model: "",
    codex_reasoning_effort: "",
  };
}

function sanitizeForType(profile: main.Profile, type: ProfileType) {
  if (type === "codex") {
    return {
      ...profile,
      type,
      claude_url: "",
      claude_key: "",
      claude_model: "",
    };
  }
  return {
    ...profile,
    type,
    codex_url: "",
    codex_key: "",
    codex_model: "",
    codex_reasoning_effort: "",
  };
}

export default function ProfileForm({ initial, onSave, onCancel, onCodexSelected }: Props) {
  const isNew = !initial.name;
  const [form, setForm] = useState<main.Profile>(() => withTypeDefaults(initial, getProfileType(initial)));
  const type = getProfileType(form);

  const set = (k: keyof main.Profile, v: string) =>
    setForm(prev => ({ ...prev, [k]: v }));

  const setType = (next: ProfileType) => {
    setForm(prev => withTypeDefaults(prev, next));
    if (next === "codex" && type !== "codex") {
      onCodexSelected?.();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSave(sanitizeForType(form, type));
  };

  return (
    <div
      style={{
        position:"fixed", inset:0, background:"rgba(0,0,0,0.75)",
        display:"flex", alignItems:"center", justifyContent:"center", zIndex:50,
        animation:"fade-in 0.15s ease-out",
      }}
    >
      <div
        style={{
          background:"var(--color-bg-elevated)", border:"1px solid var(--color-border)",
          borderRadius:20, width:560, maxHeight:"90vh", overflowY:"auto",
          boxShadow:"0 24px 80px rgba(0,0,0,0.6)",
          animation:"slide-up 0.2s cubic-bezier(0.16,1,0.3,1)",
        }}
      >

        {/* 标题栏 */}
        <div style={{
          display:"flex", alignItems:"center", justifyContent:"space-between",
          padding:"24px 32px", borderBottom:"1px solid var(--color-border)",
        }}>
          <div>
            <h2 style={{ fontSize:16, fontWeight:600, color:"var(--color-text-primary)", marginBottom: isNew ? 0 : 4 }}>
              {isNew ? "新增配置" : "编辑配置"}
            </h2>
            {!isNew && <p style={{ fontSize:12, color:"var(--color-text-muted)" }}>{initial.name}</p>}
          </div>
          <button onClick={onCancel} style={{
            width:32, height:32, borderRadius:8, border:"1px solid var(--color-border)",
            background:"transparent", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center",
            color:"var(--color-text-muted)", fontSize:18, lineHeight:1,
            transition:"all 0.12s",
          }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-primary)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--color-border-hover)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-muted)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--color-border)"; }}
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ padding:"28px 32px", display:"flex", flexDirection:"column", gap:24 }}>

            {/* 配置名称 */}
            <Field label="配置名称" required>
              <TextInput
                value={form.name}
                onChange={v => set("name", v)}
                placeholder="例如：ziji / prd / packapi"
                disabled={!isNew}
                autoFocus={isNew}
              />
            </Field>

            <Field label="配置类型" required>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <TypeOption
                  active={type === "claude"}
                  disabled={!isNew}
                  label="Claude Code"
                  color="var(--color-claude)"
                  dimColor="var(--color-claude-dim)"
                  icon={<LayersIcon color="var(--color-claude)" />}
                  onClick={() => setType("claude")}
                />
                <TypeOption
                  active={type === "codex"}
                  disabled={!isNew}
                  label="Codex"
                  color="var(--color-codex)"
                  dimColor="var(--color-codex-dim)"
                  icon={<CodeIcon color="var(--color-codex)" />}
                  onClick={() => setType("codex")}
                />
              </div>
            </Field>

            {/* 分隔线 */}
            <div style={{ height:1, background:"var(--color-border)" }} />

            <div style={{ display:"flex", flexDirection:"column", gap:22 }}>
              <SectionHead
                icon={type === "codex" ? <CodeIcon color="var(--color-codex)" /> : <LayersIcon color="var(--color-claude)" />}
                bgColor={type === "codex" ? "var(--color-codex-dim)" : "var(--color-claude-dim)"}
                borderColor={type === "codex" ? "rgba(167,139,250,0.2)" : "rgba(96,165,250,0.2)"}
                label={type === "codex" ? "Codex" : "Claude Code"}
              />

              {type === "claude" ? (
                <>
                  <Field label="Base URL">
                    <TextInput value={form.claude_url || ""} onChange={v => set("claude_url", v)} placeholder="http://host:port/sclaude" />
                  </Field>
                  <Field label="API Key">
                    <TextInput value={form.claude_key || ""} onChange={v => set("claude_key", v)} placeholder="sk-xxxxxxxxxxxxxxxx" type="password" />
                  </Field>
                  <Field label="Model">
                    <TextInput value={form.claude_model || ""} onChange={v => set("claude_model", v)} placeholder="claude-sonnet-4-6" />
                  </Field>
                </>
              ) : (
                <>
                  <Field label="Base URL">
                    <TextInput value={form.codex_url || ""} onChange={v => set("codex_url", v)} placeholder="http://host:port/v1" />
                  </Field>
                  <Field label="API Key">
                    <TextInput value={form.codex_key || ""} onChange={v => set("codex_key", v)} placeholder="sk-xxxxxxxxxxxxxxxx" type="password" />
                  </Field>
                  <Field label="Model">
                    <TextInput value={form.codex_model || ""} onChange={v => set("codex_model", v)} placeholder="gpt-5.5" />
                  </Field>
                  <Field label="Reasoning Effort">
                    <SelectInput
                      value={form.codex_reasoning_effort || ""}
                      onChange={v => set("codex_reasoning_effort", v)}
                      options={[
                        { value:"",      label:"不设置" },
                        { value:"low",   label:"low - 低" },
                        { value:"medium",label:"medium - 中" },
                        { value:"high",  label:"high - 高" },
                        { value:"xhigh", label:"xhigh - 极高" },
                      ]}
                    />
                  </Field>
                </>
              )}
            </div>
          </div>

          {/* 底部按钮 */}
          <div style={{
            display:"flex", alignItems:"center", justifyContent:"flex-end", gap:12,
            padding:"20px 32px", borderTop:"1px solid var(--color-border)",
            background:"rgba(11,14,22,0.4)", borderRadius:"0 0 20px 20px",
          }}>
            <button type="button" onClick={onCancel} style={{
              padding:"9px 22px", borderRadius:10, fontSize:13,
              border:"1px solid var(--color-border)", background:"transparent",
              color:"var(--color-text-secondary)", cursor:"pointer", transition:"all 0.12s",
            }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-primary)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--color-border-hover)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-secondary)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--color-border)"; }}
            >
              取消
            </button>
            <button type="submit" disabled={!form.name.trim()} style={{
              padding:"9px 26px", borderRadius:10, fontSize:13, fontWeight:500,
              background: form.name.trim() ? "var(--color-accent)" : "rgba(59,130,246,0.3)",
              color:"#fff", border:"none", cursor: form.name.trim() ? "pointer" : "not-allowed",
              transition:"background 0.12s",
            }}
              onMouseEnter={e => { if (form.name.trim()) (e.currentTarget as HTMLButtonElement).style.background = "var(--color-accent-hover)"; }}
              onMouseLeave={e => { if (form.name.trim()) (e.currentTarget as HTMLButtonElement).style.background = "var(--color-accent)"; }}
            >
              保存配置
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* 子组件 */

function TypeOption({ active, disabled, label, icon, color, dimColor, onClick }: {
  active:boolean; disabled?:boolean; label:string; icon:React.ReactNode; color:string; dimColor:string; onClick:()=>void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        display:"flex", alignItems:"center", gap:10, height:46, padding:"0 14px",
        borderRadius:11, border:`1px solid ${active ? color : "var(--color-border)"}`,
        background: active ? dimColor : "var(--color-bg-input)",
        color: active ? "var(--color-text-primary)" : "var(--color-text-secondary)",
        cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.65 : 1,
        transition:"all 0.12s",
      }}
    >
      <span style={{ width:24, height:24, borderRadius:8, background:dimColor, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
        {icon}
      </span>
      <span style={{ fontSize:13, fontWeight:600, whiteSpace:"nowrap" }}>{label}</span>
    </button>
  );
}

function SectionHead({ icon, bgColor, borderColor, label }: {
  icon: React.ReactNode; bgColor: string; borderColor: string; label: string;
}) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:12 }}>
      <div style={{ width:32, height:32, borderRadius:9, background:bgColor, border:`1px solid ${borderColor}`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
        {icon}
      </div>
      <span style={{ fontSize:13, fontWeight:600, color:"var(--color-text-primary)" }}>{label}</span>
    </div>
  );
}

function Field({ label, required, children }: { label:string; required?:boolean; children:React.ReactNode }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
      <label style={{ fontSize:12, fontWeight:500, color:"var(--color-text-secondary)" }}>
        {label}
        {required && <span style={{ color:"var(--color-danger)", marginLeft:3 }}>*</span>}
      </label>
      {children}
    </div>
  );
}

function TextInput({ value, onChange, placeholder, type="text", disabled, autoFocus }: {
  value:string; onChange:(v:string)=>void; placeholder?:string; type?:string; disabled?:boolean; autoFocus?:boolean;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      autoFocus={autoFocus}
      style={{
        width:"100%", padding:"10px 14px", borderRadius:10, fontSize:13,
        background:"var(--color-bg-input)", border:"1px solid var(--color-border)",
        color:"var(--color-text-primary)", outline:"none",
        opacity: disabled ? 0.4 : 1, cursor: disabled ? "not-allowed" : "text",
        transition:"border-color 0.12s",
      }}
      onFocus={e => { (e.target as HTMLInputElement).style.borderColor = "var(--color-border-focus)"; (e.target as HTMLInputElement).style.boxShadow = "0 0 0 3px var(--color-accent-ring)"; }}
      onBlur={e  => { (e.target as HTMLInputElement).style.borderColor = "var(--color-border)"; (e.target as HTMLInputElement).style.boxShadow = "none"; }}
    />
  );
}

function SelectInput({ value, onChange, options }: {
  value:string; onChange:(v:string)=>void; options:{value:string;label:string}[];
}) {
  return (
    <div style={{ position:"relative" }}>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{
          width:"100%", padding:"10px 36px 10px 14px", borderRadius:10, fontSize:13,
          background:"var(--color-bg-input)", border:"1px solid var(--color-border)",
          color:"var(--color-text-primary)", outline:"none",
          appearance:"none", cursor:"pointer", transition:"border-color 0.12s",
        }}
        onFocus={e => { (e.target as HTMLSelectElement).style.borderColor = "var(--color-border-focus)"; (e.target as HTMLSelectElement).style.boxShadow = "0 0 0 3px var(--color-accent-ring)"; }}
        onBlur={e  => { (e.target as HTMLSelectElement).style.borderColor = "var(--color-border)"; (e.target as HTMLSelectElement).style.boxShadow = "none"; }}
      >
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <div style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", pointerEvents:"none", color:"var(--color-text-muted)" }}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="6 9 12 15 18 9"/></svg>
      </div>
    </div>
  );
}

const LayersIcon = ({ color }: { color:string }) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>;
const CodeIcon = ({ color }: { color:string }) => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>;
