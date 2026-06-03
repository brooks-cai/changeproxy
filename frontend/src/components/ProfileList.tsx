// Author: caizh <brookstscai@gmail.com>

import { main } from "../../wailsjs/go/models";

interface Props {
  profiles: main.Profile[];
  current: main.CurrentState;
  selected: main.Profile | null;
  onSelect: (p: main.Profile) => void;
}

function profileType(profile: main.Profile) {
  return profile.type === "codex" ? "codex" : "claude";
}

export default function ProfileList({ profiles, current, selected, onSelect }: Props) {
  const sorted = [...profiles].sort((a, b) => {
    const aActive = a.name === current.claude || a.name === current.codex;
    const bActive = b.name === current.claude || b.name === current.codex;
    if (aActive && !bActive) return -1;
    if (bActive && !aActive) return 1;
    return a.name.localeCompare(b.name);
  });

  return (
    <aside style={{
      width: 220, flexShrink: 0,
      background: "var(--color-bg-surface)",
      borderRight: "1px solid var(--color-border)",
      display: "flex", flexDirection: "column", overflow: "hidden",
    }}>
      {/* 标题 */}
      <div style={{ padding: "22px 20px 12px" }}>
        <span style={{ fontSize:11, fontWeight:600, color:"var(--color-text-muted)", letterSpacing:"0.08em", textTransform:"uppercase" }}>
          配置列表
        </span>
      </div>

      {/* 列表 */}
      <div style={{ flex:1, overflowY:"auto", padding:"4px 10px 16px" }}>
        {sorted.length === 0 && (
          <div style={{ textAlign:"center", padding:"40px 16px", color:"var(--color-text-muted)", fontSize:12, lineHeight:1.8 }}>
            暂无配置<br/>
            <span style={{ color:"var(--color-text-muted)", opacity:0.6, fontSize:11 }}>点击顶部「新增配置」</span>
          </div>
        )}

        {sorted.map(p => {
          const type = profileType(p);
          const isActive = type === "codex" ? p.name === current.codex : p.name === current.claude;
          const isSelected = p.name === selected?.name;
          return (
            <ProfileItem
              key={p.name}
              name={p.name}
              type={type}
              isActive={isActive}
              isSelected={isSelected}
              onClick={() => onSelect(p)}
            />
          );
        })}
      </div>
    </aside>
  );
}

function ProfileItem({ name, type, isActive, isSelected, onClick }: {
  name: string; type: "claude" | "codex"; isActive: boolean; isSelected: boolean; onClick: () => void;
}) {
  const accent = type === "codex" ? "var(--color-codex)" : "var(--color-claude)";
  const dim = type === "codex" ? "var(--color-codex-dim)" : "var(--color-claude-dim)";
  const label = type === "codex" ? "Codex" : "Claude";
  const avatarBg = isActive
    ? "var(--color-success-dim)"
    : isSelected ? dim : "var(--color-bg-card)";
  const avatarColor = isActive
    ? "var(--color-success)"
    : isSelected ? accent : "var(--color-text-muted)";

  return (
    <button
      onClick={onClick}
      style={{
        width: "100%", textAlign: "left",
        padding: "10px 12px", borderRadius: 12, marginBottom: 4,
        display: "flex", alignItems: "center", gap: 12,
        background: isSelected ? dim : "transparent",
        border: isSelected ? "1px solid rgba(59,130,246,0.2)" : "1px solid transparent",
        cursor: "pointer", transition: "all 0.12s",
      }}
      onMouseEnter={e => {
        if (!isSelected) (e.currentTarget as HTMLButtonElement).style.background = "var(--color-bg-elevated)";
      }}
      onMouseLeave={e => {
        if (!isSelected) (e.currentTarget as HTMLButtonElement).style.background = "transparent";
      }}
    >
      {/* 头像 */}
      <div style={{
        width: 36, height: 36, borderRadius: 10, flexShrink: 0,
        background: avatarBg,
        border: `1px solid ${isActive ? "rgba(34,197,94,0.2)" : isSelected ? "rgba(59,130,246,0.2)" : "var(--color-border)"}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 14, fontWeight: 700, color: avatarColor,
      }}>
        {name.charAt(0).toUpperCase()}
      </div>

      {/* 名称 + 状态 */}
      <div style={{ minWidth: 0 }}>
        <div style={{
          fontSize: 13, fontWeight: 500,
          color: isSelected ? "var(--color-text-primary)" : "var(--color-text-secondary)",
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        }}>
          {name}
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:3 }}>
          <span style={{ fontSize:11, color: accent }}>{label}</span>
          {isActive && (
            <>
              <span style={{ width:3, height:3, borderRadius:"50%", background:"var(--color-text-muted)", display:"inline-block" }} />
              <span style={{ fontSize:11, color:"var(--color-success)" }}>当前</span>
            </>
          )}
        </div>
      </div>
    </button>
  );
}
