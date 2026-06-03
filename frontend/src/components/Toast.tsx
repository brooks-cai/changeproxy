// Author: caizh <brookstscai@gmail.com>

interface Props { msg: string; type: "success" | "error" }

export default function Toast({ msg, type }: Props) {
  const isSuccess = type === "success";
  return (
    <div style={{
      position:"fixed", bottom:32, left:"50%", transform:"translateX(-50%)",
      zIndex:100, pointerEvents:"none",
      animation:"slide-up 0.2s cubic-bezier(0.16,1,0.3,1)",
    }}>
      <div style={{
        display:"flex", alignItems:"center", gap:12,
        padding:"12px 20px", borderRadius:14,
        background:"var(--color-bg-elevated)",
        border:`1px solid ${isSuccess ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.3)"}`,
        boxShadow:"0 12px 40px rgba(0,0,0,0.5)",
        fontSize:13,
        color: isSuccess ? "var(--color-success)" : "var(--color-danger)",
      }}>
        <div style={{
          width:22, height:22, borderRadius:"50%", flexShrink:0,
          background: isSuccess ? "var(--color-success-dim)" : "var(--color-danger-dim)",
          display:"flex", alignItems:"center", justifyContent:"center",
        }}>
          {isSuccess
            ? <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            : <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          }
        </div>
        <span style={{ color:"var(--color-text-primary)", fontWeight:450 }}>{msg}</span>
      </div>
    </div>
  );
}
