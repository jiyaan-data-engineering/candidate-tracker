import { useState, useEffect, useCallback, useMemo, useRef } from "react";

// ============================================================
// HELPER COMPONENTS
// ============================================================
const BarRow = ({ label, value, max, color }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 12 }}>
    <div style={{ width: 110, fontSize: 12, color: "#94a3b8" }}>{label}</div>
    <div style={{ flex: 1, height: 10, background: "rgba(255,255,255,0.04)", borderRadius: 5, overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${max ? Math.round((value/max)*100) : 0}%`, background: `linear-gradient(90deg, ${color}, ${color}aa)`, borderRadius: 5, minWidth: value > 0 ? 12 : 0, transition: "width 0.8s ease", boxShadow: value > 0 ? `0 0 8px ${color}30` : "none" }} />
    </div>
    <div style={{ width: 30, fontSize: 14, fontWeight: 700, color, textAlign: "right" }}>{value}</div>
  </div>
);

const Step = ({ n, title, desc }) => (
  <div style={{ display: "flex", gap: 14, marginBottom: 16, alignItems: "flex-start" }}>
    <div style={{ width: 28, height: 28, borderRadius: 8, background: "linear-gradient(135deg, #6366f1, #8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#fff", flexShrink: 0 }}>{n}</div>
    <div><span style={{ fontWeight: 600, color: "#e2e8f0", fontSize: 13 }}>{title}</span><br /><span style={{ color: "#64748b", fontSize: 12, lineHeight: 1.6 }}>{desc}</span></div>
  </div>
);

// ============================================================
// CONSTANTS
// ============================================================
const STAGES = ["New","Active","Placed","Dropped"];
const STAGE_COLORS = {
  "New":"#6366f1","Active":"#f59e0b","Placed":"#22c55e","Dropped":"#ef4444"
};
const STAGE_ICONS = {
  "New":"📋","Active":"🔄","Placed":"🎉","Dropped":"❌"
};
const EXP_TYPES = ["Genuine","Semi Genuine","Fake"];
const EXP_COLORS = { "Genuine":"#22c55e", "Semi Genuine":"#f59e0b", "Fake":"#ef4444" };

const BATCHES = ["7","8","9","10","11","12","NA"];
const INTERVIEW_ROUNDS = ["Round 1 - Screening","Round 2 - Technical","Round 3 - Managerial","Round 4 - HR","Round 5 - Client"];

// ============================================================
// UTILITY FUNCTIONS
// ============================================================
const calcPriority = (c) => {
  let s = 0;
  if (c.expType === "Genuine") s += 40;
  else if (c.expType === "Semi Genuine") s += 25;
  else s += 10;
  s += Math.min(parseFloat(c.yearsExp)||0, 10) * 3;
  if (c.source === "Training") s += 15;
  else if (c.source === "3rd Party") s += 10;
  const stageBonus = {New:0,Active:15,Placed:30};
  s += stageBonus[c.stage] || 0;
  const days = Math.floor((Date.now() - new Date(c.timestamp || c.submissionDate).getTime()) / 86400000);
  if (days < 30) s += 10; else if (days < 60) s += 5;
  return s;
};

const calcPredDays = (c) => {
  const score = calcPriority(c);
  let base = 90 - score;
  if (c.expType === "Fake") base += 20;
  else if (c.expType === "Semi Genuine") base += 10;
  return Math.max(7, base);
};

const daysSince = (date) => Math.floor((Date.now() - new Date(date).getTime()) / 86400000);
const fmt = (d) => (d instanceof Date ? d : new Date(d)).toISOString().split("T")[0];

const standardizeDate = (dStr) => {
  if (!dStr) return "";
  let s = String(dStr).trim();
  // Strip ISO time portion
  if (s.includes("T")) s = s.split("T")[0];
  // Strip space-separated time portion (e.g. "08/05/2026 00:31:53")
  if (s.includes(" ")) s = s.split(" ")[0];
  const parts = s.split(/[/-]/);
  if (parts.length === 3) {
    if (parts[2].length === 4) {
      return `${parts[2]}-${parts[1].padStart(2,'0')}-${parts[0].padStart(2,'0')}`;
    } else if (parts[0].length === 4) {
      return `${parts[0]}-${parts[1].padStart(2,'0')}-${parts[2].padStart(2,'0')}`;
    }
  }
  return s;
};

const formatDisplayTime = (tStr) => {
  if (!tStr) return "—";
  let s = String(tStr).trim();
  if (s.includes("T")) {
    const timePart = s.split("T")[1];
    const hm = timePart.split(":");
    if (hm.length >= 2) return `${hm[0]}:${hm[1]}`;
  }
  // Try to clean up '1899-12-30 ' prefix if getDisplayValues() returned a raw date-time string
  if (s.startsWith("1899-12-30") || s.includes("1899")) {
    const parts = s.split(" ");
    if (parts.length > 1) return parts[1];
  }
  return s;
};

// Simple hash for password storage (not crypto-grade, but sufficient for client-side gating)
const simpleHash = (str) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return 'h_' + Math.abs(hash).toString(36);
};

const DEFAULT_CREDENTIALS = { username: 'admin', passwordHash: simpleHash('admin123') };

// ============================================================
// LOGIN SCREEN
// ============================================================
function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    // Small delay for UX feel
    await new Promise(r => setTimeout(r, 600));
    
    let storedCreds = null;
    try {
      const saved = await window.storage.get('tracker-credentials');
      if (saved && saved.value) storedCreds = JSON.parse(saved.value);
    } catch (e) {
      console.error("Storage get error:", e);
    }
    
    const creds = storedCreds || DEFAULT_CREDENTIALS;
    const inputHash = simpleHash(password);
    
    if (username === creds.username && inputHash === creds.passwordHash) {
      const session = { user: username, token: simpleHash(username + Date.now()), loginAt: new Date().toISOString() };
      try { await window.storage.set('tracker-session', JSON.stringify(session)); } catch (e) { console.error("Storage set session error:", e); }
      onLogin(session);
    } else {
      setError('Invalid username or password');
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: '#060b18', position: 'relative', overflow: 'hidden'
    }}>
      {/* Animated background orbs */}
      <div style={{ position: 'absolute', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.08), transparent 70%)', top: '-10%', left: '-5%', animation: 'float 8s ease-in-out infinite' }} />
      <div style={{ position: 'absolute', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,92,246,0.06), transparent 70%)', bottom: '-5%', right: '-3%', animation: 'float 10s ease-in-out infinite reverse' }} />
      <div style={{ position: 'absolute', width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(34,197,94,0.04), transparent 70%)', top: '40%', right: '20%', animation: 'float 12s ease-in-out infinite' }} />
      
      <div style={{
        width: 420, padding: 44, borderRadius: 24,
        background: 'rgba(255,255,255,0.02)', backdropFilter: 'blur(40px)',
        border: '1px solid rgba(255,255,255,0.06)',
        boxShadow: '0 25px 80px rgba(0,0,0,0.5), 0 0 60px rgba(99,102,241,0.05)',
        animation: 'fadeInUp 0.6s ease', position: 'relative', zIndex: 2
      }}>
        {/* Logo / Brand */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{
            width: 64, height: 64, borderRadius: 20, margin: '0 auto 18px',
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6, #6366f1)',
            backgroundSize: '200% 200%', animation: 'gradientShift 4s ease infinite',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 32px rgba(99,102,241,0.3)'
          }}>
            <svg width="30" height="30" fill="none" stroke="#fff" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
            </svg>
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.03em', color: '#e2e8f0' }}>Candidate Tracker</div>
          <div style={{ fontSize: 12, color: '#475569', marginTop: 4, fontWeight: 500 }}>Sign in to access your recruitment dashboard</div>
        </div>

        <form onSubmit={handleLogin}>
          {/* Username */}
          <div style={{ marginBottom: 18 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Username</label>
            <div style={{ position: 'relative' }}>
              <svg width="16" height="16" fill="none" stroke="#475569" strokeWidth="2" viewBox="0 0 24 24" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}>
                <path d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
              </svg>
              <input value={username} onChange={e => setUsername(e.target.value)} placeholder="Enter username"
                style={{
                  width: '100%', padding: '12px 14px 12px 42px', fontSize: 13, borderRadius: 12,
                  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                  color: '#e2e8f0', outline: 'none', transition: 'border 0.2s, box-shadow 0.2s',
                  boxSizing: 'border-box'
                }}
                onFocus={e => { e.target.style.borderColor = 'rgba(99,102,241,0.4)'; e.target.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.1)'; }}
                onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.08)'; e.target.style.boxShadow = 'none'; }}
                autoFocus autoComplete="username" />
            </div>
          </div>

          {/* Password */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Password</label>
            <div style={{ position: 'relative' }}>
              <svg width="16" height="16" fill="none" stroke="#475569" strokeWidth="2" viewBox="0 0 24 24" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}>
                <path d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
              </svg>
              <input value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter password"
                type={showPassword ? 'text' : 'password'}
                style={{
                  width: '100%', padding: '12px 42px 12px 42px', fontSize: 13, borderRadius: 12,
                  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                  color: '#e2e8f0', outline: 'none', transition: 'border 0.2s, box-shadow 0.2s',
                  boxSizing: 'border-box'
                }}
                onFocus={e => { e.target.style.borderColor = 'rgba(99,102,241,0.4)'; e.target.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.1)'; }}
                onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.08)'; e.target.style.boxShadow = 'none'; }}
                autoComplete="current-password" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} style={{
                position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                background: 'none', border: 'none', cursor: 'pointer', color: '#475569', padding: 4
              }}>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  {showPassword
                    ? <path d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                    : <><path d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></>
                  }
                </svg>
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div style={{
              padding: '10px 14px', borderRadius: 10, marginBottom: 18,
              background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)',
              color: '#fca5a5', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8,
              animation: 'fadeInUp 0.3s ease'
            }}>
              <svg width="16" height="16" fill="none" stroke="#ef4444" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>
              {error}
            </div>
          )}

          {/* Login Button */}
          <button type="submit" disabled={loading || !username || !password} style={{
            width: '100%', padding: '13px 0', borderRadius: 12, border: 'none', fontSize: 14, fontWeight: 700,
            cursor: loading ? 'wait' : 'pointer',
            background: loading ? 'rgba(99,102,241,0.3)' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            color: '#fff', transition: 'all 0.3s',
            boxShadow: loading ? 'none' : '0 4px 20px rgba(99,102,241,0.3)',
            opacity: (!username || !password) ? 0.5 : 1,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
          }}>
            {loading ? (
              <><div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTop: '2px solid #fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} /> Signing in...</>
            ) : 'Sign In'}
          </button>
        </form>

        {/* Footer hint */}
        <div style={{ textAlign: 'center', marginTop: 24, fontSize: 11, color: '#334155' }}>
          Default: admin / admin123 · Change in Settings
        </div>
      </div>

      <style>{`
        @keyframes float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-20px); } }
        @keyframes gradientShift { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
      `}</style>
    </div>
  );
}

// Avatar component — shows photo if available, initials fallback
function CandidateAvatar({ candidate, size = 36 }) {
  const initials = (candidate.name || "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const colors = ["#6366f1","#8b5cf6","#ec4899","#14b8a6","#f59e0b","#22c55e","#ef4444"];
  const colorIdx = (candidate.name || "").charCodeAt(0) % colors.length;
  const bgColor = colors[colorIdx];

  if (candidate.photo) {
    return (
      <div style={{ width: size, height: size, borderRadius: size * 0.3, overflow: "hidden", flexShrink: 0, border: "2px solid rgba(255,255,255,0.08)" }}>
        <img src={candidate.photo} alt={candidate.name} style={{ width: "100%", height: "100%", objectFit: "cover" }}
          onError={e => { e.currentTarget.style.display = "none"; e.currentTarget.nextSibling.style.display = "flex"; }} />
        <div style={{ display: "none", width: size, height: size, borderRadius: size * 0.3, background: `linear-gradient(135deg, ${bgColor}, ${bgColor}cc)`, alignItems: "center", justifyContent: "center", fontSize: size * 0.35, fontWeight: 700, color: "#fff" }}>{initials}</div>
      </div>
    );
  }
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.3, background: `linear-gradient(135deg, ${bgColor}, ${bgColor}cc)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.35, fontWeight: 700, color: "#fff", flexShrink: 0 }}>{initials}</div>
  );
}

// ============================================================
// SVG ICONS (inline for zero-dependency)
// ============================================================
const Icons = {
  dashboard: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="4" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="11" width="7" height="10" rx="1.5"/></svg>,
  pipeline: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0H5a2 2 0 01-2-2v-4m6 6h10a2 2 0 002-2v-4M3 9h18M3 15h18"/></svg>,
  candidates: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"/></svg>,
  interviews: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155"/></svg>,
  priority: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"/></svg>,
  analytics: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M10.5 6a7.5 7.5 0 107.5 7.5h-7.5V6z"/><path d="M13.5 10.5H21A7.5 7.5 0 0013.5 3v7.5z"/></svg>,
  settings: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z"/><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>,
  plus: <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 4.5v15m7.5-7.5h-15"/></svg>,
  sync: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182"/></svg>,
  close: <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12"/></svg>,
  search: <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"/></svg>,
  edit: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"/></svg>,
  trash: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>,
  chevron: <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M8.25 4.5l7.5 7.5-7.5 7.5"/></svg>,
  menu: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"/></svg>,
  send: <svg width="18" height="18" fill="none" viewBox="0 0 24 24"><path d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  deleted: <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"/></svg>,
  restore: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3"/></svg>,
};

// ============================================================
// DEFAULT DATA
// ============================================================
const defaultCandidates = [
  {id:"GCP-001",name:"Pranav",email:"",phone:"",source:"Training",referredBy:"",expType:"Fake",yearsExp:4,batch:"7",stage:"Placed",timestamp:"2026-01-15",lastUpdated:"2026-04-10",noticePeriod:"",noticeLWD:"",photo:"",remarks:""},
  {id:"GCP-002",name:"Bala Chandra Patel",email:"",phone:"",source:"Training",referredBy:"",expType:"Fake",yearsExp:5,batch:"7",stage:"Interview Completed",timestamp:"2026-02-01",lastUpdated:"2026-04-05",noticePeriod:"",noticeLWD:"",photo:"",remarks:""},
  {id:"GCP-003",name:"Durga Koteswar",email:"",phone:"",source:"Training",referredBy:"",expType:"Genuine",yearsExp:4,batch:"7",stage:"Interview Completed",timestamp:"2026-02-05",lastUpdated:"2026-04-08",noticePeriod:"",noticeLWD:"",photo:"",remarks:""},
  {id:"GCP-004",name:"Rohith",email:"",phone:"",source:"3rd Party",referredBy:"",expType:"Semi Genuine",yearsExp:5,batch:"NA",stage:"Submitted",timestamp:"2026-03-01",lastUpdated:"2026-03-01",noticePeriod:"30",noticeLWD:"2026-04-01",photo:"",remarks:""},
  {id:"GCP-005",name:"Pradeep",email:"",phone:"",source:"Training",referredBy:"",expType:"Genuine",yearsExp:5.8,batch:"NA",stage:"Dropped",timestamp:"2026-02-20",lastUpdated:"2026-03-25",noticePeriod:"",noticeLWD:"",photo:"",remarks:""},
  {id:"GCP-006",name:"Vijay Bhaskar",email:"",phone:"",source:"3rd Party",referredBy:"",expType:"Genuine",yearsExp:7,batch:"NA",stage:"Interview Scheduled",timestamp:"2026-03-10",lastUpdated:"2026-04-12",noticePeriod:"60",noticeLWD:"2026-05-10",photo:"",remarks:""},
  {id:"GCP-007",name:"Rajput Singh",email:"",phone:"",source:"3rd Party",referredBy:"",expType:"Genuine",yearsExp:9,batch:"NA",stage:"Interview Scheduled",timestamp:"2026-03-05",lastUpdated:"2026-04-11",noticePeriod:"",noticeLWD:"",photo:"",remarks:""},
  {id:"GCP-008",name:"Akhil Dheeraj",email:"",phone:"",source:"Training",referredBy:"",expType:"Semi Genuine",yearsExp:3.8,batch:"8",stage:"Submitted",timestamp:"2026-03-20",lastUpdated:"2026-03-20",noticePeriod:"",noticeLWD:"",photo:"",remarks:""},
  {id:"GCP-009",name:"Sai Uthej",email:"",phone:"",source:"Training",referredBy:"",expType:"Semi Genuine",yearsExp:4,batch:"7",stage:"Interview Completed",timestamp:"2026-02-25",lastUpdated:"2026-04-06",noticePeriod:"",noticeLWD:"",photo:"",remarks:""},
  {id:"GCP-010",name:"Ravi Kiran",email:"",phone:"",source:"Training",referredBy:"",expType:"Semi Genuine",yearsExp:5,batch:"8",stage:"Submitted",timestamp:"2026-03-22",lastUpdated:"2026-03-22",noticePeriod:"",noticeLWD:"",photo:"",remarks:""},
  {id:"GCP-011",name:"Jayachandra Prasad",email:"",phone:"",source:"Training",referredBy:"",expType:"Semi Genuine",yearsExp:5,batch:"9",stage:"Submitted",timestamp:"2026-04-01",lastUpdated:"2026-04-01",noticePeriod:"",noticeLWD:"",photo:"",remarks:""},
  {id:"GCP-012",name:"M V S Krishna P",email:"",phone:"",source:"3rd Party",referredBy:"",expType:"Fake",yearsExp:5,batch:"9",stage:"Submitted",timestamp:"2026-04-05",lastUpdated:"2026-04-05",noticePeriod:"",noticeLWD:"",photo:"",remarks:""},
  {id:"GCP-013",name:"Divya",email:"",phone:"",source:"3rd Party",referredBy:"",expType:"Fake",yearsExp:5,batch:"9",stage:"Submitted",timestamp:"2026-04-10",lastUpdated:"2026-04-10",noticePeriod:"",noticeLWD:"",photo:"",remarks:""},
];

// ============================================================
// REUSABLE UI COMPONENTS
// ============================================================

function GlassCard({ children, style, className = "", glow = false, onClick, onMouseEnter, onMouseLeave, ...props }) {
  return (
    <div onClick={onClick} onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}
      style={{
        background: "rgba(17, 24, 39, 0.6)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        border: "1px solid rgba(255,255,255,0.06)",
        borderRadius: 16,
        transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
        ...(glow ? { animation: "glowPulse 3s ease-in-out infinite" } : {}),
        ...style
      }} {...props}>
      {children}
    </div>
  );
}

function StatCard({ label, value, sub, color = "#6366f1", icon, delay = 0 }) {
  return (
    <GlassCard style={{ padding: 20, flex: 1, minWidth: 150, animation: `fadeInUp 0.5s ease ${delay}s both`, position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: -20, right: -20, width: 80, height: 80, borderRadius: "50%", background: `${color}08`, filter: "blur(20px)" }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", position: "relative" }}>
        <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em" }}>{label}</div>
        {icon && <div style={{ width: 32, height: 32, borderRadius: 10, background: `${color}15`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>{icon}</div>}
      </div>
      <div style={{ fontSize: 30, fontWeight: 800, color, marginTop: 8, letterSpacing: "-0.03em", animation: "countUp 0.6s ease both", animationDelay: `${delay + 0.2}s` }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>{sub}</div>}
    </GlassCard>
  );
}

function DonutChart({ value, max, color = "#6366f1", size = 80, strokeWidth = 8, label }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = max > 0 ? (value / max) : 0;
  const offset = circumference * (1 - pct);
  return (
    <div style={{ position: "relative", width: size, height: size, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={strokeWidth} />
        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke={color} strokeWidth={strokeWidth}
          strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 1s ease", animation: "donutDraw 1.2s ease forwards" }} />
      </svg>
      <div style={{ position: "absolute", textAlign: "center" }}>
        <div style={{ fontSize: size * 0.22, fontWeight: 800, color }}>{value}</div>
        {label && <div style={{ fontSize: 8, color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</div>}
      </div>
    </div>
  );
}

function Badge({ children, color, bg }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: 6, fontSize: 11,
      fontWeight: 600, background: bg || `${color}15`, color: color, whiteSpace: "nowrap", letterSpacing: "0.01em"
    }}>{children}</span>
  );
}

function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div style={{
      position: "fixed", top: 24, right: 24,
      background: toast.type === "error" ? "linear-gradient(135deg, #ef4444, #dc2626)" : "linear-gradient(135deg, #22c55e, #16a34a)",
      color: "#fff", padding: "14px 24px", borderRadius: 14, fontSize: 13, fontWeight: 600, zIndex: 9999,
      animation: "toastIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)",
      boxShadow: toast.type === "error" ? "0 12px 40px rgba(239,68,68,0.3)" : "0 12px 40px rgba(34,197,94,0.3)",
      display: "flex", alignItems: "center", gap: 8
    }}>
      <span style={{ fontSize: 16 }}>{toast.type === "error" ? "⚠" : "✓"}</span>
      {toast.msg}
    </div>
  );
}

function Modal({ onClose, title, children, width = 560 }) {
  return (
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", backdropFilter: "blur(12px)",
      zIndex: 300, display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
      animation: "fadeIn 0.2s ease"
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: "#0f172a", borderRadius: 20, border: "1px solid rgba(255,255,255,0.08)",
        width, maxWidth: "95vw", maxHeight: "88vh", overflow: "auto",
        animation: "scaleIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)",
        boxShadow: "0 24px 80px rgba(0,0,0,0.5)"
      }}>
        <div style={{
          display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 28px",
          borderBottom: "1px solid rgba(255,255,255,0.06)", position: "sticky", top: 0, background: "#0f172a", zIndex: 1, borderRadius: "20px 20px 0 0"
        }}>
          <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.01em" }}>{title}</div>
          <button onClick={onClose} style={{
            background: "rgba(255,255,255,0.05)", border: "none", color: "#64748b", width: 34, height: 34,
            display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 10, cursor: "pointer",
            transition: "all 0.15s"
          }} onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.1)"; e.currentTarget.style.color = "#e2e8f0"; }}
             onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.05)"; e.currentTarget.style.color = "#64748b"; }}>
            {Icons.close}
          </button>
        </div>
        <div style={{ padding: 28 }}>{children}</div>
      </div>
    </div>
  );
}

function FormField({ label, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</label>
      {children}
    </div>
  );
}

function BtnPrimary({ children, onClick, disabled, style }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      padding: "10px 22px", borderRadius: 10, border: "none",
      background: disabled ? "#1e1b4b" : "linear-gradient(135deg, #6366f1, #8b5cf6)",
      color: "#fff", fontSize: 13, fontWeight: 700, cursor: disabled ? "not-allowed" : "pointer",
      letterSpacing: "0.01em", transition: "all 0.2s", opacity: disabled ? 0.5 : 1,
      boxShadow: disabled ? "none" : "0 4px 16px rgba(99,102,241,0.3)", ...style
    }}>{children}</button>
  );
}

function BtnGhost({ children, onClick, color = "#94a3b8", style }) {
  return (
    <button onClick={onClick} style={{
      padding: "10px 18px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.08)",
      background: "transparent", color, fontSize: 13, fontWeight: 600, cursor: "pointer",
      transition: "all 0.2s", ...style
    }}>{children}</button>
  );
}

// ============================================================
// SIDEBAR NAVIGATION
// ============================================================
function Sidebar({ view, setView, stats, collapsed, setCollapsed }) {
  const navItems = [
    { key: "dashboard", label: "Dashboard", icon: Icons.dashboard },
    { key: "pipeline", label: "Pipeline", icon: Icons.pipeline },
    { key: "candidates", label: "Candidates", icon: Icons.candidates },
    { key: "interviews", label: "Interviews", icon: Icons.interviews },
    { key: "priority", label: "Priority", icon: Icons.priority },
    { key: "analytics", label: "Analytics", icon: Icons.analytics },
    { key: "deleted", label: "Deleted", icon: Icons.deleted },
    { key: "settings", label: "Settings", icon: Icons.settings },
  ];

  return (
    <div style={{
      width: collapsed ? 72 : 230,
      minHeight: "100vh",
      background: "rgba(15, 23, 42, 0.95)",
      backdropFilter: "blur(20px)",
      borderRight: "1px solid rgba(255,255,255,0.06)",
      display: "flex",
      flexDirection: "column",
      transition: "width 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
      position: "fixed",
      top: 0,
      left: 0,
      bottom: 0,
      zIndex: 50,
      overflow: "hidden"
    }}>
      {/* Logo */}
      <div style={{ padding: collapsed ? "20px 16px" : "20px 20px", display: "flex", alignItems: "center", gap: 12, borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
        <div style={{
          width: 38, height: 38, borderRadius: 12, flexShrink: 0,
          background: "linear-gradient(135deg, #6366f1, #8b5cf6, #a78bfa)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 16, fontWeight: 800, color: "#fff",
          boxShadow: "0 4px 16px rgba(99,102,241,0.3)"
        }}>G</div>
        {!collapsed && (
          <div style={{ animation: "fadeIn 0.3s ease", overflow: "hidden", whiteSpace: "nowrap" }}>
            <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: "-0.02em" }}>GCP Tracker</div>
            <div style={{ fontSize: 10, color: "#64748b", fontWeight: 500 }}>Data Engineer Pipeline</div>
          </div>
        )}
      </div>

      {/* Nav Items */}
      <div style={{ flex: 1, padding: "12px 8px", display: "flex", flexDirection: "column", gap: 2 }}>
        {navItems.map(n => {
          const isActive = view === n.key;
          return (
            <button key={n.key} onClick={() => setView(n.key)} style={{
              display: "flex", alignItems: "center", gap: 12,
              padding: collapsed ? "12px 16px" : "11px 16px",
              borderRadius: 12, border: "none", cursor: "pointer",
              background: isActive ? "rgba(99,102,241,0.12)" : "transparent",
              color: isActive ? "#818cf8" : "#64748b",
              fontSize: 13, fontWeight: isActive ? 600 : 500,
              transition: "all 0.2s", justifyContent: collapsed ? "center" : "flex-start",
              position: "relative", overflow: "hidden", width: "100%", textAlign: "left"
            }}
            onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = "rgba(255,255,255,0.04)"; e.currentTarget.style.color = isActive ? "#818cf8" : "#94a3b8"; }}
            onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = isActive ? "#818cf8" : "#64748b"; }}>
              {isActive && <div style={{ position: "absolute", left: 0, top: "50%", transform: "translateY(-50%)", width: 3, height: 20, borderRadius: 4, background: "#6366f1" }} />}
              <span style={{ flexShrink: 0 }}>{n.icon}</span>
              {!collapsed && <span style={{ whiteSpace: "nowrap" }}>{n.label}</span>}
            </button>
          );
        })}
      </div>

      {/* Collapse Toggle */}
      <div style={{ padding: "12px 8px", borderTop: "1px solid rgba(255,255,255,0.04)" }}>
        <button onClick={() => setCollapsed(!collapsed)} style={{
          width: "100%", display: "flex", alignItems: "center", justifyContent: collapsed ? "center" : "flex-start",
          gap: 12, padding: "10px 16px", borderRadius: 10, border: "none", background: "rgba(255,255,255,0.03)",
          color: "#475569", fontSize: 12, fontWeight: 500, cursor: "pointer", transition: "all 0.2s"
        }}>
          <span style={{ transform: collapsed ? "rotate(0deg)" : "rotate(180deg)", transition: "transform 0.3s", display: "flex" }}>{Icons.chevron}</span>
          {!collapsed && "Collapse"}
        </button>
      </div>

      {/* Stats Footer */}
      {!collapsed && (
        <div style={{ padding: "16px 20px", borderTop: "1px solid rgba(255,255,255,0.04)", animation: "fadeIn 0.3s ease" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#475569", marginBottom: 6 }}>
            <span>Pipeline</span>
            <span style={{ color: "#818cf8", fontWeight: 700 }}>{stats.activeCount} active</span>
          </div>
          <div style={{ height: 4, background: "rgba(255,255,255,0.04)", borderRadius: 2, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${stats.total ? (stats.placed/stats.total)*100 : 0}%`, background: "linear-gradient(90deg, #6366f1, #22c55e)", borderRadius: 2, transition: "width 0.6s ease" }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#475569", marginTop: 4 }}>
            <span>{stats.placed} placed</span>
            <span>{stats.total} total</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// DASHBOARD VIEW
// ============================================================
function DashboardView({ stats, candidates, sorted, setView, setSelectedCandidate }) {
  const stale = candidates.filter(c => c.stage !== "Placed" && c.stage !== "Dropped" && daysSince(c.lastUpdated) > 14);
  const onNotice = candidates.filter(c => c.noticePeriod && c.stage !== "Placed" && c.stage !== "Dropped");

  return (
    <div style={{ animation: "fadeInUp 0.4s ease" }}>
      {/* Stats Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 14, marginBottom: 24 }}>
        <StatCard label="Total" value={stats.total} icon="📊" color="#818cf8" delay={0} />
        <StatCard label="Active" value={stats.activeCount} sub="in pipeline" icon="🚀" color="#6366f1" delay={0.05} />
        <StatCard label="Placed" value={stats.placed} sub={`${stats.total ? Math.round((stats.placed/stats.total)*100) : 0}% rate`} icon="✅" color="#22c55e" delay={0.1} />
        <StatCard label="Dropped" value={stats.dropped} icon="📉" color="#ef4444" delay={0.15} />
        <StatCard label="On Notice" value={onNotice.length} sub="serving notice" icon="📋" color="#f97316" delay={0.2} />
        <StatCard label="Avg Score" value={stats.avgScore} sub="priority" icon="⚡" color="#f59e0b" delay={0.25} />
        <StatCard label="Stale" value={stats.staleCount} sub="> 14 days" icon="⏰" color={stats.staleCount > 0 ? "#ef4444" : "#22c55e"} delay={0.3} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 16, marginBottom: 16 }}>
        {/* Pipeline Snapshot */}
        <GlassCard style={{ padding: 24, animation: "fadeInUp 0.5s ease 0.1s both" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 700 }}>Pipeline Snapshot</div>
            <button onClick={() => setView("pipeline")} style={{ fontSize: 11, color: "#818cf8", background: "none", border: "none", cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
              View all {Icons.chevron}
            </button>
          </div>
          {STAGES.filter(s => s !== "Dropped").map(s => {
            const c = candidates.filter(x => x.stage === s).length;
            const pct = stats.total ? ((c / stats.total) * 100) : 0;
            return (
              <div key={s} style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 12 }}>
                <div style={{ width: 130, fontSize: 12, color: "#94a3b8", fontWeight: 500, display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 13 }}>{STAGE_ICONS[s]}</span>{s}
                </div>
                <div style={{ flex: 1, height: 8, background: "rgba(255,255,255,0.04)", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{
                    height: "100%", width: `${pct}%`, borderRadius: 4,
                    background: `linear-gradient(90deg, ${STAGE_COLORS[s]}, ${STAGE_COLORS[s]}cc)`,
                    transition: "width 0.8s cubic-bezier(0.4, 0, 0.2, 1)",
                    minWidth: c > 0 ? 12 : 0,
                    boxShadow: c > 0 ? `0 0 12px ${STAGE_COLORS[s]}40` : "none"
                  }} />
                </div>
                <div style={{ width: 30, fontSize: 14, fontWeight: 700, color: STAGE_COLORS[s], textAlign: "right" }}>{c}</div>
              </div>
            );
          })}
        </GlassCard>

        {/* Top Priority + Donuts */}
        <GlassCard style={{ padding: 24, animation: "fadeInUp 0.5s ease 0.15s both" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div style={{ fontSize: 15, fontWeight: 700 }}>Top Priority</div>
            <button onClick={() => setView("priority")} style={{ fontSize: 11, color: "#818cf8", background: "none", border: "none", cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
              View all {Icons.chevron}
            </button>
          </div>

          {/* Donut Row */}
          <div style={{ display: "flex", justifyContent: "space-around", marginBottom: 20, padding: "8px 0" }}>
            <DonutChart value={stats.placed} max={stats.total} color="#22c55e" size={72} label="Placed" />
            <DonutChart value={stats.activeCount} max={stats.total} color="#6366f1" size={72} label="Active" />
            <DonutChart value={stats.dropped} max={stats.total} color="#ef4444" size={72} label="Drop" />
          </div>

          {/* Priority List */}
          {sorted.slice(0, 4).map((c, i) => (
            <div key={c.id} onClick={() => setSelectedCandidate(c)} style={{
              display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10,
              cursor: "pointer", marginBottom: 4, transition: "all 0.2s",
              background: i === 0 ? "rgba(99,102,241,0.06)" : "transparent"
            }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(99,102,241,0.08)"}
            onMouseLeave={e => e.currentTarget.style.background = i === 0 ? "rgba(99,102,241,0.06)" : "transparent"}>
              <CandidateAvatar candidate={c} size={30} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                  {c.name}
                  {c.noticePeriod && <span style={{ fontSize: 9, color: "#f97316", background: "rgba(249,115,22,0.12)", padding: "1px 5px", borderRadius: 4, fontWeight: 600 }}>{c.noticePeriod}d NP</span>}
                </div>
                <div style={{ fontSize: 10, color: "#64748b" }}>{c.expType} · {c.yearsExp}yr · {c.stage}</div>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <div style={{ fontSize: 17, fontWeight: 800, color: "#818cf8" }}>{calcPriority(c)}</div>
                <div style={{ fontSize: 9, color: "#64748b" }}>~{calcPredDays(c)}d</div>
              </div>
            </div>
          ))}
        </GlassCard>
      </div>

      {/* Stale Candidates Alert */}
      {stale.length > 0 && (
        <GlassCard style={{
          padding: 20, borderColor: "rgba(239,68,68,0.15)",
          background: "rgba(239,68,68,0.04)", animation: "fadeInUp 0.5s ease 0.3s both"
        }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#ef4444", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
            <span>⚠️</span> Stale Candidates — Need Attention
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {stale.map(c => (
              <div key={c.id} onClick={() => setSelectedCandidate(c)} style={{
                background: "rgba(239,68,68,0.08)", borderRadius: 10, padding: "10px 14px",
                cursor: "pointer", fontSize: 12, transition: "all 0.2s", border: "1px solid rgba(239,68,68,0.1)",
                display: "flex", alignItems: "center", gap: 10
              }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(239,68,68,0.15)"}
              onMouseLeave={e => e.currentTarget.style.background = "rgba(239,68,68,0.08)"}>
                <CandidateAvatar candidate={c} size={28} />
                <div>
                  <span style={{ fontWeight: 600 }}>{c.name}</span>
                  <span style={{ color: "#ef4444", marginLeft: 8, fontWeight: 700 }}>{daysSince(c.lastUpdated)}d stale</span>
                  {c.noticePeriod && <span style={{ color: "#f97316", marginLeft: 6, fontSize: 10 }}>({c.noticePeriod}d NP)</span>}
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
}

// ============================================================
// PIPELINE VIEW (Kanban)
// ============================================================
function PipelineView({ candidates, updateStage, setSelectedCandidate }) {
  const [dragId, setDragId] = useState(null);
  const [dragOverStage, setDragOverStage] = useState(null);

  return (
    <div style={{ animation: "fadeInUp 0.4s ease" }}>
      <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Pipeline Board</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 20 }}>Drag and drop candidates between stages</div>
      <div style={{ display: "flex", gap: 12, overflowX: "auto", paddingBottom: 20 }}>
        {STAGES.map(stage => {
          const items = candidates.filter(c => c.stage === stage);
          const isDragOver = dragOverStage === stage;
          return (
            <div key={stage} style={{
              minWidth: 190, flex: 1, borderRadius: 16, overflow: "hidden",
              background: isDragOver ? "rgba(99,102,241,0.06)" : "rgba(17,24,39,0.5)",
              border: isDragOver ? "1px solid rgba(99,102,241,0.2)" : "1px solid rgba(255,255,255,0.04)",
              transition: "all 0.2s", backdropFilter: "blur(10px)"
            }}
            onDragOver={e => { e.preventDefault(); setDragOverStage(stage); }}
            onDragLeave={() => setDragOverStage(null)}
            onDrop={e => { e.preventDefault(); if (dragId) updateStage(dragId, stage); setDragId(null); setDragOverStage(null); }}>
              <div style={{
                padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center",
                borderBottom: `2px solid ${STAGE_COLORS[stage]}`,
                background: `linear-gradient(180deg, ${STAGE_COLORS[stage]}08, transparent)`
              }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: STAGE_COLORS[stage], display: "flex", alignItems: "center", gap: 6 }}>
                  {STAGE_ICONS[stage]} {stage}
                </div>
                <div style={{
                  background: `${STAGE_COLORS[stage]}18`, color: STAGE_COLORS[stage],
                  borderRadius: 20, padding: "2px 10px", fontSize: 11, fontWeight: 700
                }}>{items.length}</div>
              </div>
              <div style={{ padding: 8, minHeight: 100, maxHeight: 500, overflowY: "auto" }}>
                {items.map(c => (
                  <div key={c.id} draggable onDragStart={() => setDragId(c.id)} onClick={() => setSelectedCandidate(c)}
                    style={{
                      background: "rgba(255,255,255,0.02)", borderRadius: 12, padding: 14, marginBottom: 8,
                      cursor: "grab", border: "1px solid rgba(255,255,255,0.04)", transition: "all 0.2s"
                    }}
                    onMouseEnter={e => { e.currentTarget.style.border = "1px solid rgba(99,102,241,0.25)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                    onMouseLeave={e => { e.currentTarget.style.border = "1px solid rgba(255,255,255,0.04)"; e.currentTarget.style.transform = "translateY(0)"; }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                      <CandidateAvatar candidate={c} size={28} />
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{c.name}</div>
                    </div>
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 6 }}>
                      <Badge color={EXP_COLORS[c.expType]}>{c.expType}</Badge>
                      <Badge color="#94a3b8">{c.yearsExp}yr</Badge>
                      {c.batch !== "NA" && <Badge color="#818cf8">B{c.batch}</Badge>}
                    </div>
                    <div style={{ fontSize: 10, color: "#475569", display: "flex", justifyContent: "space-between" }}>
                      <span>Score: {calcPriority(c)}</span>
                      <span>{daysSince(c.timestamp || c.submissionDate)}d ago</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================
// CANDIDATES VIEW
// ============================================================
function CandidatesView({ candidates, allCandidates, searchTerm, setSearchTerm, filterStage, setFilterStage, filterExp, setFilterExp, filterReferredBy, setFilterReferredBy, setSelectedCandidate, dateFrom, setDateFrom, dateTo, setDateTo, dateField, setDateField }) {
  const setPreset = (key) => {
    const today = new Date();
    const start = new Date(today);
    if (key === "today") { setDateFrom(fmt(today)); setDateTo(fmt(today)); }
    else if (key === "week") { start.setDate(today.getDate()-7); setDateFrom(fmt(start)); setDateTo(fmt(today)); }
    else if (key === "month") { start.setMonth(today.getMonth()-1); setDateFrom(fmt(start)); setDateTo(fmt(today)); }
    else if (key === "quarter") { start.setMonth(today.getMonth()-3); setDateFrom(fmt(start)); setDateTo(fmt(today)); }
    else if (key === "clear") { setDateFrom(""); setDateTo(""); }
  };

  return (
    <div style={{ animation: "fadeInUp 0.4s ease" }}>
      {/* Filters Row */}
      <GlassCard style={{ padding: "16px 20px", marginBottom: 14 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
            <div style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#475569" }}>{Icons.search}</div>
            <input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search by name or ID..."
              style={{ paddingLeft: 36 }} />
          </div>
          <select value={filterStage} onChange={e => setFilterStage(e.target.value)} style={{ width: 160 }}>
            <option value="All">All stages</option>{STAGES.map(s => <option key={s}>{s}</option>)}
          </select>
          <select value={filterExp} onChange={e => setFilterExp(e.target.value)} style={{ width: 160 }}>
            <option value="All">All experience</option>{EXP_TYPES.map(e => <option key={e}>{e}</option>)}
          </select>
          <select value={filterReferredBy} onChange={e => setFilterReferredBy(e.target.value)} style={{ width: 160 }}>
            <option value="All">All referrals</option>
            <option value="None">Not Referred</option>
            {Array.from(new Set((allCandidates || candidates).map(c => c.referredBy).filter(Boolean))).sort().map(r => <option key={r} value={r}>{r}</option>)}
          </select>

        </div>
      </GlassCard>

      {/* Date Filter */}
      <GlassCard style={{ padding: "14px 20px", marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em" }}>Date</span>
          <select value={dateField} onChange={e => setDateField(e.target.value)} style={{ padding: "6px 10px", fontSize: 11, width: 140 }}>
            <option value="timestamp">Registered</option>
            <option value="lastUpdated">Last updated</option>
          </select>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} style={{ width: 140, padding: "6px 10px", fontSize: 12 }} />
          <span style={{ color: "#475569", fontSize: 11 }}>to</span>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} style={{ width: 140, padding: "6px 10px", fontSize: 12 }} />
          <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.06)" }} />
          {["week","month","quarter","clear"].map(k => (
            <button key={k} onClick={() => setPreset(k)} style={{
              padding: "5px 12px", borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: "pointer", transition: "all 0.15s",
              border: k === "clear" ? "1px solid rgba(239,68,68,0.2)" : "1px solid rgba(255,255,255,0.06)",
              background: "transparent", color: k === "clear" ? "#ef4444" : "#64748b"
            }}>{k === "week" ? "7d" : k === "month" ? "30d" : k === "quarter" ? "90d" : "Clear"}</button>
          ))}
          {(dateFrom || dateTo) && <span style={{ fontSize: 11, color: "#818cf8", fontWeight: 600 }}>{candidates.length} results</span>}
        </div>
      </GlassCard>

      {/* Table */}
      <GlassCard style={{ overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              {["","Name","Email","Type","Years","Referred By","Batch","Notice","LWD","Stage","Registered","Days","Score"].map(h => (
                <th key={h} style={{ padding: "14px 10px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.1em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {candidates.map((c, idx) => {
              const regDays = c.timestamp ? daysSince(c.timestamp) : "";
              return (
              <tr key={c.id} onClick={() => setSelectedCandidate(c)}
                style={{ borderBottom: "1px solid rgba(255,255,255,0.03)", cursor: "pointer", transition: "background 0.15s", animation: `fadeIn 0.3s ease ${idx * 0.02}s both` }}
                onMouseEnter={e => e.currentTarget.style.background = "rgba(99,102,241,0.04)"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                <td style={{ padding: "10px 10px", width: 44 }}><CandidateAvatar candidate={c} size={32} /></td>
                <td style={{ padding: "10px 10px" }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{c.name}</div>
                  <div style={{ fontSize: 10, color: "#475569" }}>{c.phone ? c.phone : "No Phone"}</div>
                </td>
                <td style={{ padding: "10px 10px", color: "#94a3b8", fontSize: 11, maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.email || "—"}</td>
                <td style={{ padding: "10px 10px" }}><Badge color={EXP_COLORS[c.expType]}>{c.expType}</Badge></td>
                <td style={{ padding: "10px 10px", color: "#94a3b8" }}>{c.yearsExp}</td>
                <td style={{ padding: "10px 10px", color: "#94a3b8" }}>{c.referredBy || "—"}</td>
                <td style={{ padding: "10px 10px", color: "#64748b" }}>{c.batch}</td>
                <td style={{ padding: "10px 10px", color: "#94a3b8", fontSize: 11 }}>{c.noticePeriod ? `${c.noticePeriod}d` : "—"}</td>
                <td style={{ padding: "10px 10px", color: c.noticeLWD ? "#f97316" : "#64748b", fontSize: 11, fontFamily: "monospace" }}>{c.noticeLWD || "—"}</td>
                <td style={{ padding: "10px 10px" }}><Badge color={STAGE_COLORS[c.stage]}>{c.stage}</Badge></td>
                <td style={{ padding: "10px 10px", color: "#64748b", fontSize: 11, fontFamily: "monospace" }}>{c.timestamp}</td>
                <td style={{ padding: "10px 10px", fontSize: 12, fontWeight: 700, color: regDays > 30 ? "#ef4444" : regDays > 14 ? "#f59e0b" : "#22c55e" }}>{regDays !== "" ? `${regDays}d` : "—"}</td>
                <td style={{ padding: "10px 10px", fontWeight: 700, color: "#818cf8" }}>{calcPriority(c)}</td>
              </tr>
              );
            })}
          </tbody>
        </table>
        {candidates.length === 0 && <div style={{ padding: 60, textAlign: "center", color: "#475569" }}>No candidates match your filters</div>}
      </GlassCard>
    </div>
  );
}

// ============================================================
// INTERVIEWS VIEW
// ============================================================
function InterviewsView({ interviews, candidates, setShowIntForm, intDateFrom, setIntDateFrom, intDateTo, setIntDateTo, totalInterviews }) {
  const [intView, setIntView] = useState("log");
  const [sortConfig, setSortConfig] = useState({ key: "timeMins", direction: 'asc' });

  const setPreset = (key) => {
    const today = new Date();
    const start = new Date(today);
    if (key === "today") { setIntDateFrom(fmt(today)); setIntDateTo(fmt(today)); }
    else if (key === "week") { start.setDate(today.getDate()-7); setIntDateFrom(fmt(start)); setIntDateTo(fmt(today)); }
    else if (key === "month") { start.setMonth(today.getMonth()-1); setIntDateFrom(fmt(start)); setIntDateTo(fmt(today)); }
    else if (key === "clear") { setIntDateFrom(""); setIntDateTo(""); }
  };

  const parseTime = (tStr) => {
    if (!tStr) return null;
    let s = String(tStr).trim();
    // Handle 1899-12-30T22:00:00.0 (Google Sheets time-only artifact)
    // Extract just the time portion after the T
    if (s.includes("1899") || (s.includes("T") && s.includes("-"))) {
      const tIdx = s.indexOf("T");
      if (tIdx >= 0) s = s.substring(tIdx + 1);
    }
    s = s.toUpperCase();
    const match = s.match(/(\d+):(\d+)(?::\d+)?\s*(AM|PM)?/);
    if (!match) return null;
    let h = parseInt(match[1]);
    let m = parseInt(match[2]);
    const ampm = match[3];
    if (ampm === "PM" && h < 12) h += 12;
    if (ampm === "AM" && h === 12) h = 0;
    return h * 60 + m;
  };

  const processedInterviews = useMemo(() => {
    let processed = interviews.map((i, idx) => {
      let stdDate = standardizeDate(i.date);
      let dateOnly = i.date ? (String(i.date).includes("T") ? String(i.date).split("T")[0] : i.date) : "";
      let timeMins = parseTime(i.time);
      let durationMins = parseInt(i.duration) || 30; 
      const c = candidates.find(x => x.id === i.candidateId) || {};
      const candidateNameFull = i.candidateName || c.name || i.candidateId;
      return { ...i, _tempIdx: idx, stdDate, dateOnly, timeMins, endMins: timeMins !== null ? timeMins + durationMins : null, candidateNameFull };
    });

    const overlaps = new Set();
    for (let a = 0; a < processed.length; a++) {
      for (let b = a + 1; b < processed.length; b++) {
        const intA = processed[a];
        const intB = processed[b];
        if (intA.stdDate && intB.stdDate && intA.stdDate === intB.stdDate) {
          if (intA.timeMins !== null && intB.timeMins !== null) {
            if (intA.timeMins < intB.endMins && intB.timeMins < intA.endMins) {
              overlaps.add(intA._tempIdx);
              overlaps.add(intB._tempIdx);
            }
          }
        }
      }
    }
    
    processed = processed.map(i => ({ ...i, isOverlap: overlaps.has(i._tempIdx) }));

    if (sortConfig.key) {
      processed.sort((a, b) => {
        let valA = a[sortConfig.key] ?? "";
        let valB = b[sortConfig.key] ?? "";
        if (typeof valA === "string") valA = valA.toLowerCase();
        if (typeof valB === "string") valB = valB.toLowerCase();
        if (sortConfig.key === "timeMins") { valA = typeof a.timeMins === "number" ? a.timeMins : 9999; valB = typeof b.timeMins === "number" ? b.timeMins : 9999; }
        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    } else {
      processed.reverse();
    }
    return processed;
  }, [interviews, sortConfig, candidates]);

  const toggleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') direction = 'desc';
    setSortConfig({ key, direction });
  };

  const COLUMNS = [
    { label: "Candidate", key: "candidateNameFull" },
    { label: "Round", key: "round" },
    { label: "Date", key: "dateOnly" },
    { label: "Time", key: "timeMins" },
    { label: "Company", key: "company" },
    { label: "HR Name", key: "hrName" },
    { label: "HR Number", key: "hrNumber" },
    { label: "Panel", key: "panel" },
    { label: "Interview", key: "Interview" },
    { label: "Support", key: "Support" },
    { label: "Status", key: "status" }
  ];

  const roundStats = useMemo(() => {
    const rs = {};
    interviews.forEach(i => {
      if (!rs[i.round]) rs[i.round] = { total:0, passed:0, failed:0, scores:[], techScores:[], commScores:[] };
      rs[i.round].total++;
      if (i.status === "Cleared") rs[i.round].passed++;
      if (i.status === "Failed") rs[i.round].failed++;
      if (i.score) rs[i.round].scores.push(Number(i.score));
      if (i.techScore) rs[i.round].techScores.push(Number(i.techScore));
      if (i.commScore) rs[i.round].commScores.push(Number(i.commScore));
    });
    return rs;
  }, [interviews]);

  const companyStats = useMemo(() => {
    const cs = {};
    interviews.forEach(i => {
      const co = i.company || "Unknown";
      if (!cs[co]) cs[co] = { total:0, passed:0, failed:0 };
      cs[co].total++;
      if (i.status === "Cleared") cs[co].passed++;
      if (i.status === "Failed") cs[co].failed++;
    });
    return Object.entries(cs).sort((a, b) => b[1].total - a[1].total);
  }, [interviews]);

  const avg = arr => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : "-";
  const totalPassed = interviews.filter(i => i.status === "Cleared").length;
  const totalFailed = interviews.filter(i => i.status === "Failed").length;
  const avgScore = avg(interviews.filter(i => i.score).map(i => Number(i.score)));

  return (
    <div style={{ animation: "fadeInUp 0.4s ease" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: 3 }}>
          {[{ k: "log", l: "Interview Log" }, { k: "analysis", l: "Analysis" }].map(t => (
            <button key={t.k} onClick={() => setIntView(t.k)} style={{
              padding: "8px 18px", borderRadius: 8, border: "none", fontSize: 12, fontWeight: 600, cursor: "pointer",
              background: intView === t.k ? "rgba(99,102,241,0.15)" : "transparent",
              color: intView === t.k ? "#818cf8" : "#64748b", transition: "all 0.2s"
            }}>{t.l}</button>
          ))}
        </div>
        <BtnPrimary onClick={() => setShowIntForm(true)} style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {Icons.plus} Log Interview
        </BtnPrimary>
      </div>

      {intView === "analysis" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 16 }}>
            <StatCard label="Total" value={interviews.length} icon="📋" color="#818cf8" />
            <StatCard label="Cleared" value={totalPassed} sub={`${interviews.length ? (totalPassed/interviews.length*100).toFixed(0) : 0}%`} icon="✅" color="#22c55e" />
            <StatCard label="Failed" value={totalFailed} icon="❌" color="#ef4444" />
            <StatCard label="Avg Score" value={avgScore} sub="/10" icon="⭐" color="#f59e0b" />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <GlassCard style={{ padding: 24 }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Pass Rate by Round</div>
              {Object.entries(roundStats).map(([round, s]) => {
                const passedW = s.total ? Math.round((s.passed/s.total)*100) : 0;
                const failedW = s.total ? Math.round((s.failed/s.total)*100) : 0;
                return (
                  <div key={round} style={{ marginBottom: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 5 }}>
                      <span style={{ color: "#94a3b8" }}>{round}</span>
                      <span style={{ fontWeight: 700, color: s.total > 0 && s.passed/s.total >= 0.5 ? "#22c55e" : "#ef4444" }}>{s.passed}/{s.total} ({passedW}%)</span>
                    </div>
                    <div style={{ height: 8, background: "rgba(255,255,255,0.04)", borderRadius: 4, overflow: "hidden", display: "flex" }}>
                      <div style={{ width: passedW+"%", background: "#22c55e", borderRadius: 4, transition: "width 0.6s" }} />
                      <div style={{ width: failedW+"%", background: "#ef4444" }} />
                    </div>
                  </div>
                );
              })}
            </GlassCard>
            <GlassCard style={{ padding: 24 }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Avg Scores by Round</div>
              {Object.entries(roundStats).map(([round, s]) => (
                <div key={round} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                  <div style={{ width: 100, color: "#64748b", fontSize: 11 }}>{round.replace("Round ", "R")}</div>
                  <div style={{ display: "flex", gap: 16, flex: 1 }}>
                    <div style={{ textAlign: "center" }}><div style={{ fontSize: 18, fontWeight: 800, color: "#818cf8" }}>{avg(s.scores)}</div><div style={{ fontSize: 9, color: "#475569" }}>Overall</div></div>
                    <div style={{ textAlign: "center" }}><div style={{ fontSize: 18, fontWeight: 800, color: "#f59e0b" }}>{avg(s.techScores)}</div><div style={{ fontSize: 9, color: "#475569" }}>Tech</div></div>
                    <div style={{ textAlign: "center" }}><div style={{ fontSize: 18, fontWeight: 800, color: "#22c55e" }}>{avg(s.commScores)}</div><div style={{ fontSize: 9, color: "#475569" }}>Comm</div></div>
                  </div>
                </div>
              ))}
            </GlassCard>
          </div>
          <GlassCard style={{ padding: 24 }}>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>By Company / Client</div>
            {companyStats.map(([co, s]) => {
              const passedW = s.total ? Math.round((s.passed/s.total)*100) : 0;
              const failedW = s.total ? Math.round((s.failed/s.total)*100) : 0;
              return (
                <div key={co} style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 10 }}>
                  <div style={{ width: 150, fontSize: 12, fontWeight: 600 }}>{co}</div>
                  <div style={{ flex: 1, height: 12, background: "rgba(255,255,255,0.04)", borderRadius: 4, overflow: "hidden", display: "flex" }}>
                    {s.passed > 0 && <div style={{ width: passedW+"%", background: "#22c55e", minWidth: 8 }} />}
                    {s.failed > 0 && <div style={{ width: failedW+"%", background: "#ef4444", minWidth: 8 }} />}
                  </div>
                  <div style={{ width: 50, textAlign: "right", fontSize: 12, fontWeight: 600 }}>{s.total}</div>
                </div>
              );
            })}
          </GlassCard>
        </div>
      )}

      {intView === "log" && <>
        {/* Date / Month Filter */}
        <GlassCard style={{ padding: "14px 20px", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em" }}>Filter By</span>
            
            <input type="date" value={intDateFrom === intDateTo && intDateFrom ? intDateFrom : ""} 
               onChange={e => { setIntDateFrom(e.target.value); setIntDateTo(e.target.value); }} 
               style={{ width: 140, padding: "6px 10px", fontSize: 12, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#e2e8f0", borderRadius: 6, colorScheme: "dark" }} 
               title="Exact Date" />

             <span style={{ color: "#475569", fontSize: 11, fontWeight: 600 }}>OR</span>

             <input type="month" value={intDateFrom && intDateTo !== intDateFrom && intDateFrom.substring(8,10) === "01" ? intDateFrom.substring(0, 7) : ""} 
               onChange={e => { 
                 if (!e.target.value) { setIntDateFrom(""); setIntDateTo(""); return; }
                 const [y, m] = e.target.value.split("-");
                 const start = `${y}-${m}-01`;
                 const lastDay = new Date(y, m, 0).getDate();
                 const end = `${y}-${m}-${lastDay}`;
                 setIntDateFrom(start); setIntDateTo(end); 
               }} 
               style={{ width: 140, padding: "6px 10px", fontSize: 12, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#e2e8f0", borderRadius: 6, colorScheme: "dark" }} 
               title="Entire Month" />

            <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.06)", margin: "0 6px" }} />
            
            <button onClick={() => setPreset("clear")} style={{
              padding: "5px 12px", borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: "pointer", transition: "all 0.15s",
              border: "1px solid rgba(239,68,68,0.2)", background: "transparent", color: "#ef4444"
            }}>Clear Filters</button>

            {(intDateFrom || intDateTo) && <span style={{ fontSize: 11, color: "#818cf8", fontWeight: 600, marginLeft: 8 }}>{interviews.length} of {totalInterviews} logs shown</span>}
          </div>
        </GlassCard>

        <GlassCard style={{ overflow: "hidden" }}>
          {processedInterviews.length === 0 ? (
            <div style={{ padding: 60, textAlign: "center", color: "#475569" }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>💬</div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>No interviews logged yet</div>
              <div style={{ fontSize: 11, marginTop: 4 }}>Click "Log Interview" to add one</div>
            </div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead><tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                {COLUMNS.map(col => (
                  <th key={col.key} onClick={() => toggleSort(col.key)} style={{ 
                    padding: "14px 14px", textAlign: "left", fontSize: 10, fontWeight: 700, 
                    color: sortConfig.key === col.key ? "#818cf8" : "#475569", 
                    textTransform: "uppercase", letterSpacing: "0.1em", cursor: "pointer" 
                  }}>
                    {col.label} {sortConfig.key === col.key ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                  </th>
                ))}
              </tr></thead>
              <tbody>
                {processedInterviews.map(i => {
                  const overlapStyle = i.isOverlap ? { background: "rgba(239, 68, 68, 0.08)", borderBottom: "1px solid rgba(239, 68, 68, 0.2)" } : { borderBottom: "1px solid rgba(255,255,255,0.03)" };
                  return (
                    <tr key={i.id} style={overlapStyle}>
                      <td style={{ padding: "10px 14px", fontWeight: 600, color: i.isOverlap ? "#ef4444" : undefined }}>
                        {i.isOverlap && <span title="Time overlap with another interview!" style={{ marginRight: 4 }}>⚠️</span>}
                        {i.candidateNameFull}
                      </td>
                      <td style={{ padding: "10px 14px", color: i.isOverlap ? "#fca5a5" : "#94a3b8" }}>{i.round}</td>
                      <td style={{ padding: "10px 14px", color: i.isOverlap ? "#ef4444" : "#64748b", fontFamily: "monospace", fontSize: 11 }}>{i.dateOnly}</td>
                      <td style={{ padding: "10px 14px", color: i.isOverlap ? "#ef4444" : "#94a3b8", fontFamily: "monospace", fontSize: 11, fontWeight: i.isOverlap ? 700 : 400 }}>{formatDisplayTime(i.time)}</td>
                      <td style={{ padding: "10px 14px", color: i.isOverlap ? "#fca5a5" : undefined }}>{i.company}</td>
                      <td style={{ padding: "10px 14px", color: i.isOverlap ? "#fca5a5" : "#94a3b8" }}>{i.hrName}</td>
                      <td style={{ padding: "10px 14px", color: i.isOverlap ? "#fca5a5" : "#94a3b8" }}>{i.hrNumber || "—"}</td>
                      <td style={{ padding: "10px 14px", color: i.isOverlap ? "#fca5a5" : "#e2e8f0", fontWeight: 600, maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{i.panel || "—"}</td>
                      <td style={{ padding: "10px 14px", color: i.isOverlap ? "#818cf8" : "#818cf8" }}>{i.Interview}</td>
                      <td style={{ padding: "10px 14px", color: i.isOverlap ? "#fca5a5" : "#94a3b8", maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{i.Support}</td>
                      <td style={{ padding: "10px 14px" }}>
                        <Badge color={i.status === "Cleared" ? "#22c55e" : i.status === "Failed" ? "#ef4444" : "#f59e0b"}>{i.status}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </GlassCard>
      </>}
    </div>
  );
}

// ============================================================
// PRIORITY VIEW
// ============================================================
function PriorityView({ sorted, setSelectedCandidate }) {
  return (
    <div style={{ animation: "fadeInUp 0.4s ease" }}>
      <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Priority Ranking</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 20 }}>Active candidates ranked by priority score. Higher = closes sooner.</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {sorted.map((c, i) => {
          const score = calcPriority(c);
          const pred = calcPredDays(c);
          return (
            <GlassCard key={c.id} onClick={() => setSelectedCandidate(c)} style={{
              display: "flex", alignItems: "center", gap: 18, padding: "18px 24px", cursor: "pointer",
              borderColor: i === 0 ? "rgba(99,102,241,0.25)" : undefined,
              animation: `fadeInUp 0.4s ease ${i * 0.04}s both`
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor = "rgba(99,102,241,0.25)"}
            onMouseLeave={e => { if (i !== 0) e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)"; }}>
              <div style={{
                width: 40, height: 40, borderRadius: 12, flexShrink: 0,
                background: i === 0 ? "linear-gradient(135deg, #6366f1, #8b5cf6)" : i < 3 ? "#1e1b4b" : "rgba(255,255,255,0.04)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 14, fontWeight: 800, color: i < 3 ? "#fff" : "#64748b",
                boxShadow: i === 0 ? "0 4px 16px rgba(99,102,241,0.3)" : "none"
              }}>#{i + 1}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{c.name}</div>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 2, display: "flex", gap: 8 }}>
                  <Badge color={EXP_COLORS[c.expType]}>{c.expType}</Badge>
                  <span style={{ color: "#475569" }}>{c.yearsExp}yr · {c.referredBy || "N/A"} · {c.stage}</span>
                </div>
              </div>
              <div style={{ width: 200, height: 6, background: "rgba(255,255,255,0.04)", borderRadius: 3, overflow: "hidden", flexShrink: 0 }}>
                <div style={{
                  height: "100%", borderRadius: 3, transition: "width 0.8s ease",
                  width: `${Math.round((score / 95) * 100)}%`,
                  background: `linear-gradient(90deg, #6366f1, ${score > 60 ? "#22c55e" : score > 40 ? "#f59e0b" : "#ef4444"})`,
                  boxShadow: `0 0 8px ${score > 60 ? "rgba(34,197,94,0.3)" : score > 40 ? "rgba(245,158,11,0.3)" : "rgba(239,68,68,0.3)"}`
                }} />
              </div>
              <div style={{ textAlign: "right", flexShrink: 0, minWidth: 80 }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: "#818cf8", letterSpacing: "-0.03em" }}>{score}</div>
                <div style={{ fontSize: 10, color: "#64748b" }}>~{pred}d to close</div>
              </div>
            </GlassCard>
          );
        })}
        {sorted.length === 0 && <div style={{ textAlign: "center", padding: 60, color: "#475569" }}>No active candidates in pipeline</div>}
      </div>
    </div>
  );
}

// ============================================================
// ANALYTICS VIEW
// ============================================================
function AnalyticsView({ stats, candidates }) {
  const batchData = {};
  candidates.forEach(c => {
    if (!batchData[c.batch]) batchData[c.batch] = { total:0, placed:0, dropped:0, active:0 };
    batchData[c.batch].total++;
    if (c.stage === "Placed") batchData[c.batch].placed++;
    else if (c.stage === "Dropped") batchData[c.batch].dropped++;
    else batchData[c.batch].active++;
  });

  return (
    <div style={{ animation: "fadeInUp 0.4s ease" }}>
      <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Analytics</div>

      {/* Donut Overview */}
      <GlassCard style={{ padding: 28, marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-around", flexWrap: "wrap", gap: 20 }}>
        <DonutChart value={stats.genuine} max={stats.total} color="#22c55e" size={100} strokeWidth={10} label="Genuine" />
        <DonutChart value={stats.semi} max={stats.total} color="#f59e0b" size={100} strokeWidth={10} label="Semi" />
        <DonutChart value={stats.fake} max={stats.total} color="#ef4444" size={100} strokeWidth={10} label="Fake" />
        <DonutChart value={stats.placed} max={stats.total} color="#6366f1" size={100} strokeWidth={10} label="Placed" />
        <DonutChart value={stats.dropped} max={stats.total} color="#94a3b8" size={100} strokeWidth={10} label="Dropped" />
      </GlassCard>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <GlassCard style={{ padding: 24 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 18 }}>By Experience Type</div>
          <BarRow label="Genuine" value={stats.genuine} max={stats.total} color="#22c55e" />
          <BarRow label="Semi Genuine" value={stats.semi} max={stats.total} color="#f59e0b" />
          <BarRow label="Fake" value={stats.fake} max={stats.total} color="#ef4444" />
        </GlassCard>
        <GlassCard style={{ padding: 24 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 18 }}>By Referral</div>
          {(() => {
            const referrals = {};
            candidates.forEach(c => { const r = c.referredBy || "Not Referred"; referrals[r] = (referrals[r] || 0) + 1; });
            const colors = ["#6366f1", "#8b5cf6", "#a78bfa", "#818cf8", "#c084fc", "#7c3aed"];
            return Object.entries(referrals).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, count], i) => (
              <BarRow key={name} label={name} value={count} max={stats.total} color={colors[i % colors.length]} />
            ));
          })()}
        </GlassCard>

        <GlassCard style={{ padding: 24 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 18 }}>By Batch</div>
          {Object.entries(batchData).sort((a, b) => a[0].localeCompare(b[0])).map(([b, d]) => {
            const placedW = d.total ? Math.round((d.placed/d.total)*100) : 0;
            const activeW = d.total ? Math.round((d.active/d.total)*100) : 0;
            const droppedW = d.total ? Math.round((d.dropped/d.total)*100) : 0;
            return (
              <div key={b} style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 10 }}>
                <div style={{ width: 60, fontSize: 12, color: "#94a3b8" }}>Batch {b}</div>
                <div style={{ flex: 1, display: "flex", height: 10, borderRadius: 5, overflow: "hidden", background: "rgba(255,255,255,0.04)" }}>
                  {d.placed > 0 && <div style={{ width: placedW+"%", background: "#22c55e", minWidth: 8 }} />}
                  {d.active > 0 && <div style={{ width: activeW+"%", background: "#6366f1", minWidth: 8 }} />}
                  {d.dropped > 0 && <div style={{ width: droppedW+"%", background: "#ef4444", minWidth: 8 }} />}
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, width: 24, textAlign: "right" }}>{d.total}</div>
              </div>
            );
          })}
          <div style={{ display: "flex", gap: 16, marginTop: 14, fontSize: 11, color: "#64748b" }}>
            <span><span style={{ display: "inline-block", width: 8, height: 8, borderRadius: 2, background: "#22c55e", marginRight: 5 }} />Placed</span>
            <span><span style={{ display: "inline-block", width: 8, height: 8, borderRadius: 2, background: "#6366f1", marginRight: 5 }} />Active</span>
            <span><span style={{ display: "inline-block", width: 8, height: 8, borderRadius: 2, background: "#ef4444", marginRight: 5 }} />Dropped</span>
          </div>
        </GlassCard>

        <GlassCard style={{ padding: 24 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 18 }}>Conversion Funnel</div>
          {STAGES.filter(s => s !== "Dropped").map(s => {
            const c = candidates.filter(x => STAGES.indexOf(x.stage) >= STAGES.indexOf(s) && x.stage !== "Dropped").length;
            const pct = stats.total ? Math.round((c / stats.total) * 100) : 0;
            return (
              <div key={s} style={{ marginBottom: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 4 }}>
                  <span style={{ color: "#94a3b8" }}>{s}</span>
                  <span style={{ color: STAGE_COLORS[s], fontWeight: 700 }}>{c} ({pct}%)</span>
                </div>
                <div style={{ height: 8, background: "rgba(255,255,255,0.04)", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${pct}%`, background: `linear-gradient(90deg, ${STAGE_COLORS[s]}, ${STAGE_COLORS[s]}88)`, borderRadius: 4, transition: "width 0.8s ease" }} />
                </div>
              </div>
            );
          })}
        </GlassCard>
      </div>
    </div>
  );
}

// ============================================================
// DELETED VIEW
// ============================================================
function DeletedView({ deletedCandidates, restoreCandidate, permanentDeleteCandidate }) {
  const [confirmPermanent, setConfirmPermanent] = useState(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  return (
    <div style={{ animation: "fadeInUp 0.4s ease" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>Deleted Candidates</div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
            {deletedCandidates.length} candidate{deletedCandidates.length !== 1 ? "s" : ""} in trash · Restore or permanently remove
          </div>
        </div>
        {deletedCandidates.length > 0 && (
          !confirmDeleteAll ? (
            <button onClick={() => setConfirmDeleteAll(true)} style={{
              padding: "8px 16px", borderRadius: 10, border: "1px solid rgba(239,68,68,0.2)",
              background: "transparent", color: "#ef4444", fontSize: 12, fontWeight: 600,
              cursor: "pointer", transition: "all 0.2s", display: "flex", alignItems: "center", gap: 6
            }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(239,68,68,0.08)"}
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
              {Icons.trash} Empty Trash
            </button>
          ) : (
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span style={{ fontSize: 11, color: "#ef4444", fontWeight: 600 }}>Delete all permanently?</span>
              <button onClick={() => { deletedCandidates.forEach(c => permanentDeleteCandidate(c.id)); setConfirmDeleteAll(false); }} style={{
                padding: "6px 14px", borderRadius: 8, border: "none", background: "#ef4444",
                color: "#fff", fontSize: 11, fontWeight: 700, cursor: "pointer"
              }}>Yes, delete all</button>
              <BtnGhost onClick={() => setConfirmDeleteAll(false)} style={{ padding: "6px 14px", fontSize: 11 }}>Cancel</BtnGhost>
            </div>
          )
        )}
      </div>

      {deletedCandidates.length === 0 ? (
        <GlassCard style={{ padding: "60px 40px", textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 12, opacity: 0.3 }}>🗑️</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: "#94a3b8", marginBottom: 4 }}>Trash is empty</div>
          <div style={{ fontSize: 12, color: "#475569" }}>Deleted candidates will appear here</div>
        </GlassCard>
      ) : (
        <GlassCard style={{ overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                {["Phone", "Name", "Exp Type", "Years", "Referred By", "Batch", "Last Stage", "Actions"].map(h => (
                  <th key={h} style={{
                    padding: "14px 16px", textAlign: "left", fontSize: 11, fontWeight: 700,
                    color: "#64748b", textTransform: "uppercase", letterSpacing: "0.08em"
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {deletedCandidates.map(c => (
                <tr key={c.id} style={{
                  borderBottom: "1px solid rgba(255,255,255,0.03)", transition: "background 0.2s"
                }}
                onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.02)"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                  <td style={{ padding: "12px 16px", color: "#64748b", fontFamily: "monospace" }}>{c.phone || c.id}</td>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <CandidateAvatar candidate={c} size={30} />
                      <span style={{ fontWeight: 600 }}>{c.name}</span>
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <Badge color={EXP_COLORS[c.expType]}>{c.expType}</Badge>
                  </td>
                  <td style={{ padding: "12px 16px", color: "#94a3b8" }}>{c.yearsExp}</td>
                  <td style={{ padding: "12px 16px", color: "#94a3b8" }}>{c.referredBy || "—"}</td>
                  <td style={{ padding: "12px 16px", color: "#94a3b8" }}>{c.batch}</td>
                  <td style={{ padding: "12px 16px" }}>
                    <Badge color={STAGE_COLORS[c.stage] || "#64748b"}>{c.stage || "Unknown"}</Badge>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button onClick={() => restoreCandidate(c.id)} title="Restore candidate" style={{
                        padding: "6px 12px", borderRadius: 8, border: "1px solid rgba(34,197,94,0.2)",
                        background: "transparent", color: "#22c55e", fontSize: 11, fontWeight: 600,
                        cursor: "pointer", transition: "all 0.2s", display: "flex", alignItems: "center", gap: 4
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = "rgba(34,197,94,0.1)"}
                      onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                        {Icons.restore} Restore
                      </button>
                      {confirmPermanent !== c.id ? (
                        <button onClick={() => setConfirmPermanent(c.id)} title="Permanently delete" style={{
                          padding: "6px 12px", borderRadius: 8, border: "1px solid rgba(239,68,68,0.15)",
                          background: "transparent", color: "#ef4444", fontSize: 11, fontWeight: 600,
                          cursor: "pointer", transition: "all 0.2s", display: "flex", alignItems: "center", gap: 4
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = "rgba(239,68,68,0.08)"}
                        onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                          {Icons.trash} Delete
                        </button>
                      ) : (
                        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                          <button onClick={() => { permanentDeleteCandidate(c.id); setConfirmPermanent(null); }} style={{
                            padding: "5px 10px", borderRadius: 6, border: "none", background: "#ef4444",
                            color: "#fff", fontSize: 10, fontWeight: 700, cursor: "pointer"
                          }}>Confirm</button>
                          <button onClick={() => setConfirmPermanent(null)} style={{
                            padding: "5px 10px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.08)",
                            background: "transparent", color: "#94a3b8", fontSize: 10, fontWeight: 600, cursor: "pointer"
                          }}>No</button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </GlassCard>
      )}
    </div>
  );
}

// ============================================================
// SETTINGS VIEW
// ============================================================
function SettingsView({ apiUrl, saveApiUrl, syncFromSheets, syncing, lastSync, connectionStatus, onLogout }) {
  const [urlInput, setUrlInput] = useState(apiUrl);
  const [showGuide, setShowGuide] = useState(false);

  return (
    <div style={{ animation: "fadeInUp 0.4s ease", maxWidth: 720 }}>
      <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Settings</div>

      <GlassCard style={{ padding: 28, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
          <div style={{ width: 12, height: 12, borderRadius: 6, background: connectionStatus === "connected" ? "#22c55e" : connectionStatus === "error" ? "#ef4444" : "#475569", boxShadow: connectionStatus === "connected" ? "0 0 8px rgba(34,197,94,0.4)" : "none" }} />
          <span style={{ fontSize: 14, fontWeight: 600, color: connectionStatus === "connected" ? "#22c55e" : connectionStatus === "error" ? "#ef4444" : "#94a3b8" }}>
            {connectionStatus === "connected" ? "Connected to Google Sheets" : connectionStatus === "error" ? "Connection Error" : "Not Connected"}
          </span>
          {lastSync && <span style={{ fontSize: 11, color: "#475569" }}>Last sync: {lastSync}</span>}
        </div>

        <FormField label="Google Apps Script Web App URL">
          <input value={urlInput} onChange={e => setUrlInput(e.target.value)} placeholder="https://script.google.com/macros/s/AKfyc.../exec" />
        </FormField>
        <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
          <BtnPrimary onClick={() => saveApiUrl(urlInput)}>Save & Connect</BtnPrimary>
          {apiUrl && <>
            <BtnGhost onClick={() => syncFromSheets()} color="#818cf8">{syncing ? "Syncing..." : "Sync Now"}</BtnGhost>
            <BtnGhost onClick={() => { saveApiUrl(""); setUrlInput(""); }} color="#ef4444">Disconnect</BtnGhost>
          </>}
        </div>
      </GlassCard>

      <GlassCard style={{ padding: 28, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: showGuide ? 20 : 0 }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>Setup Guide</div>
          <button onClick={() => setShowGuide(!showGuide)} style={{ fontSize: 12, color: "#818cf8", background: "none", border: "none", cursor: "pointer", fontWeight: 600 }}>
            {showGuide ? "Hide" : "Show"} guide
          </button>
        </div>
        {showGuide && (
          <div style={{ animation: "fadeInUp 0.3s ease" }}>
            <Step n="1" title="Upload Sheet 1 — Candidate Registration" desc="Upload 1_Candidate_Registration.xlsx to Google Drive → Open with Google Sheets. Note the Sheet ID from the URL." />
            <Step n="2" title="Upload Sheet 2 — Interview Tracker" desc="Upload 2_Interview_Tracker.xlsx to Google Drive → Open with Google Sheets. Copy the Sheet ID." />
            <Step n="3" title="Link the two sheets" desc="In Sheet 1 → Config tab → Paste Interview Sheet ID in B1, your email in B2." />
            <Step n="4" title="Create Google Form for registration" desc="Create form with: Name, Email, Phone, Source, Experience Type, Years of Experience, Batch, Referred By, Notice Period (Days), Last Working Day, Candidate Photo (HD Image). Link to Sheet 1." />
            <Step n="5" title="(Optional) Interview form" desc="Create interview form and link to Sheet 2, or log from this dashboard." />
            <Step n="6" title="Add Apps Script" desc="In Sheet 1 → Extensions → Apps Script → Paste Unified_API.js → Save." />
            <Step n="7" title="Deploy as web app" desc="Deploy → New → Web app → Execute as: Me → Access: Anyone → Deploy → Copy URL." />
            <Step n="8" title="Connect dashboard" desc="Paste the deployed URL above → Click Save & Connect." />
            <Step n="9" title="Set up trigger" desc='In Apps Script → Select "setupTriggers" → Run → Authorize.' />
          </div>
        )}
      </GlassCard>

      <GlassCard style={{ padding: 28 }}>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Data Flow</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {[
            { label: "Google Form", color: "#8b5cf6" },
            { label: "→", isArrow: true },
            { label: "Sheet 1: Registration", color: "#6366f1" },
            { label: "→", isArrow: true },
            { label: "Apps Script API", color: "#f59e0b" },
            { label: "→", isArrow: true },
            { label: "This Dashboard", color: "#22c55e" },
          ].map((item, i) => item.isArrow ? (
            <span key={i} style={{ color: "#475569", fontSize: 16 }}>→</span>
          ) : (
            <div key={i} style={{ background: `${item.color}12`, border: `1px solid ${item.color}30`, borderRadius: 10, padding: "10px 16px", color: item.color, fontWeight: 600, fontSize: 12 }}>{item.label}</div>
          ))}
        </div>
      </GlassCard>

      {/* Credential Management */}
      <GlassCard style={{ padding: 28, marginBottom: 16 }}>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>🔐 Login Credentials</div>
        <CredentialManager />
      </GlassCard>

      {/* Logout */}
      <GlassCard style={{ padding: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700 }}>Session</div>
            <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>Sign out and return to the login screen</div>
          </div>
          <button onClick={onLogout} style={{
            padding: '10px 24px', borderRadius: 10, border: '1px solid rgba(239,68,68,0.2)',
            background: 'rgba(239,68,68,0.06)', color: '#ef4444', fontSize: 12, fontWeight: 700,
            cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: 8
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.12)'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.4)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.06)'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.2)'; }}>
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" /></svg>
            Sign Out
          </button>
        </div>
      </GlassCard>
    </div>
  );
}

// Credential Management sub-component
function CredentialManager() {
  const [currentPw, setCurrentPw] = useState('');
  const [newUser, setNewUser] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [msg, setMsg] = useState(null);

  const handleSave = async () => {
    if (!currentPw) { setMsg({ t: 'error', m: 'Enter current password' }); return; }
    if (!newPw || newPw.length < 4) { setMsg({ t: 'error', m: 'New password must be at least 4 characters' }); return; }
    if (newPw !== confirmPw) { setMsg({ t: 'error', m: 'Passwords do not match' }); return; }
    
    let storedCreds = null;
    try {
      const saved = await window.storage.get('tracker-credentials');
      if (saved && saved.value) storedCreds = JSON.parse(saved.value);
    } catch (e) { console.error("Error getting credentials", e); }
    const creds = storedCreds || DEFAULT_CREDENTIALS;
    
    if (simpleHash(currentPw) !== creds.passwordHash) {
      setMsg({ t: 'error', m: 'Current password is incorrect' }); return;
    }
    
    const updated = { username: newUser.trim() || creds.username, passwordHash: simpleHash(newPw) };
    try { await window.storage.set('tracker-credentials', JSON.stringify(updated)); } catch (e) { console.error("Error setting credentials", e); }
    setMsg({ t: 'success', m: `Credentials updated! Username: ${updated.username}` });
    setCurrentPw(''); setNewPw(''); setConfirmPw(''); setNewUser('');
    setTimeout(() => setMsg(null), 4000);
  };

  const inputStyle = { width: '100%', padding: '10px 14px', fontSize: 12, borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#e2e8f0', outline: 'none', boxSizing: 'border-box' };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 16px' }}>
        <FormField label="Current Password *">
          <input type="password" value={currentPw} onChange={e => setCurrentPw(e.target.value)} placeholder="Enter current password" style={inputStyle} />
        </FormField>
        <FormField label="New Username (optional)">
          <input value={newUser} onChange={e => setNewUser(e.target.value)} placeholder="Leave blank to keep current" style={inputStyle} />
        </FormField>
        <FormField label="New Password *">
          <input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="Min 4 characters" style={inputStyle} />
        </FormField>
        <FormField label="Confirm New Password *">
          <input type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} placeholder="Re-enter new password" style={inputStyle} />
        </FormField>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 14 }}>
        <BtnPrimary onClick={handleSave}>Update Credentials</BtnPrimary>
        {msg && <span style={{ fontSize: 12, fontWeight: 600, color: msg.t === 'success' ? '#22c55e' : '#ef4444' }}>{msg.m}</span>}
      </div>
    </div>
  );
}

// ============================================================
// ADD CANDIDATE MODAL
// ============================================================
function AddCandidateModal({ onClose, onAdd }) {
  const [form, setForm] = useState({ name:"", email:"", phone:"", referredBy:"", expType:"Genuine", yearsExp:"", batch:"NA", noticePeriod:"", noticeLWD:"", photo:"", remarks:"" });
  const update = (k, v) => setForm({ ...form, [k]: v });
  return (
    <Modal onClose={onClose} title="Add New Candidate">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
        <FormField label="Candidate Name *"><input value={form.name} onChange={e => update("name", e.target.value)} placeholder="Full name" /></FormField>
        <FormField label="Email Address"><input value={form.email} onChange={e => update("email", e.target.value)} placeholder="email@example.com" /></FormField>
        <FormField label="Phone"><input value={form.phone} onChange={e => update("phone", e.target.value)} placeholder="+91 ..." /></FormField>
        <FormField label="Referred By"><input value={form.referredBy} onChange={e => update("referredBy", e.target.value)} placeholder="Referrer name" /></FormField>
        <FormField label="Experience Type"><select value={form.expType} onChange={e => update("expType", e.target.value)}>{EXP_TYPES.map(e => <option key={e}>{e}</option>)}</select></FormField>
        <FormField label="Years of Experience"><input type="number" step="0.1" value={form.yearsExp} onChange={e => update("yearsExp", e.target.value)} placeholder="e.g. 5.5" /></FormField>
        <FormField label="Batch"><select value={form.batch} onChange={e => update("batch", e.target.value)}>{BATCHES.map(b => <option key={b}>{b}</option>)}</select></FormField>
        <FormField label="Notice Period (Days)"><input type="number" value={form.noticePeriod} onChange={e => update("noticePeriod", e.target.value)} placeholder="e.g. 30, 60, 90" /></FormField>
        <FormField label="Last Working Day (if serving)"><input type="date" value={form.noticeLWD} onChange={e => update("noticeLWD", e.target.value)} /></FormField>
      </div>
      <FormField label="Candidate Photo URL (HD Image)"><input value={form.photo} onChange={e => update("photo", e.target.value)} placeholder="https://drive.google.com/... or direct image URL" /></FormField>
      <FormField label="Remarks"><textarea value={form.remarks} onChange={e => update("remarks", e.target.value)} style={{ height: 60, resize: "vertical" }} placeholder="Any notes..." /></FormField>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <BtnGhost onClick={onClose}>Cancel</BtnGhost>
        <BtnPrimary onClick={() => { if (form.name.trim()) onAdd({ ...form, yearsExp: parseFloat(form.yearsExp) || 0 }); }} disabled={!form.name.trim()}>Add Candidate</BtnPrimary>
      </div>
    </Modal>
  );
}

// ============================================================
// ADD INTERVIEW MODAL
// ============================================================
function AddInterviewModal({ onClose, onAdd, candidates, interviews, intDateFrom, intDateTo }) {
  // Build list of individual Scheduled interview records (not deduplicated by name)
  // Each entry is a unique interview record with all its identifying fields
  const scheduledRecords = useMemo(() => {
    const records = interviews
      .filter(i => i.candidateName)
      .map((i, idx) => ({
        _idx: idx,
        candidateName: i.candidateName?.trim() || "",
        date: i.date || "",
        round: i.round || "",
        company: i.company || "",
        time: i.time || "",
        Interview: i.Interview || "",
        Support: i.Support || "",
        // Unique key to identify this exact record
        _key: `${(i.candidateName||"").trim()}||${i.date||""}||${i.round||""}||${(i.company||"").trim()}`,
      }));

    // If no scheduled records, fall back to all non-Placed/Dropped candidates
    if (records.length === 0) {
      return candidates
        .filter(c => c.stage !== "Placed" && c.stage !== "Dropped")
        .map(c => ({
          _idx: -1,
          candidateName: c.name,
          date: "",
          round: INTERVIEW_ROUNDS[0],
          company: "",
          time: "",
          Interview: "",
          Support: "",
          _key: c.id,
        }));
    }
    return records;
  }, [interviews, candidates]);

  const [selectedKey, setSelectedKey] = useState(scheduledRecords[0]?._key || "");
  const [status, setStatus] = useState("Scheduled");
  const [interviewVal, setInterviewVal] = useState("");
  const [supportVal, setSupportVal] = useState("");
  const [panelVal, setPanelVal] = useState("");

  const selectedRecord = scheduledRecords.find(r => r._key === selectedKey) || scheduledRecords[0];

  useEffect(() => {
    if (selectedRecord) {
      setInterviewVal(selectedRecord.Interview || "");
      setSupportVal(selectedRecord.Support || "");
      setPanelVal(selectedRecord.panel || "");
    }
  }, [selectedKey, scheduledRecords]);

  const handleSubmit = () => {
    if (!selectedRecord) return;
    onAdd({
      candidateName: selectedRecord.candidateName,
      candidateId: selectedRecord.candidateName, // fallback id
      date: selectedRecord.date,
      round: selectedRecord.round,
      company: selectedRecord.company,
      time: selectedRecord.time,
      status,
      Interview: interviewVal,
      Support: supportVal,
      panel: panelVal,
    });
  };

  const labelFor = (r) => {
    const parts = [r.candidateName];
    if (r.date) parts.push(r.date);
    if (r.round) parts.push(r.round.replace("Round ", "R"));
    if (r.company) parts.push(r.company);
    if (r.time) parts.push(r.time);
    return parts.join(" · ");
  };

  return (
    <Modal onClose={onClose} title="Log Interview Status" width={480}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

        {/* Single record picker */}
        <FormField label="Interview Record">
          <select value={selectedKey} onChange={e => setSelectedKey(e.target.value)}>
            {scheduledRecords.map(r => (
              <option key={r._key} value={r._key}>{labelFor(r)}</option>
            ))}
          </select>
        </FormField>

        {/* Show the selected record details as read-only confirmation */}
        {selectedRecord && (
          <div style={{
            background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.15)",
            borderRadius: 10, padding: "12px 16px", fontSize: 12, display: "grid",
            gridTemplateColumns: "1fr 1fr", gap: "6px 16px"
          }}>
            <div><span style={{ color: "#64748b" }}>Candidate: </span><span style={{ fontWeight: 600 }}>{selectedRecord.candidateName}</span></div>
            <div><span style={{ color: "#64748b" }}>Date: </span><span style={{ fontWeight: 600 }}>{selectedRecord.date || "—"}</span></div>
            <div><span style={{ color: "#64748b" }}>Round: </span><span style={{ fontWeight: 600 }}>{selectedRecord.round || "—"}</span></div>
            <div><span style={{ color: "#64748b" }}>Company: </span><span style={{ fontWeight: 600 }}>{selectedRecord.company || "—"}</span></div>
            <div><span style={{ color: "#64748b" }}>Time: </span><span style={{ fontWeight: 600 }}>{selectedRecord.time || "—"}</span></div>
          </div>
        )}

        <FormField label="Update Status To">
          <select value={status} onChange={e => setStatus(e.target.value)}>
            {["Scheduled", "Completed", "Cleared", "Failed", "Skipped", "Rescheduled", "Panel Not Joined"].map(s => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </FormField>

        <FormField label="Panel Name">
          <input type="text" value={panelVal} onChange={e => setPanelVal(e.target.value)} placeholder="Interviewer / Panel member name" />
        </FormField>

        <FormField label="Interview">
          <input type="text" value={interviewVal} onChange={e => setInterviewVal(e.target.value)} />
        </FormField>
        
        <FormField label="Support">
          <input type="text" value={supportVal} onChange={e => setSupportVal(e.target.value)} />
        </FormField>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 24 }}>
        <BtnGhost onClick={onClose}>Cancel</BtnGhost>
        <BtnPrimary onClick={handleSubmit}>Log Status</BtnPrimary>
      </div>
    </Modal>
  );
}

// ============================================================
// CANDIDATE DETAIL MODAL
// ============================================================
function CandidateDetailModal({ candidate: c, onClose, updateStage, updateCandidate, deleteCandidate, interviews, setShowIntForm }) {
  const score = calcPriority(c);
  const pred = calcPredDays(c);
  const days = daysSince(c.timestamp || c.submissionDate);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const startEdit = () => { setEditForm({ email: c.email, phone: c.phone, noticePeriod: c.noticePeriod || "", noticeLWD: c.noticeLWD || "", photo: c.photo || "", remarks: c.remarks, referredBy: c.referredBy }); setEditing(true); };

  return (
    <Modal onClose={onClose} title={c.name} width={640}>
      <div style={{ display: "flex", gap: 20, marginBottom: 24, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 240 }}>
          {/* Photo + Name Header */}
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
            <CandidateAvatar candidate={c} size={56} />
            <div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{c.name}</div>
              <div style={{ fontSize: 11, color: "#475569" }}>{c.id}{c.referredBy ? ` · Ref: ${c.referredBy}` : ""}</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
            <Badge color={STAGE_COLORS[c.stage]}>{c.stage}</Badge>
            <Badge color={EXP_COLORS[c.expType]}>{c.expType}</Badge>
            {c.batch !== "NA" && <Badge color="#818cf8">Batch {c.batch}</Badge>}
            {c.noticePeriod && <Badge color="#f97316">{c.noticePeriod}d notice</Badge>}
          </div>
          <div style={{ fontSize: 12, color: "#64748b", lineHeight: 2 }}>
            <div><span style={{ color: "#94a3b8", fontWeight: 600 }}>Experience:</span> {c.yearsExp} years</div>
            {c.email && <div><span style={{ color: "#94a3b8", fontWeight: 600 }}>Email:</span> {c.email}</div>}
            {c.phone && <div><span style={{ color: "#94a3b8", fontWeight: 600 }}>Phone:</span> {c.phone}</div>}
            {c.referredBy && <div><span style={{ color: "#94a3b8", fontWeight: 600 }}>Referred:</span> {c.referredBy}</div>}
            {c.noticePeriod && <div><span style={{ color: "#94a3b8", fontWeight: 600 }}>Notice Period:</span> {c.noticePeriod} days</div>}
            {c.noticeLWD && <div><span style={{ color: "#94a3b8", fontWeight: 600 }}>Last Working Day:</span> {c.noticeLWD}</div>}
            <div><span style={{ color: "#94a3b8", fontWeight: 600 }}>Registered:</span> {c.timestamp || c.submissionDate}</div>
            <div><span style={{ color: "#94a3b8", fontWeight: 600 }}>Updated:</span> {c.lastUpdated}</div>
            {c.remarks && <div><span style={{ color: "#94a3b8", fontWeight: 600 }}>Remarks:</span> {c.remarks}</div>}
          </div>
        </div>
        <div style={{ width: 150, display: "flex", flexDirection: "column", gap: 10 }}>
          <GlassCard style={{ padding: 18, textAlign: "center" }}>
            <div style={{ fontSize: 36, fontWeight: 800, color: "#818cf8", letterSpacing: "-0.04em" }}>{score}</div>
            <div style={{ fontSize: 10, color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em" }}>Priority</div>
          </GlassCard>
          <GlassCard style={{ padding: 14, textAlign: "center" }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: "#f59e0b" }}>~{pred}d</div>
            <div style={{ fontSize: 10, color: "#64748b" }}>pred. close</div>
          </GlassCard>
          <GlassCard style={{ padding: 14, textAlign: "center" }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: days > 30 ? "#ef4444" : "#22c55e" }}>{days}d</div>
            <div style={{ fontSize: 10, color: "#64748b" }}>in pipeline</div>
          </GlassCard>
        </div>
      </div>

      {/* Stage Buttons */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: "#64748b", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.08em" }}>Move to Stage</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {STAGES.map(s => (
            <button key={s} onClick={() => updateStage(c.id, s)} disabled={s === c.stage} style={{
              padding: "7px 14px", borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: s === c.stage ? "default" : "pointer",
              border: s === c.stage ? `1px solid ${STAGE_COLORS[s]}` : "1px solid rgba(255,255,255,0.06)",
              background: s === c.stage ? `${STAGE_COLORS[s]}15` : "transparent",
              color: s === c.stage ? STAGE_COLORS[s] : "#64748b", transition: "all 0.2s"
            }}>{s}</button>
          ))}
        </div>
      </div>

      {/* Edit Form */}
      {editing && (
        <GlassCard style={{ padding: 18, marginBottom: 16, borderColor: "rgba(99,102,241,0.15)" }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>Edit Details</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
            <FormField label="Email"><input value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></FormField>
            <FormField label="Phone"><input value={editForm.phone} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} /></FormField>
            <FormField label="Notice Period (Days)"><input type="number" value={editForm.noticePeriod} onChange={e => setEditForm({ ...editForm, noticePeriod: e.target.value })} /></FormField>
            <FormField label="Last Working Day"><input type="date" value={editForm.noticeLWD} onChange={e => setEditForm({ ...editForm, noticeLWD: e.target.value })} /></FormField>
          </div>
          <FormField label="Photo URL"><input value={editForm.photo} onChange={e => setEditForm({ ...editForm, photo: e.target.value })} placeholder="https://..." /></FormField>
          <FormField label="Remarks"><textarea value={editForm.remarks} onChange={e => setEditForm({ ...editForm, remarks: e.target.value })} style={{ height: 50, resize: "vertical" }} /></FormField>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <BtnGhost onClick={() => setEditing(false)}>Cancel</BtnGhost>
            <BtnPrimary onClick={() => { updateCandidate(c.id, editForm); setEditing(false); }}>Save</BtnPrimary>
          </div>
        </GlassCard>
      )}

      {/* Interview History */}
      {interviews.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "#64748b", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.08em" }}>Interview History ({interviews.length})</div>
          {interviews.map(i => (
            <GlassCard key={i.id} style={{ padding: "12px 16px", marginBottom: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                <span style={{ fontWeight: 600 }}>{i.round}</span>
                <Badge color={i.status === "Passed" ? "#22c55e" : i.status === "Failed" ? "#ef4444" : "#f59e0b"}>{i.status}</Badge>
              </div>
              <div style={{ color: "#64748b", marginTop: 4, fontSize: 12 }}>{i.date} · {i.company} · Score: {i.score}/10</div>
              {i.feedback && <div style={{ color: "#94a3b8", marginTop: 4, fontSize: 12 }}>{i.feedback}</div>}
            </GlassCard>
          ))}
        </div>
      )}

      {/* Actions */}
      <div style={{ display: "flex", gap: 8, justifyContent: "space-between", borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 18 }}>
        <div style={{ display: "flex", gap: 8 }}>
          {!editing && <BtnGhost onClick={startEdit} style={{ display: "flex", alignItems: "center", gap: 6 }}>{Icons.edit} Edit</BtnGhost>}
          <BtnGhost onClick={() => setShowIntForm(true)} color="#818cf8" style={{ display: "flex", alignItems: "center", gap: 6 }}>{Icons.interviews} Log Interview</BtnGhost>
        </div>
        {!confirmDelete ? (
          <BtnGhost onClick={() => setConfirmDelete(true)} color="#ef4444" style={{ display: "flex", alignItems: "center", gap: 6 }}>{Icons.trash} Delete</BtnGhost>
        ) : (
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <span style={{ fontSize: 11, color: "#ef4444" }}>Confirm?</span>
            <button onClick={() => deleteCandidate(c.id)} style={{ padding: "6px 14px", borderRadius: 6, border: "none", background: "#ef4444", color: "#fff", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>Yes, delete</button>
            <BtnGhost onClick={() => setConfirmDelete(false)} style={{ padding: "6px 14px", fontSize: 11 }}>No</BtnGhost>
          </div>
        )}
      </div>
    </Modal>
  );
}

// ============================================================
// MAIN APP COMPONENT
// ============================================================
export default function CandidateTracker() {
  const [authSession, setAuthSession] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [candidates, setCandidates] = useState(defaultCandidates);
  const [interviews, setInterviews] = useState([]);
  const [loaded, setLoaded] = useState(true);
  const [view, setView] = useState("dashboard");
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showIntForm, setShowIntForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStage, setFilterStage] = useState("All");
  const [filterExp, setFilterExp] = useState("All");
  const [filterReferredBy, setFilterReferredBy] = useState("All");

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [dateField, setDateField] = useState("timestamp");
  const [intDateFrom, setIntDateFrom] = useState(fmt(new Date()));
  const [intDateTo, setIntDateTo] = useState(fmt(new Date()));
  const [toast, setToast] = useState(null);
  const [apiUrl, setApiUrl] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState("disconnected");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [deletedCandidates, setDeletedCandidates] = useState([]);

  // Check for existing session on mount
  useEffect(() => {
    (async () => {
      try {
        const saved = await window.storage.get('tracker-session');
        if (saved && saved.value) setAuthSession(JSON.parse(saved.value));
      } catch (e) { console.error("Auth check failed", e); }
      setAuthChecked(true);
    })();
  }, []);

  const handleLogout = async () => {
    try { await window.storage.set('tracker-session', ''); } catch (e) { console.error("Session clear failed", e); }
    setAuthSession(null);
  };

  const showToast = (msg, type = "success") => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };

  const apiCall = useCallback(async (method, body = null) => {
    if (!apiUrl) return null;
    try {
      const opts = method === "GET" ? { method: "GET" } : { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body) };
      const url = method === "GET" ? `${apiUrl}?action=all` : apiUrl;
      const res = await fetch(url, opts);
      return await res.json();
    } catch (e) { console.error("API error:", e); return null; }
  }, [apiUrl]);

  // Normalize candidate data from Google Sheets to match frontend fields
  const normalizeCandidate = (c, idx) => {
    const norm = { ...c };
    if (!norm.timestamp && norm.regDate) norm.timestamp = norm.regDate;
    if (!norm.timestamp && norm.submissionDate) norm.timestamp = norm.submissionDate;
    const toDateOnly = (val) => {
      if (!val) return "";
      const s = String(val);
      if (s.includes("T")) return s.split("T")[0];
      try { const d = new Date(s); if (!isNaN(d)) return d.toISOString().split("T")[0]; } catch {}
      return s;
    };
    norm.timestamp = toDateOnly(norm.timestamp);
    if (!norm.noticeLWD && norm.lastWorkingDay) norm.noticeLWD = norm.lastWorkingDay;
    norm.noticeLWD = toDateOnly(norm.noticeLWD);
    if (!norm.stage) norm.stage = "New";
    norm.phone = String(norm.phone || "").trim();
    norm.id = norm.phone || `NO-PHONE-${idx}`;
    if (!norm.batch) norm.batch = "NA";
    if (!norm.photo) norm.photo = "";
    if (!norm.email) norm.email = "";
    if (!norm.noticePeriod) norm.noticePeriod = "";
    if (!norm.noticeLWD) norm.noticeLWD = "";
    if (!norm.lastUpdated) norm.lastUpdated = norm.timestamp || fmt(new Date());
    return norm;
  };

  const syncFromSheets = useCallback(async (silent = false) => {
    if (!apiUrl) return;
    setSyncing(true);
    try {
      const data = await apiCall("GET");
      if (data && (data.candidates || data.interviews)) {
        const rawC = data.candidates || [];
        const i = data.interviews || [];
        const rawD = data.deleted || [];
        const c = rawC.map((x, idx) => normalizeCandidate(x, idx));
        const d = rawD.map((x, idx) => normalizeCandidate(x, idx));
        setCandidates(c.length > 0 ? c : defaultCandidates);
        setInterviews(i);
        setDeletedCandidates(d);
        await window.storage.set("tracker-data", JSON.stringify({ candidates: c.length > 0 ? c : defaultCandidates, interviews: i, deleted: d }));
        setLastSync(new Date().toLocaleTimeString());
        setConnectionStatus("connected");
        if (!silent) showToast(`Synced ${c.length} candidates, ${i.length} interviews`);
      } else {
        setConnectionStatus("error");
        if (!silent) showToast("Could not fetch data from Google Sheets", "error");
      }
    } catch (e) {
      setConnectionStatus("error");
      if (!silent) showToast("Sync failed — check your API URL", "error");
    }
    setSyncing(false);
  }, [apiUrl, apiCall]);

  useEffect(() => {
    (async () => {
      try {
        const savedUrl = await window.storage.get("tracker-api-url");
        if (savedUrl && savedUrl.value) setApiUrl(savedUrl.value);
        const r = await window.storage.get("tracker-data");
         if (r && r.value) {
          const d = JSON.parse(r.value);
          const cached = (d.candidates || defaultCandidates).map((x, idx) => normalizeCandidate(x, idx));
          setCandidates(cached);
          setInterviews(d.interviews || []);
          setDeletedCandidates((d.deleted || []).map((x, idx) => normalizeCandidate(x, idx)));
        }
      } catch (e) { console.error("Data load failed", e); }
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (apiUrl && loaded) {
      syncFromSheets(true);
      const intervalId = setInterval(() => syncFromSheets(true), 60000);
      return () => clearInterval(intervalId);
    }
  }, [apiUrl, loaded, syncFromSheets]);

  const saveLocal = useCallback(async (c, i, d) => {
    try { await window.storage.set("tracker-data", JSON.stringify({ candidates: c, interviews: i, deleted: d || [] })); } catch (e) { console.error(e); }
  }, []);

  const saveApiUrl = async (url) => {
    setApiUrl(url);
    try { await window.storage.set("tracker-api-url", url); } catch (e) { console.error(e); }
  };

  const addCandidate = async (c) => {
    const id = String(c.phone || `NO-PHONE-${Date.now()}`).trim();
    const nc = { ...c, id, stage: "New", timestamp: fmt(new Date()), lastUpdated: fmt(new Date()) };
    const updated = [...candidates, nc];
    setCandidates(updated); saveLocal(updated, interviews, deletedCandidates);
    if (apiUrl) await apiCall("POST", { action: "addCandidate", candidate: c });
    setShowAddForm(false);
    showToast(`${c.name} added successfully`);
  };

  const updateStage = async (id, newStage) => {
    const updated = candidates.map(c => c.id === id ? { ...c, stage: newStage, lastUpdated: fmt(new Date()) } : c);
    setCandidates(updated); saveLocal(updated, interviews, deletedCandidates);
    if (apiUrl) await apiCall("POST", { action: "updateStage", id, stage: newStage });
    showToast(`Stage updated to ${newStage}`);
  };

  const updateCandidate = async (id, fields) => {
    const updated = candidates.map(c => c.id === id ? { ...c, ...fields, lastUpdated: fmt(new Date()) } : c);
    setCandidates(updated); saveLocal(updated, interviews, deletedCandidates);
    if (selectedCandidate?.id === id) setSelectedCandidate({ ...selectedCandidate, ...fields, lastUpdated: fmt(new Date()) });
    if (apiUrl) await apiCall("POST", { action: "updateCandidate", id, fields });
    showToast("Updated successfully");
  };

  const addInterview = async (int) => {
    // Match by 4-key combo: candidateName + date + round + company (uniquely identifies one record)
    // Normalize dates to YYYY-MM-DD so DD/MM/YYYY vs YYYY-MM-DD won't cause mismatches
    const intDateNorm = standardizeDate(int.date);
    const existingIndex = interviews.findIndex(i =>
      (i.candidateName || "").trim().toLowerCase() === (int.candidateName || "").trim().toLowerCase() &&
      standardizeDate(i.date) === intDateNorm &&
      (i.round || "") === (int.round || "") &&
      (i.company || "").trim().toLowerCase() === (int.company || "").trim().toLowerCase()
    );
    let updated;
    if (existingIndex >= 0) {
      updated = [...interviews];
      updated[existingIndex] = { 
        ...updated[existingIndex], 
        status: int.status,
        Interview: int.Interview,
        Support: int.Support,
        panel: int.panel
      };
    } else {
      const ni = { ...int, id: `INT-${String(interviews.length + 1).padStart(4, "0")}`, createdAt: new Date().toISOString() };
      updated = [...interviews, ni];
    }
    setInterviews(updated); saveLocal(candidates, updated, deletedCandidates);
    if (apiUrl) await apiCall("POST", { action: "addInterview", interview: int });
    setShowIntForm(false);
    showToast(existingIndex >= 0 ? "Status updated" : "Interview logged");
  };

  const deleteCandidate = async (id) => {
    const candidate = candidates.find(c => c.id === id);
    const updated = candidates.filter(c => c.id !== id);
    const updatedDeleted = candidate ? [...deletedCandidates, { ...candidate, deletedAt: fmt(new Date()) }] : deletedCandidates;
    setCandidates(updated);
    setDeletedCandidates(updatedDeleted);
    saveLocal(updated, interviews, updatedDeleted);
    if (apiUrl) await apiCall("POST", { action: "deleteCandidate", id });
    setSelectedCandidate(null);
    showToast("Candidate moved to Deleted");
  };

  const restoreCandidate = async (id) => {
    const candidate = deletedCandidates.find(c => c.id === id);
    if (!candidate) return;
    const updatedDeleted = deletedCandidates.filter(c => c.id !== id);
    const restoredCandidate = { ...candidate };
    delete restoredCandidate.deletedAt;
    const updatedCandidates = [...candidates, restoredCandidate];
    setCandidates(updatedCandidates);
    setDeletedCandidates(updatedDeleted);
    saveLocal(updatedCandidates, interviews, updatedDeleted);
    if (apiUrl) await apiCall("POST", { action: "restoreCandidate", id });
    showToast(`${candidate.name} restored successfully`);
  };

  const permanentDeleteCandidate = async (id) => {
    const updatedDeleted = deletedCandidates.filter(c => c.id !== id);
    setDeletedCandidates(updatedDeleted);
    saveLocal(candidates, interviews, updatedDeleted);
    if (apiUrl) await apiCall("POST", { action: "permanentDeleteCandidate", id });
    showToast("Candidate permanently deleted");
  };

  const active = useMemo(() => candidates.filter(c => c.stage !== "Placed" && c.stage !== "Dropped"), [candidates]);
  const sorted = useMemo(() => [...active].sort((a, b) => calcPriority(b) - calcPriority(a)), [active]);

  const filtered = useMemo(() => {
    return candidates.filter(c => {
      if (searchTerm && !c.name.toLowerCase().includes(searchTerm.toLowerCase()) && !c.id.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      if (filterStage !== "All" && c.stage !== filterStage) return false;
      if (filterExp !== "All" && c.expType !== filterExp) return false;
      if (filterReferredBy !== "All") {
        if (filterReferredBy === "None" && c.referredBy) return false;
        if (filterReferredBy !== "None" && c.referredBy !== filterReferredBy) return false;
      }

      if (dateFrom) { if (new Date(c[dateField]) < new Date(dateFrom)) return false; }
      if (dateTo) { const to = new Date(dateTo); to.setHours(23,59,59); if (new Date(c[dateField]) > to) return false; }
      return true;
    });
  }, [candidates, searchTerm, filterStage, filterExp, filterReferredBy, dateFrom, dateTo, dateField]);

  const filteredInterviews = useMemo(() => {
    return interviews.filter(i => {
      const parsedItem = standardizeDate(i.date);
      if (intDateFrom && parsedItem < intDateFrom) return false;
      if (intDateTo && parsedItem > intDateTo) return false;
      return true;
    });
  }, [interviews, intDateFrom, intDateTo]);

  const stats = useMemo(() => {
    const total = candidates.length;
    const placed = candidates.filter(c => c.stage === "Placed").length;
    const dropped = candidates.filter(c => c.stage === "Dropped").length;
    const activeCount = total - placed - dropped;
    const avgScore = active.length ? Math.round(active.reduce((s, c) => s + calcPriority(c), 0) / active.length) : 0;
    const genuine = candidates.filter(c => c.expType === "Genuine").length;
    const semi = candidates.filter(c => c.expType === "Semi Genuine").length;
    const fake = candidates.filter(c => c.expType === "Fake").length;
    const staleCount = active.filter(c => daysSince(c.lastUpdated) > 14).length;
    const deletedCount = deletedCandidates.length;
    return { total, placed, dropped, activeCount, avgScore, genuine, semi, fake, staleCount, deletedCount };
  }, [candidates, active, deletedCandidates]);

  const setPreset = (k) => {
    if (k === "clear") { setIntDateFrom(""); setIntDateTo(""); }
  };

  const sidebarWidth = sidebarCollapsed ? 72 : 230;

  // === AUTH GATE: show login/loading before dashboard ===
  if (!authChecked) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#060b18', color: '#64748b' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 40, height: 40, border: '3px solid rgba(99,102,241,0.2)', borderTop: '3px solid #6366f1', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
        Checking session...
      </div>
    </div>
  );

  if (!authSession) return <LoginScreen onLogin={setAuthSession} />;

  if (!loaded) return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", color: "#64748b" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ width: 40, height: 40, border: "3px solid rgba(99,102,241,0.2)", borderTop: "3px solid #6366f1", borderRadius: "50%", animation: "spin 1s linear infinite", margin: "0 auto 16px" }} />
        Loading tracker...
      </div>
    </div>
  );

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#060b18" }}>
      <Sidebar view={view} setView={setView} stats={stats} collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed} />

      {/* Main Content */}
      <div style={{ flex: 1, marginLeft: sidebarWidth, transition: "margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1)" }}>
        {/* Top Bar */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "14px 28px", borderBottom: "1px solid rgba(255,255,255,0.04)",
          background: "rgba(6, 11, 24, 0.9)", backdropFilter: "blur(20px)",
          position: "sticky", top: 0, zIndex: 40
        }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-0.02em" }}>
              {view.charAt(0).toUpperCase() + view.slice(1)}
            </div>
            <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>
              {stats.total} candidates · {stats.activeCount} active
              {apiUrl && connectionStatus === "connected" && <span style={{ color: "#22c55e", marginLeft: 8 }}>● Sheets connected</span>}
            </div>
          </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            {apiUrl && (
              <button onClick={() => syncFromSheets()} disabled={syncing} style={{
                padding: "8px 16px", borderRadius: 10, border: "1px solid rgba(99,102,241,0.15)",
                background: "transparent", color: "#818cf8", fontSize: 12, fontWeight: 600,
                cursor: syncing ? "wait" : "pointer", opacity: syncing ? 0.5 : 1,
                display: "flex", alignItems: "center", gap: 6, transition: "all 0.2s"
              }}>
                <span style={{ display: "inline-flex", animation: syncing ? "spin 1s linear infinite" : "none" }}>{Icons.sync}</span>
                {syncing ? "Syncing..." : "Sync"}
              </button>
            )}
            {view !== "interviews" && (
              <BtnPrimary onClick={() => setShowAddForm(true)} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {Icons.plus} Add Candidate
              </BtnPrimary>
            )}
            {/* User badge + Logout */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 6, paddingLeft: 14, borderLeft: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#fff' }}>
                {(authSession?.user || 'U')[0].toUpperCase()}
              </div>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8' }}>{authSession?.user}</span>
              <button onClick={handleLogout} title="Sign Out" style={{
                padding: '6px 10px', borderRadius: 8, border: '1px solid rgba(239,68,68,0.15)',
                background: 'transparent', color: '#ef4444', fontSize: 11, fontWeight: 600,
                cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: 4
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.08)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" /></svg>
              </button>
            </div>
          </div>
        </div>

        {/* View Content */}
        <div style={{ padding: 28, maxWidth: 1440, margin: "0 auto" }}>
          {view === "dashboard" && <DashboardView stats={stats} candidates={candidates} sorted={sorted} setView={setView} setSelectedCandidate={setSelectedCandidate} />}
          {view === "pipeline" && <PipelineView candidates={candidates} updateStage={updateStage} setSelectedCandidate={setSelectedCandidate} />}
          {view === "candidates" && <CandidatesView candidates={filtered} allCandidates={candidates} searchTerm={searchTerm} setSearchTerm={setSearchTerm} filterStage={filterStage} setFilterStage={setFilterStage} filterExp={filterExp} setFilterExp={setFilterExp} filterReferredBy={filterReferredBy} setFilterReferredBy={setFilterReferredBy} setSelectedCandidate={setSelectedCandidate} dateFrom={dateFrom} setDateFrom={setDateFrom} dateTo={dateTo} setDateTo={setDateTo} dateField={dateField} setDateField={setDateField} />}
          {view === "interviews" && <InterviewsView interviews={filteredInterviews} candidates={candidates} setShowIntForm={setShowIntForm} intDateFrom={intDateFrom} setIntDateFrom={setIntDateFrom} intDateTo={intDateTo} setIntDateTo={setIntDateTo} totalInterviews={interviews.length} />}
          {view === "priority" && <PriorityView sorted={sorted} setSelectedCandidate={setSelectedCandidate} />}
          {view === "analytics" && <AnalyticsView stats={stats} candidates={candidates} />}
          {view === "deleted" && <DeletedView deletedCandidates={deletedCandidates} restoreCandidate={restoreCandidate} permanentDeleteCandidate={permanentDeleteCandidate} />}
          {view === "settings" && <SettingsView apiUrl={apiUrl} saveApiUrl={saveApiUrl} syncFromSheets={syncFromSheets} syncing={syncing} lastSync={lastSync} connectionStatus={connectionStatus} onLogout={handleLogout} />}
        </div>
      </div>

      {/* Modals */}
      {showAddForm && <AddCandidateModal onClose={() => setShowAddForm(false)} onAdd={addCandidate} />}
      {showIntForm && <AddInterviewModal onClose={() => setShowIntForm(false)} onAdd={addInterview} candidates={candidates} interviews={filteredInterviews} intDateFrom={intDateFrom} intDateTo={intDateTo} />}
      {selectedCandidate && <CandidateDetailModal candidate={selectedCandidate} onClose={() => setSelectedCandidate(null)} updateStage={updateStage} updateCandidate={updateCandidate} deleteCandidate={deleteCandidate} interviews={interviews.filter(i => i.candidateId === selectedCandidate.id)} setShowIntForm={setShowIntForm} />}

      <Toast toast={toast} />
    </div>
  );
}
