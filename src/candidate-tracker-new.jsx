import { useState, useEffect, useCallback, useMemo } from "react";

const STAGES = ["Submitted","Screening","Interview Scheduled","Interview Completed","Offer Extended","Placed","Dropped"];
const STAGE_COLORS = {
  "Submitted":"#6366f1","Screening":"#8b5cf6","Interview Scheduled":"#f59e0b",
  "Interview Completed":"#f97316","Offer Extended":"#10b981","Placed":"#22c55e","Dropped":"#ef4444"
};
const STAGE_BG = {
  "Submitted":"rgba(99,102,241,0.1)","Screening":"rgba(139,92,246,0.1)",
  "Interview Scheduled":"rgba(245,158,11,0.1)","Interview Completed":"rgba(249,115,22,0.1)",
  "Offer Extended":"rgba(16,185,129,0.1)","Placed":"rgba(34,197,94,0.1)","Dropped":"rgba(239,68,68,0.1)"
};
const EXP_TYPES = ["Genuine","Semi Genuine","Fake"];
const SOURCES = ["Training","3rd Party"];
const BATCHES = ["7","8","9","10","11","12","NA"];
const INTERVIEW_ROUNDS = ["Round 1 - Screening","Round 2 - Technical","Round 3 - Managerial","Round 4 - HR","Round 5 - Client"];

const calcPriority = (c) => {
  let s = 0;
  if (c.expType === "Genuine") s += 40;
  else if (c.expType === "Semi Genuine") s += 25;
  else s += 10;
  s += Math.min(parseFloat(c.yearsExp)||0, 10) * 3;
  if (c.source === "Training") s += 15;
  else if (c.source === "3rd Party") s += 10;
  const stageBonus = {Submitted:0,Screening:5,"Interview Scheduled":10,"Interview Completed":15,"Offer Extended":25,Placed:30};
  s += stageBonus[c.stage] || 0;
  const days = Math.floor((Date.now() - new Date(c.submissionDate).getTime()) / 86400000);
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

const defaultCandidates = [
  {id:"GCP-001",name:"Pranav",email:"",phone:"",source:"Training",referredBy:"",expType:"Fake",yearsExp:4,certs:"",skills:"GCP, BigQuery, Dataflow",batch:"7",stage:"Placed",submissionDate:"2026-01-15",lastUpdated:"2026-04-10",remarks:""},
  {id:"GCP-002",name:"Bala Chandra Patel",email:"",phone:"",source:"Training",referredBy:"",expType:"Fake",yearsExp:5,certs:"",skills:"GCP, Python, SQL",batch:"7",stage:"Interview Completed",submissionDate:"2026-02-01",lastUpdated:"2026-04-05",remarks:""},
  {id:"GCP-003",name:"Durga Koteswar",email:"",phone:"",source:"Training",referredBy:"",expType:"Genuine",yearsExp:4,certs:"",skills:"GCP, BigQuery, Composer",batch:"7",stage:"Interview Completed",submissionDate:"2026-02-05",lastUpdated:"2026-04-08",remarks:""},
  {id:"GCP-004",name:"Rohith",email:"",phone:"",source:"3rd Party",referredBy:"",expType:"Semi Genuine",yearsExp:5,certs:"",skills:"GCP, Dataproc, PySpark",batch:"NA",stage:"Submitted",submissionDate:"2026-03-01",lastUpdated:"2026-03-01",remarks:""},
  {id:"GCP-005",name:"Pradeep",email:"",phone:"",source:"Training",referredBy:"",expType:"Genuine",yearsExp:5.8,certs:"",skills:"GCP, Dataflow, Pub/Sub",batch:"NA",stage:"Dropped",submissionDate:"2026-02-20",lastUpdated:"2026-03-25",remarks:""},
  {id:"GCP-006",name:"Vijay Bhaskar",email:"",phone:"",source:"3rd Party",referredBy:"",expType:"Genuine",yearsExp:7,certs:"",skills:"GCP, BigQuery, Terraform",batch:"NA",stage:"Interview Scheduled",submissionDate:"2026-03-10",lastUpdated:"2026-04-12",remarks:""},
  {id:"GCP-007",name:"Rajput Singh",email:"",phone:"",source:"3rd Party",referredBy:"",expType:"Genuine",yearsExp:9,certs:"",skills:"GCP, DataFusion, Airflow",batch:"NA",stage:"Interview Scheduled",submissionDate:"2026-03-05",lastUpdated:"2026-04-11",remarks:""},
  {id:"GCP-008",name:"Akhil Dheeraj",email:"",phone:"",source:"Training",referredBy:"",expType:"Semi Genuine",yearsExp:3.8,certs:"",skills:"GCP, SQL, Python",batch:"8",stage:"Submitted",submissionDate:"2026-03-20",lastUpdated:"2026-03-20",remarks:""},
  {id:"GCP-009",name:"Sai Uthej",email:"",phone:"",source:"Training",referredBy:"",expType:"Semi Genuine",yearsExp:4,certs:"",skills:"GCP, BigQuery, Dataflow",batch:"7",stage:"Interview Completed",submissionDate:"2026-02-25",lastUpdated:"2026-04-06",remarks:""},
  {id:"GCP-010",name:"Ravi Kiran",email:"",phone:"",source:"Training",referredBy:"",expType:"Semi Genuine",yearsExp:5,certs:"",skills:"GCP, Cloud Functions",batch:"8",stage:"Submitted",submissionDate:"2026-03-22",lastUpdated:"2026-03-22",remarks:""},
  {id:"GCP-011",name:"Jayachandra Prasad",email:"",phone:"",source:"Training",referredBy:"",expType:"Semi Genuine",yearsExp:5,certs:"",skills:"GCP, Pub/Sub, Dataproc",batch:"9",stage:"Submitted",submissionDate:"2026-04-01",lastUpdated:"2026-04-01",remarks:""},
  {id:"GCP-012",name:"M V S Krishna P",email:"",phone:"",source:"3rd Party",referredBy:"",expType:"Fake",yearsExp:5,certs:"",skills:"GCP, BigQuery",batch:"9",stage:"Submitted",submissionDate:"2026-04-05",lastUpdated:"2026-04-05",remarks:""},
  {id:"GCP-013",name:"Divya",email:"",phone:"",source:"3rd Party",referredBy:"",expType:"Fake",yearsExp:5,certs:"",skills:"GCP, SQL",batch:"9",stage:"Submitted",submissionDate:"2026-04-10",lastUpdated:"2026-04-10",remarks:""},
];

export default function CandidateTracker() {
  const [candidates, setCandidates] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [view, setView] = useState("dashboard");
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showIntForm, setShowIntForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStage, setFilterStage] = useState("All");
  const [filterExp, setFilterExp] = useState("All");
  const [filterSource, setFilterSource] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [dateField, setDateField] = useState("submissionDate");
  const [intDateFrom, setIntDateFrom] = useState("");
  const [intDateTo, setIntDateTo] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState(null);
  const [apiUrl, setApiUrl] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState("disconnected");

  const showToast = (msg, type="success") => { setToast({msg,type}); setTimeout(() => setToast(null), 3000); };

  const apiCall = useCallback(async (method, body=null) => {
    if (!apiUrl) return null;
    try {
      const opts = method === "GET"
        ? { method: "GET" }
        : { method: "POST", headers:{"Content-Type":"text/plain"}, body: JSON.stringify(body) };
      const url = method === "GET" ? `${apiUrl}?action=all` : apiUrl;
      const res = await fetch(url, opts);
      return await res.json();
    } catch(e) { console.error("API error:", e); return null; }
  }, [apiUrl]);

  const syncFromSheets = useCallback(async (silent=false) => {
    if (!apiUrl) return;
    setSyncing(true);
    try {
      const data = await apiCall("GET");
      if (data && (data.candidates || data.interviews)) {
        const c = data.candidates || [];
        const i = data.interviews || [];
        setCandidates(c.length > 0 ? c : defaultCandidates);
        setInterviews(i);
        await window.storage.set("tracker-data", JSON.stringify({candidates:c.length>0?c:defaultCandidates, interviews:i}));
        setLastSync(new Date().toLocaleTimeString());
        setConnectionStatus("connected");
        if (!silent) showToast(`Synced ${c.length} candidates, ${i.length} interviews`);
      } else {
        setConnectionStatus("error");
        if (!silent) showToast("Could not fetch data from Google Sheets", "error");
      }
    } catch(e) {
      setConnectionStatus("error");
      if (!silent) showToast("Sync failed  check your API URL", "error");
    }
    setSyncing(false);
  }, [apiUrl, apiCall]);

  useEffect(() => {
    (async () => {
      try {
        const savedUrl = await window.storage.get("tracker-api-url");
        if (savedUrl && savedUrl.value) {
          setApiUrl(savedUrl.value);
        }
        const r = await window.storage.get("tracker-data");
        if (r && r.value) {
          const d = JSON.parse(r.value);
          setCandidates(d.candidates || defaultCandidates);
          setInterviews(d.interviews || []);
        } else {
          setCandidates(defaultCandidates);
          setInterviews([]);
        }
      } catch {
        setCandidates(defaultCandidates);
        setInterviews([]);
      }
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (apiUrl && loaded) { syncFromSheets(true); }
  }, [apiUrl, loaded]);

  const saveLocal = useCallback(async (c, i) => {
    try { await window.storage.set("tracker-data", JSON.stringify({candidates:c,interviews:i})); } catch(e) { console.error(e); }
  }, []);

  const saveApiUrl = async (url) => {
    setApiUrl(url);
    try { await window.storage.set("tracker-api-url", url); } catch(e) { console.error(e); }
  };

  const addCandidate = async (c) => {
    const id = `GCP-${String(candidates.length+1).padStart(3,"0")}`;
    const nc = {...c, id, stage:"Submitted", submissionDate:new Date().toISOString().split("T")[0], lastUpdated:new Date().toISOString().split("T")[0]};
    const updated = [...candidates, nc];
    setCandidates(updated); saveLocal(updated, interviews);
    if (apiUrl) { await apiCall("POST", {action:"addCandidate", candidate:c}); }
    setShowAddForm(false);
    showToast(`${c.name} added successfully`);
  };

  const updateStage = async (id, newStage) => {
    const updated = candidates.map(c => c.id === id ? {...c, stage:newStage, lastUpdated:new Date().toISOString().split("T")[0]} : c);
    setCandidates(updated); saveLocal(updated, interviews);
    if (apiUrl) { await apiCall("POST", {action:"updateStage", id, stage:newStage}); }
    showToast(`Stage updated to ${newStage}`);
  };

  const updateCandidate = async (id, fields) => {
    const updated = candidates.map(c => c.id === id ? {...c, ...fields, lastUpdated:new Date().toISOString().split("T")[0]} : c);
    setCandidates(updated); saveLocal(updated, interviews);
    if (selectedCandidate?.id === id) setSelectedCandidate({...selectedCandidate, ...fields, lastUpdated:new Date().toISOString().split("T")[0]});
    if (apiUrl) { await apiCall("POST", {action:"updateCandidate", id, fields}); }
    showToast("Updated successfully");
  };

  const addInterview = async (int) => {
    const ni = {...int, id:`INT-${String(interviews.length+1).padStart(4,"0")}`, createdAt:new Date().toISOString()};
    const updated = [...interviews, ni];
    setInterviews(updated); saveLocal(candidates, updated);
    if (apiUrl) { await apiCall("POST", {action:"addInterview", interview:int}); }
    setShowIntForm(false);
    showToast("Interview logged");
  };

  const deleteCandidate = async (id) => {
    const updated = candidates.filter(c => c.id !== id);
    setCandidates(updated); saveLocal(updated, interviews);
    if (apiUrl) { await apiCall("POST", {action:"deleteCandidate", id}); }
    setSelectedCandidate(null);
    showToast("Candidate removed");
  };

  const active = candidates.filter(c => c.stage !== "Placed" && c.stage !== "Dropped");
  const sorted = useMemo(() => [...active].sort((a,b) => calcPriority(b) - calcPriority(a)), [candidates]);

  const filtered = useMemo(() => {
    return candidates.filter(c => {
      if (searchTerm && !c.name.toLowerCase().includes(searchTerm.toLowerCase()) && !c.id.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      if (filterStage !== "All" && c.stage !== filterStage) return false;
      if (filterExp !== "All" && c.expType !== filterExp) return false;
      if (filterSource !== "All" && c.source !== filterSource) return false;
      if (dateFrom) {
        const d = new Date(c[dateField]);
        if (d < new Date(dateFrom)) return false;
      }
      if (dateTo) {
        const d = new Date(c[dateField]);
        const to = new Date(dateTo); to.setHours(23,59,59);
        if (d > to) return false;
      }
      return true;
    });
  }, [candidates, searchTerm, filterStage, filterExp, filterSource, dateFrom, dateTo, dateField]);

  const filteredInterviews = useMemo(() => {
    return interviews.filter(i => {
      if (intDateFrom && new Date(i.date) < new Date(intDateFrom)) return false;
      if (intDateTo) { const to = new Date(intDateTo); to.setHours(23,59,59); if (new Date(i.date) > to) return false; }
      return true;
    });
  }, [interviews, intDateFrom, intDateTo]);

  const stats = useMemo(() => {
    const total = candidates.length;
    const placed = candidates.filter(c=>c.stage==="Placed").length;
    const dropped = candidates.filter(c=>c.stage==="Dropped").length;
    const activeCount = total - placed - dropped;
    const avgScore = active.length ? Math.round(active.reduce((s,c)=>s+calcPriority(c),0)/active.length) : 0;
    const avgDays = active.length ? Math.round(active.reduce((s,c)=>s+daysSince(c.submissionDate),0)/active.length) : 0;
    const genuine = candidates.filter(c=>c.expType==="Genuine").length;
    const semi = candidates.filter(c=>c.expType==="Semi Genuine").length;
    const fake = candidates.filter(c=>c.expType==="Fake").length;
    const training = candidates.filter(c=>c.source==="Training").length;
    const thirdParty = candidates.filter(c=>c.source==="3rd Party").length;
    const staleCount = active.filter(c=>daysSince(c.lastUpdated)>14).length;
    return {total,placed,dropped,activeCount,avgScore,avgDays,genuine,semi,fake,training,thirdParty,staleCount};
  }, [candidates]);

  if (!loaded) return <div style={{display:"flex",justifyContent:"center",alignItems:"center",height:"100vh",fontFamily:"'DM Sans',sans-serif",color:"#94a3b8"}}>Loading tracker...</div>;

  const navItems = [
    {key:"dashboard",label:"Dashboard",icon:""},
    {key:"pipeline",label:"Pipeline",icon:""},
    {key:"candidates",label:"Candidates",icon:""},
    {key:"interviews",label:"Interviews",icon:""},
    {key:"priority",label:"Priority",icon:""},
    {key:"analytics",label:"Analytics",icon:""},
    {key:"settings",label:"Settings",icon:""},
  ];

  return (
    <div style={{fontFamily:"'DM Sans','Segoe UI',sans-serif",background:"#0a0e1a",color:"#e2e8f0",minHeight:"100vh",position:"relative"}}>
      {toast && <div style={{position:"fixed",top:20,right:20,background:toast.type==="error"?"#ef4444":"#22c55e",color:"#fff",padding:"12px 20px",borderRadius:10,fontSize:13,fontWeight:600,zIndex:999,animation:"slideIn 0.3s ease",boxShadow:toast.type==="error"?"0 8px 24px rgba(239,68,68,0.3)":"0 8px 24px rgba(34,197,94,0.3)"}}>{toast.msg}</div>}

      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"16px 24px",borderBottom:"1px solid rgba(255,255,255,0.06)",background:"rgba(10,14,26,0.95)",backdropFilter:"blur(20px)",position:"sticky",top:0,zIndex:100}}>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <div style={{width:36,height:36,borderRadius:10,background:"linear-gradient(135deg,#6366f1,#8b5cf6)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,fontWeight:700}}>G</div>
          <div>
            <div style={{fontSize:15,fontWeight:700,letterSpacing:"-0.02em"}}>GCP Data Engineer Tracker</div>
            <div style={{fontSize:11,color:"#64748b",display:"flex",alignItems:"center",gap:6}}>
              {stats.total} candidates  {stats.activeCount} active
              {apiUrl && <span style={{display:"inline-flex",alignItems:"center",gap:4}}>
                <span style={{width:6,height:6,borderRadius:3,background:connectionStatus==="connected"?"#22c55e":connectionStatus==="error"?"#ef4444":"#64748b"}}/>
                <span style={{fontSize:10,color:connectionStatus==="connected"?"#22c55e":connectionStatus==="error"?"#ef4444":"#64748b"}}>{connectionStatus==="connected"?"Sheets connected":connectionStatus==="error"?"Connection error":"Disconnected"}</span>
              </span>}
            </div>
          </div>
        </div>
        <div style={{display:"flex",gap:4}}>
          {navItems.map(n=>(
            <button key={n.key} onClick={()=>setView(n.key)} style={{padding:"8px 14px",borderRadius:8,border:"none",background:view===n.key?"rgba(99,102,241,0.15)":"transparent",color:view===n.key?"#818cf8":"#64748b",fontSize:12,fontWeight:600,cursor:"pointer",transition:"all 0.2s",display:"flex",alignItems:"center",gap:6}}>
              <span style={{fontSize:14}}>{n.icon}</span>{n.label}
            </button>
          ))}
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          {apiUrl && <button onClick={()=>syncFromSheets()} disabled={syncing} style={{padding:"8px 14px",borderRadius:8,border:"1px solid rgba(99,102,241,0.2)",background:"transparent",color:"#818cf8",fontSize:12,fontWeight:600,cursor:syncing?"wait":"pointer",opacity:syncing?0.5:1,display:"flex",alignItems:"center",gap:6}}>
            <span style={{display:"inline-block",animation:syncing?"spin 1s linear infinite":"none"}}></span>{syncing?"Syncing...":"Sync"}
          </button>}
          <button onClick={()=>setShowAddForm(true)} style={{padding:"8px 18px",borderRadius:8,border:"none",background:"#6366f1",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer",letterSpacing:"0.02em"}}>+ Add candidate</button>
        </div>
      </div>

      <div style={{padding:"24px",maxWidth:1400,margin:"0 auto"}}>
        {view === "dashboard" && <DashboardView stats={stats} candidates={candidates} sorted={sorted} setView={setView} setSelectedCandidate={setSelectedCandidate} updateStage={updateStage}/>}
        {view === "pipeline" && <PipelineView candidates={candidates} updateStage={updateStage} setSelectedCandidate={setSelectedCandidate}/>}
        {view === "candidates" && <CandidatesView candidates={filtered} searchTerm={searchTerm} setSearchTerm={setSearchTerm} filterStage={filterStage} setFilterStage={setFilterStage} filterExp={filterExp} setFilterExp={setFilterExp} filterSource={filterSource} setFilterSource={setFilterSource} setSelectedCandidate={setSelectedCandidate} dateFrom={dateFrom} setDateFrom={setDateFrom} dateTo={dateTo} setDateTo={setDateTo} dateField={dateField} setDateField={setDateField}/>}
        {view === "interviews" && <InterviewsView interviews={filteredInterviews} candidates={candidates} setShowIntForm={setShowIntForm} intDateFrom={intDateFrom} setIntDateFrom={setIntDateFrom} intDateTo={intDateTo} setIntDateTo={setIntDateTo} totalInterviews={interviews.length}/>}
        {view === "priority" && <PriorityView sorted={sorted} setSelectedCandidate={setSelectedCandidate}/>}
        {view === "analytics" && <AnalyticsView stats={stats} candidates={candidates}/>}
        {view === "settings" && <SettingsView apiUrl={apiUrl} saveApiUrl={saveApiUrl} syncFromSheets={syncFromSheets} syncing={syncing} lastSync={lastSync} connectionStatus={connectionStatus}/>}
      </div>

      {showAddForm && <AddCandidateModal onClose={()=>setShowAddForm(false)} onAdd={addCandidate}/>}
      {showIntForm && <AddInterviewModal onClose={()=>setShowIntForm(false)} onAdd={addInterview} candidates={candidates}/>}
      {selectedCandidate && <CandidateDetailModal candidate={selectedCandidate} onClose={()=>setSelectedCandidate(null)} updateStage={updateStage} updateCandidate={updateCandidate} deleteCandidate={deleteCandidate} interviews={interviews.filter(i=>i.candidateId===selectedCandidate.id)} setShowIntForm={setShowIntForm}/>}

      <style>{`
        @keyframes slideIn { from{transform:translateX(40px);opacity:0} to{transform:translateX(0);opacity:1} }
        @keyframes fadeIn { from{opacity:0} to{opacity:1} }
        @keyframes modalIn { from{opacity:0;transform:scale(0.95)} to{opacity:1;transform:scale(1)} }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        input,select,textarea { background:#141829;border:1px solid rgba(255,255,255,0.08);color:#e2e8f0;border-radius:8px;padding:10px 12px;font-size:13px;font-family:inherit;outline:none;transition:border 0.2s; }
        input:focus,select:focus,textarea:focus { border-color:#6366f1; }
        select { cursor:pointer; }
        ::-webkit-scrollbar{width:6px} ::-webkit-scrollbar-track{background:transparent} ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:3px}
      `}</style>
    </div>
  );
}

function StatCard({label,value,sub,color="#6366f1",icon}) {
  return (
    <div style={{background:"#111528",border:"1px solid rgba(255,255,255,0.06)",borderRadius:14,padding:"20px",flex:1,minWidth:140}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <div style={{fontSize:11,color:"#64748b",fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em"}}>{label}</div>
        {icon && <div style={{width:28,height:28,borderRadius:8,background:`${color}22`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,color}}>{icon}</div>}
      </div>
      <div style={{fontSize:28,fontWeight:800,color,marginTop:8,letterSpacing:"-0.03em"}}>{value}</div>
      {sub && <div style={{fontSize:11,color:"#64748b",marginTop:4}}>{sub}</div>}
    </div>
  );
}

function DashboardView({stats,candidates,sorted,setView,setSelectedCandidate,updateStage}) {
  const stale = candidates.filter(c=>c.stage!=="Placed"&&c.stage!=="Dropped"&&daysSince(c.lastUpdated)>14);
  return (
    <div style={{animation:"fadeIn 0.4s ease"}}>
      <div style={{display:"flex",gap:12,marginBottom:24,flexWrap:"wrap"}}>
        <StatCard label="Total" value={stats.total} icon="" color="#818cf8"/>
        <StatCard label="Active" value={stats.activeCount} sub="in pipeline" icon="" color="#6366f1"/>
        <StatCard label="Placed" value={stats.placed} sub={`${stats.total?Math.round((stats.placed/stats.total)*100):0}% rate`} icon="" color="#22c55e"/>
        <StatCard label="Dropped" value={stats.dropped} icon="" color="#ef4444"/>
        <StatCard label="Avg score" value={stats.avgScore} sub="priority" icon="" color="#f59e0b"/>
        <StatCard label="Stale" value={stats.staleCount} sub="> 14 days" icon="!" color={stats.staleCount>0?"#ef4444":"#22c55e"}/>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <div style={{background:"#111528",borderRadius:14,border:"1px solid rgba(255,255,255,0.06)",padding:20}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
            <div style={{fontSize:14,fontWeight:700}}>Pipeline snapshot</div>
            <button onClick={()=>setView("pipeline")} style={{fontSize:11,color:"#818cf8",background:"none",border:"none",cursor:"pointer",fontWeight:600}}>View full </button>
          </div>
          {STAGES.filter(s=>s!=="Dropped").map(s=>{
            const c = candidates.filter(x=>x.stage===s).length;
            const pct = stats.total ? ((c/stats.total)*100) : 0;
            return (
              <div key={s} style={{display:"flex",alignItems:"center",gap:12,marginBottom:10}}>
                <div style={{width:130,fontSize:11,color:"#94a3b8",fontWeight:500}}>{s}</div>
                <div style={{flex:1,height:22,background:"rgba(255,255,255,0.04)",borderRadius:6,overflow:"hidden",position:"relative"}}>
                  <div style={{height:"100%",width:`${pct}%`,background:STAGE_COLORS[s],borderRadius:6,transition:"width 0.6s ease",minWidth:c>0?20:0}}/>
                </div>
                <div style={{width:28,fontSize:13,fontWeight:700,color:STAGE_COLORS[s],textAlign:"right"}}>{c}</div>
              </div>
            );
          })}
        </div>

        <div style={{background:"#111528",borderRadius:14,border:"1px solid rgba(255,255,255,0.06)",padding:20}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
            <div style={{fontSize:14,fontWeight:700}}>Top priority  closing soon</div>
            <button onClick={()=>setView("priority")} style={{fontSize:11,color:"#818cf8",background:"none",border:"none",cursor:"pointer",fontWeight:600}}>View all </button>
          </div>
          {sorted.slice(0,5).map((c,i)=>(
            <div key={c.id} onClick={()=>setSelectedCandidate(c)} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 12px",borderRadius:10,cursor:"pointer",marginBottom:4,background:i===0?"rgba(99,102,241,0.08)":"transparent",transition:"background 0.2s"}}
              onMouseEnter={e=>e.currentTarget.style.background="rgba(99,102,241,0.08)"}
              onMouseLeave={e=>{if(i!==0)e.currentTarget.style.background="transparent"}}>
              <div style={{width:24,height:24,borderRadius:7,background:i===0?"#6366f1":i<3?"#1e1b4b":"rgba(255,255,255,0.05)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700,color:i===0?"#fff":"#94a3b8"}}>{i+1}</div>
              <div style={{flex:1}}>
                <div style={{fontSize:13,fontWeight:600}}>{c.name}</div>
                <div style={{fontSize:11,color:"#64748b"}}>{c.expType}  {c.yearsExp}yr  {c.stage}</div>
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontSize:16,fontWeight:800,color:"#818cf8"}}>{calcPriority(c)}</div>
                <div style={{fontSize:10,color:"#64748b"}}>~{calcPredDays(c)}d to close</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {stale.length > 0 && (
        <div style={{marginTop:16,background:"rgba(239,68,68,0.06)","border":"1px solid rgba(239,68,68,0.15)",borderRadius:14,padding:20}}>
          <div style={{fontSize:14,fontWeight:700,color:"#ef4444",marginBottom:12}}> Stale candidates  need attention</div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {stale.map(c=>(
              <div key={c.id} onClick={()=>setSelectedCandidate(c)} style={{background:"rgba(239,68,68,0.08)",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontSize:12}}>
                <span style={{fontWeight:600}}>{c.name}</span>
                <span style={{color:"#ef4444",marginLeft:8}}>{daysSince(c.lastUpdated)}d stale</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PipelineView({candidates,updateStage,setSelectedCandidate}) {
  const [dragId,setDragId]=useState(null);
  return (
    <div style={{animation:"fadeIn 0.4s ease"}}>
      <div style={{fontSize:14,fontWeight:700,marginBottom:16}}>Pipeline board</div>
      <div style={{display:"flex",gap:10,overflowX:"auto",paddingBottom:16}}>
        {STAGES.map(stage=>{
          const items = candidates.filter(c=>c.stage===stage);
          return (
            <div key={stage} style={{minWidth:180,flex:1,background:"#111528",borderRadius:14,border:"1px solid rgba(255,255,255,0.06)",overflow:"hidden"}}
              onDragOver={e=>e.preventDefault()}
              onDrop={e=>{e.preventDefault();if(dragId)updateStage(dragId,stage);setDragId(null);}}>
              <div style={{padding:"14px 16px",borderBottom:"2px solid "+STAGE_COLORS[stage],display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div style={{fontSize:12,fontWeight:700,color:STAGE_COLORS[stage]}}>{stage}</div>
                <div style={{background:STAGE_BG[stage],color:STAGE_COLORS[stage],borderRadius:12,padding:"2px 10px",fontSize:11,fontWeight:700}}>{items.length}</div>
              </div>
              <div style={{padding:8,minHeight:120,maxHeight:500,overflowY:"auto"}}>
                {items.map(c=>(
                  <div key={c.id} draggable onDragStart={()=>setDragId(c.id)} onClick={()=>setSelectedCandidate(c)}
                    style={{background:"rgba(255,255,255,0.03)",borderRadius:10,padding:"12px",marginBottom:6,cursor:"grab",border:"1px solid rgba(255,255,255,0.04)",transition:"all 0.2s"}}
                    onMouseEnter={e=>e.currentTarget.style.border="1px solid rgba(99,102,241,0.3)"}
                    onMouseLeave={e=>e.currentTarget.style.border="1px solid rgba(255,255,255,0.04)"}>
                    <div style={{fontSize:12,fontWeight:600,marginBottom:4}}>{c.name}</div>
                    <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
                      <span style={{fontSize:10,padding:"2px 6px",borderRadius:4,background:c.expType==="Genuine"?"rgba(34,197,94,0.12)":c.expType==="Semi Genuine"?"rgba(245,158,11,0.12)":"rgba(239,68,68,0.12)",color:c.expType==="Genuine"?"#22c55e":c.expType==="Semi Genuine"?"#f59e0b":"#ef4444",fontWeight:600}}>{c.expType}</span>
                      <span style={{fontSize:10,padding:"2px 6px",borderRadius:4,background:"rgba(255,255,255,0.06)",color:"#94a3b8"}}>{c.yearsExp}yr</span>
                      {c.batch!=="NA"&&<span style={{fontSize:10,padding:"2px 6px",borderRadius:4,background:"rgba(99,102,241,0.1)",color:"#818cf8"}}>B{c.batch}</span>}
                    </div>
                    <div style={{fontSize:10,color:"#475569",marginTop:6}}>Score: {calcPriority(c)}  {daysSince(c.submissionDate)}d</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{fontSize:11,color:"#475569",marginTop:8}}>Drag and drop candidates between stages to update their status</div>
    </div>
  );
}

function CandidatesView({candidates,searchTerm,setSearchTerm,filterStage,setFilterStage,filterExp,setFilterExp,filterSource,setFilterSource,setSelectedCandidate,dateFrom,setDateFrom,dateTo,setDateTo,dateField,setDateField}) {
  const setPreset = (key) => {
    const today = new Date();
    const fmt = d => d.toISOString().split("T")[0];
    const start = new Date(today);
    if (key === "today") { setDateFrom(fmt(today)); setDateTo(fmt(today)); }
    else if (key === "week") { start.setDate(today.getDate()-7); setDateFrom(fmt(start)); setDateTo(fmt(today)); }
    else if (key === "month") { start.setMonth(today.getMonth()-1); setDateFrom(fmt(start)); setDateTo(fmt(today)); }
    else if (key === "quarter") { start.setMonth(today.getMonth()-3); setDateFrom(fmt(start)); setDateTo(fmt(today)); }
    else if (key === "year") { start.setFullYear(today.getFullYear()-1); setDateFrom(fmt(start)); setDateTo(fmt(today)); }
    else if (key === "clear") { setDateFrom(""); setDateTo(""); }
  };
  const presets = [{key:"today",label:"Today"},{key:"week",label:"Last 7 days"},{key:"month",label:"Last 30 days"},{key:"quarter",label:"Last 90 days"},{key:"year",label:"This year"},{key:"clear",label:"Clear"}];
  const hasDateFilter = dateFrom || dateTo;
  return (
    <div style={{animation:"fadeIn 0.4s ease"}}>
      <div style={{display:"flex",gap:10,marginBottom:12,flexWrap:"wrap",alignItems:"center"}}>
        <input value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} placeholder="Search by name or ID..." style={{flex:1,minWidth:200}}/>
        <select value={filterStage} onChange={e=>setFilterStage(e.target.value)}><option value="All">All stages</option>{STAGES.map(s=><option key={s}>{s}</option>)}</select>
        <select value={filterExp} onChange={e=>setFilterExp(e.target.value)}><option value="All">All experience</option>{EXP_TYPES.map(e=><option key={e}>{e}</option>)}</select>
        <select value={filterSource} onChange={e=>setFilterSource(e.target.value)}><option value="All">All sources</option>{SOURCES.map(s=><option key={s}>{s}</option>)}</select>
      </div>
      <div style={{background:"#111528",borderRadius:12,border:"1px solid rgba(255,255,255,0.06)",padding:"14px 16px",marginBottom:12}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:11,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:"0.06em"}}>Date filter</span>
            <select value={dateField} onChange={e=>setDateField(e.target.value)} style={{padding:"4px 8px",fontSize:11,borderRadius:6}}>
              <option value="submissionDate">Submission date</option>
              <option value="lastUpdated">Last updated</option>
            </select>
          </div>
          {hasDateFilter && <span style={{fontSize:11,color:"#818cf8",fontWeight:600}}>{candidates.length} result{candidates.length!==1?"s":""}</span>}
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          <div style={{display:"flex",alignItems:"center",gap:6}}>
            <span style={{fontSize:11,color:"#64748b"}}>From</span>
            <input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} style={{padding:"6px 10px",fontSize:12,borderRadius:6,width:150}}/>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:6}}>
            <span style={{fontSize:11,color:"#64748b"}}>To</span>
            <input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} style={{padding:"6px 10px",fontSize:12,borderRadius:6,width:150}}/>
          </div>
          <div style={{width:1,height:20,background:"rgba(255,255,255,0.08)",margin:"0 4px"}}/>
          {presets.map(p=>(
            <button key={p.key} onClick={()=>setPreset(p.key)} style={{padding:"5px 12px",borderRadius:6,border:p.key==="clear"?"1px solid rgba(239,68,68,0.2)":"1px solid rgba(255,255,255,0.08)",background:p.key==="clear"?"transparent":"rgba(255,255,255,0.03)",color:p.key==="clear"?"#ef4444":"#94a3b8",fontSize:11,fontWeight:600,cursor:"pointer",transition:"all 0.15s"}}
              onMouseEnter={e=>{e.currentTarget.style.background=p.key==="clear"?"rgba(239,68,68,0.08)":"rgba(99,102,241,0.1)";e.currentTarget.style.color=p.key==="clear"?"#ef4444":"#818cf8"}}
              onMouseLeave={e=>{e.currentTarget.style.background=p.key==="clear"?"transparent":"rgba(255,255,255,0.03)";e.currentTarget.style.color=p.key==="clear"?"#ef4444":"#94a3b8"}}>
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <div style={{background:"#111528",borderRadius:14,border:"1px solid rgba(255,255,255,0.06)",overflow:"hidden"}}>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
          <thead>
            <tr style={{borderBottom:"1px solid rgba(255,255,255,0.06)"}}>
              {["ID","Name","Exp Type","Years","Source","Batch","Stage","Submitted","Updated","Score","Pred Close"].map(h=>(
                <th key={h} style={{padding:"12px 14px",textAlign:"left",fontSize:11,fontWeight:700,color:"#64748b",textTransform:"uppercase",letterSpacing:"0.06em"}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {candidates.map(c=>(
              <tr key={c.id} onClick={()=>setSelectedCandidate(c)} style={{borderBottom:"1px solid rgba(255,255,255,0.03)",cursor:"pointer",transition:"background 0.2s"}}
                onMouseEnter={e=>e.currentTarget.style.background="rgba(99,102,241,0.05)"}
                onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                <td style={{padding:"10px 14px",color:"#64748b",fontFamily:"monospace"}}>{c.id}</td>
                <td style={{padding:"10px 14px",fontWeight:600}}>{c.name}</td>
                <td style={{padding:"10px 14px"}}><span style={{padding:"3px 8px",borderRadius:5,fontSize:11,fontWeight:600,background:c.expType==="Genuine"?"rgba(34,197,94,0.12)":c.expType==="Semi Genuine"?"rgba(245,158,11,0.12)":"rgba(239,68,68,0.12)",color:c.expType==="Genuine"?"#22c55e":c.expType==="Semi Genuine"?"#f59e0b":"#ef4444"}}>{c.expType}</span></td>
                <td style={{padding:"10px 14px"}}>{c.yearsExp}</td>
                <td style={{padding:"10px 14px",color:"#94a3b8"}}>{c.source}</td>
                <td style={{padding:"10px 14px",color:"#94a3b8"}}>{c.batch}</td>
                <td style={{padding:"10px 14px"}}><span style={{padding:"3px 8px",borderRadius:5,fontSize:11,fontWeight:600,background:STAGE_BG[c.stage],color:STAGE_COLORS[c.stage]}}>{c.stage}</span></td>
                <td style={{padding:"10px 14px",color:"#94a3b8",fontSize:11,fontFamily:"monospace"}}>{c.submissionDate}</td>
                <td style={{padding:"10px 14px",color:daysSince(c.lastUpdated)>14?"#ef4444":"#94a3b8",fontSize:11,fontFamily:"monospace"}}>{c.lastUpdated}</td>
                <td style={{padding:"10px 14px",fontWeight:700,color:"#818cf8"}}>{calcPriority(c)}</td>
                <td style={{padding:"10px 14px",color:"#94a3b8"}}>~{calcPredDays(c)}d</td>
              </tr>
            ))}
          </tbody>
        </table>
        {candidates.length === 0 && <div style={{padding:40,textAlign:"center",color:"#475569"}}>No candidates match your filters</div>}
      </div>
    </div>
  );
}

function InterviewsView({interviews,candidates,setShowIntForm,intDateFrom,setIntDateFrom,intDateTo,setIntDateTo,totalInterviews}) {
  const [intView,setIntView] = useState("log");
  const setPreset = (key) => {
    const today = new Date();
    const fmt = d => d.toISOString().split("T")[0];
    const start = new Date(today);
    if (key === "today") { setIntDateFrom(fmt(today)); setIntDateTo(fmt(today)); }
    else if (key === "week") { start.setDate(today.getDate()-7); setIntDateFrom(fmt(start)); setIntDateTo(fmt(today)); }
    else if (key === "month") { setIntDateFrom(fmt(new Date(today.setMonth(today.getMonth()-1)))); setIntDateTo(fmt(new Date())); }
    else if (key === "clear") { setIntDateFrom(""); setIntDateTo(""); }
  };
  const hasDateFilter = intDateFrom || intDateTo;

  const roundStats = useMemo(()=>{
    const rs={};
    interviews.forEach(i=>{
      if(!rs[i.round])rs[i.round]={total:0,passed:0,failed:0,scores:[],techScores:[],commScores:[]};
      rs[i.round].total++;
      if(i.status==="Passed")rs[i.round].passed++;
      if(i.status==="Failed")rs[i.round].failed++;
      if(i.score)rs[i.round].scores.push(Number(i.score));
      if(i.techScore)rs[i.round].techScores.push(Number(i.techScore));
      if(i.commScore)rs[i.round].commScores.push(Number(i.commScore));
    });
    return rs;
  },[interviews]);

  const companyStats = useMemo(()=>{
    const cs={};
    interviews.forEach(i=>{
      const co = i.company||"Unknown";
      if(!cs[co])cs[co]={total:0,passed:0,failed:0};
      cs[co].total++;
      if(i.status==="Passed")cs[co].passed++;
      if(i.status==="Failed")cs[co].failed++;
    });
    return Object.entries(cs).sort((a,b)=>b[1].total-a[1].total);
  },[interviews]);

  const avg = arr => arr.length ? (arr.reduce((a,b)=>a+b,0)/arr.length).toFixed(1) : "-";
  const totalPassed = interviews.filter(i=>i.status==="Passed").length;
  const totalFailed = interviews.filter(i=>i.status==="Failed").length;
  const avgScore = avg(interviews.filter(i=>i.score).map(i=>Number(i.score)));

  return (
    <div style={{animation:"fadeIn 0.4s ease"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
        <div style={{display:"flex",gap:4}}>
          {[{k:"log",l:"Interview log"},{k:"analysis",l:"Analysis"}].map(t=>(
            <button key={t.k} onClick={()=>setIntView(t.k)} style={{padding:"8px 16px",borderRadius:8,border:"none",background:intView===t.k?"rgba(99,102,241,0.15)":"transparent",color:intView===t.k?"#818cf8":"#64748b",fontSize:12,fontWeight:600,cursor:"pointer"}}>{t.l}</button>
          ))}
        </div>
        <button onClick={()=>setShowIntForm(true)} style={{padding:"8px 16px",borderRadius:8,border:"none",background:"#6366f1",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer"}}>+ Log interview</button>
      </div>

      {intView==="analysis" && (
        <div>
          <div style={{display:"flex",gap:12,marginBottom:16,flexWrap:"wrap"}}>
            <StatCard label="Total interviews" value={interviews.length} icon="" color="#818cf8"/>
            <StatCard label="Passed" value={totalPassed} sub={`${interviews.length?(totalPassed/interviews.length*100).toFixed(0):0}%`} icon="" color="#22c55e"/>
            <StatCard label="Failed" value={totalFailed} icon="" color="#ef4444"/>
            <StatCard label="Avg score" value={avgScore} sub="/10" icon="" color="#f59e0b"/>
          </div>

          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
            <div style={{background:"#111528",borderRadius:14,border:"1px solid rgba(255,255,255,0.06)",padding:20}}>
              <div style={{fontSize:13,fontWeight:700,marginBottom:14}}>Pass rate by round</div>
              {Object.entries(roundStats).map(([round,s])=>{
                const passedW = s.total ? Math.round((s.passed/s.total)*100) : 0;
                const failedW = s.total ? Math.round((s.failed/s.total)*100) : 0;
                return (
                <div key={round} style={{marginBottom:12}}>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:4}}>
                    <span style={{color:"#94a3b8"}}>{round}</span>
                    <span style={{fontWeight:700,color:s.total>0&&s.passed/s.total>=0.5?"#22c55e":"#ef4444"}}>{s.passed}/{s.total} ({passedW}%)</span>
                  </div>
                  <div style={{height:10,background:"rgba(255,255,255,0.04)",borderRadius:5,overflow:"hidden",display:"flex"}}>
                    <div style={{width:passedW+"%",background:"#22c55e",borderRadius:5,transition:"width 0.6s"}}/>
                    <div style={{width:failedW+"%",background:"#ef4444"}}/>
                  </div>
                </div>
                );
              })}
            </div>

            <div style={{background:"#111528",borderRadius:14,border:"1px solid rgba(255,255,255,0.06)",padding:20}}>
              <div style={{fontSize:13,fontWeight:700,marginBottom:14}}>Avg scores by round</div>
              {Object.entries(roundStats).map(([round,s])=>(
                <div key={round} style={{display:"flex",alignItems:"center",gap:10,marginBottom:10,fontSize:12}}>
                  <div style={{width:140,color:"#94a3b8",fontSize:11}}>{round.replace("Round ","R")}</div>
                  <div style={{display:"flex",gap:12,flex:1}}>
                    <div style={{textAlign:"center"}}><div style={{fontSize:16,fontWeight:700,color:"#818cf8"}}>{avg(s.scores)}</div><div style={{fontSize:9,color:"#475569"}}>Overall</div></div>
                    <div style={{textAlign:"center"}}><div style={{fontSize:16,fontWeight:700,color:"#f59e0b"}}>{avg(s.techScores)}</div><div style={{fontSize:9,color:"#475569"}}>Technical</div></div>
                    <div style={{textAlign:"center"}}><div style={{fontSize:16,fontWeight:700,color:"#22c55e"}}>{avg(s.commScores)}</div><div style={{fontSize:9,color:"#475569"}}>Comm</div></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{background:"#111528",borderRadius:14,border:"1px solid rgba(255,255,255,0.06)",padding:20}}>
            <div style={{fontSize:13,fontWeight:700,marginBottom:14}}>By company / client</div>
            {companyStats.map(([co,s])=>{
              const passedW = s.total ? Math.round((s.passed/s.total)*100) : 0;
              const failedW = s.total ? Math.round((s.failed/s.total)*100) : 0;
              const otherW = s.total ? Math.round(((s.total-s.passed-s.failed)/s.total)*100) : 0;
              return (
              <div key={co} style={{display:"flex",alignItems:"center",gap:12,marginBottom:8}}>
                <div style={{width:160,fontSize:12,fontWeight:600}}>{co}</div>
                <div style={{flex:1,height:16,background:"rgba(255,255,255,0.04)",borderRadius:4,overflow:"hidden",display:"flex"}}>
                  {s.passed>0 ? <div style={{width:passedW+"%",background:"#22c55e",minWidth:8}}/> : null}
                  {s.failed>0 ? <div style={{width:failedW+"%",background:"#ef4444",minWidth:8}}/> : null}
                  {(s.total-s.passed-s.failed)>0 ? <div style={{width:otherW+"%",background:"rgba(255,255,255,0.1)",minWidth:8}}/> : null}
                </div>
                <div style={{width:60,textAlign:"right",fontSize:12,fontWeight:600}}>{s.total} int.</div>
              </div>
              );
            })}
          </div>
        </div>
      )}

      {intView==="log" && <>
      <div style={{background:"#111528",borderRadius:12,border:"1px solid rgba(255,255,255,0.06)",padding:"14px 16px",marginBottom:12}}>
        <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
          <span style={{fontSize:11,fontWeight:700,color:"#94a3b8",textTransform:"uppercase",letterSpacing:"0.06em"}}>Filter by date</span>
          <div style={{display:"flex",alignItems:"center",gap:6}}>
            <span style={{fontSize:11,color:"#64748b"}}>From</span>
            <input type="date" value={intDateFrom} onChange={e=>setIntDateFrom(e.target.value)} style={{padding:"6px 10px",fontSize:12,borderRadius:6,width:150}}/>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:6}}>
            <span style={{fontSize:11,color:"#64748b"}}>To</span>
            <input type="date" value={intDateTo} onChange={e=>setIntDateTo(e.target.value)} style={{padding:"6px 10px",fontSize:12,borderRadius:6,width:150}}/>
          </div>
          <div style={{width:1,height:20,background:"rgba(255,255,255,0.08)",margin:"0 4px"}}/>
          {[{key:"today",label:"Today"},{key:"week",label:"Last 7 days"},{key:"month",label:"Last 30 days"},{key:"clear",label:"Clear"}].map(p=>(
            <button key={p.key} onClick={()=>setPreset(p.key)} style={{padding:"5px 12px",borderRadius:6,border:p.key==="clear"?"1px solid rgba(239,68,68,0.2)":"1px solid rgba(255,255,255,0.08)",background:p.key==="clear"?"transparent":"rgba(255,255,255,0.03)",color:p.key==="clear"?"#ef4444":"#94a3b8",fontSize:11,fontWeight:600,cursor:"pointer",transition:"all 0.15s"}}
              onMouseEnter={e=>{e.currentTarget.style.background=p.key==="clear"?"rgba(239,68,68,0.08)":"rgba(99,102,241,0.1)";e.currentTarget.style.color=p.key==="clear"?"#ef4444":"#818cf8"}}
              onMouseLeave={e=>{e.currentTarget.style.background=p.key==="clear"?"transparent":"rgba(255,255,255,0.03)";e.currentTarget.style.color=p.key==="clear"?"#ef4444":"#94a3b8"}}>
              {p.label}
            </button>
          ))}
          {hasDateFilter && <span style={{fontSize:11,color:"#818cf8",fontWeight:600,marginLeft:8}}>{interviews.length} of {totalInterviews}</span>}
        </div>
      </div>
      <div style={{background:"#111528",borderRadius:14,border:"1px solid rgba(255,255,255,0.06)",overflow:"hidden"}}>
        {interviews.length === 0 ? (
          <div style={{padding:60,textAlign:"center",color:"#475569"}}>
            <div style={{fontSize:32,marginBottom:8}}></div>
            <div style={{fontSize:13}}>No interviews logged yet</div>
            <div style={{fontSize:11,marginTop:4}}>Click "Log interview" to add one</div>
          </div>
        ) : (
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
            <thead><tr style={{borderBottom:"1px solid rgba(255,255,255,0.06)"}}>
              {["ID","Candidate","Round","Date","Company","Status","Score","Feedback"].map(h=>(
                <th key={h} style={{padding:"12px 14px",textAlign:"left",fontSize:11,fontWeight:700,color:"#64748b",textTransform:"uppercase",letterSpacing:"0.06em"}}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {[...interviews].reverse().map(i=>{
                const c = candidates.find(x=>x.id===i.candidateId);
                return (
                  <tr key={i.id} style={{borderBottom:"1px solid rgba(255,255,255,0.03)"}}>
                    <td style={{padding:"10px 14px",color:"#64748b",fontFamily:"monospace"}}>{i.id}</td>
                    <td style={{padding:"10px 14px",fontWeight:600}}>{i.candidateName||c?.name||i.candidateId}</td>
                    <td style={{padding:"10px 14px",color:"#94a3b8"}}>{i.round}</td>
                    <td style={{padding:"10px 14px",color:"#94a3b8"}}>{i.date}</td>
                    <td style={{padding:"10px 14px"}}>{i.company}</td>
                    <td style={{padding:"10px 14px"}}><span style={{padding:"3px 8px",borderRadius:5,fontSize:11,fontWeight:600,background:i.status==="Passed"?"rgba(34,197,94,0.12)":i.status==="Failed"?"rgba(239,68,68,0.12)":"rgba(245,158,11,0.12)",color:i.status==="Passed"?"#22c55e":i.status==="Failed"?"#ef4444":"#f59e0b"}}>{i.status}</span></td>
                    <td style={{padding:"10px 14px",fontWeight:700,color:"#818cf8"}}>{i.score}/10</td>
                    <td style={{padding:"10px 14px",color:"#94a3b8",maxWidth:200,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{i.feedback}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      </>}
    </div>
  );
}

function PriorityView({sorted,setSelectedCandidate}) {
  return (
    <div style={{animation:"fadeIn 0.4s ease"}}>
      <div style={{fontSize:14,fontWeight:700,marginBottom:4}}>Priority ranking  who closes next?</div>
      <div style={{fontSize:11,color:"#64748b",marginBottom:16}}>Active candidates ranked by priority score. Higher score = more likely to close sooner.</div>
      <div style={{display:"flex",flexDirection:"column",gap:8}}>
        {sorted.map((c,i)=>{
          const score = calcPriority(c);
          const pred = calcPredDays(c);
          const maxScore = 95;
          return (
            <div key={c.id} onClick={()=>setSelectedCandidate(c)} style={{display:"flex",alignItems:"center",gap:16,background:"#111528",borderRadius:12,padding:"16px 20px",cursor:"pointer",border:i===0?"1px solid rgba(99,102,241,0.3)":"1px solid rgba(255,255,255,0.04)",transition:"all 0.2s"}}
              onMouseEnter={e=>e.currentTarget.style.borderColor="rgba(99,102,241,0.3)"}
              onMouseLeave={e=>{if(i!==0)e.currentTarget.style.borderColor="rgba(255,255,255,0.04)"}}>
              <div style={{width:36,height:36,borderRadius:10,background:i===0?"#6366f1":i<3?"#1e1b4b":"rgba(255,255,255,0.05)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:800,color:i<3?"#fff":"#64748b",flexShrink:0}}>#{i+1}</div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:14,fontWeight:700}}>{c.name}</div>
                <div style={{fontSize:11,color:"#64748b",marginTop:2}}>{c.expType}  {c.yearsExp}yr  {c.source}  {c.stage}</div>
              </div>
              <div style={{width:200,height:8,background:"rgba(255,255,255,0.04)",borderRadius:4,overflow:"hidden",flexShrink:0}}>
                <div style={{height:"100%",width:`${Math.round((score/maxScore)*100)}%`,background:`linear-gradient(90deg,#6366f1,${score>60?"#22c55e":score>40?"#f59e0b":"#ef4444"})`,borderRadius:4,transition:"width 0.6s ease"}}/>
              </div>
              <div style={{textAlign:"right",flexShrink:0,minWidth:80}}>
                <div style={{fontSize:22,fontWeight:800,color:"#818cf8",letterSpacing:"-0.03em"}}>{score}</div>
                <div style={{fontSize:10,color:"#64748b"}}>~{pred}d to close</div>
              </div>
            </div>
          );
        })}
        {sorted.length===0 && <div style={{textAlign:"center",padding:40,color:"#475569"}}>No active candidates in pipeline</div>}
      </div>
    </div>
  );
}

function AnalyticsView({stats,candidates}) {
  const batchData = {};
  candidates.forEach(c=>{
    if(!batchData[c.batch])batchData[c.batch]={total:0,placed:0,dropped:0,active:0};
    batchData[c.batch].total++;
    if(c.stage==="Placed")batchData[c.batch].placed++;
    else if(c.stage==="Dropped")batchData[c.batch].dropped++;
    else batchData[c.batch].active++;
  });

  const Block = ({title,children}) => (
    <div style={{background:"#111528",borderRadius:14,border:"1px solid rgba(255,255,255,0.06)",padding:20}}>
      <div style={{fontSize:13,fontWeight:700,marginBottom:16}}>{title}</div>
      {children}
    </div>
  );

  const Bar = ({label,value,max,color}) => (
    <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:10}}>
      <div style={{width:120,fontSize:12,color:"#94a3b8"}}>{label}</div>
      <div style={{flex:1,height:20,background:"rgba(255,255,255,0.04)",borderRadius:5,overflow:"hidden"}}>
        <div style={{height:"100%",width:`${max?Math.round((value/max)*100):0}%`,background:color,borderRadius:5,minWidth:value>0?16:0,transition:"width 0.6s ease"}}/>
      </div>
      <div style={{width:30,fontSize:13,fontWeight:700,color,textAlign:"right"}}>{value}</div>
    </div>
  );

  return (
    <div style={{animation:"fadeIn 0.4s ease"}}>
      <div style={{fontSize:14,fontWeight:700,marginBottom:16}}>Analytics</div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <Block title="By experience type">
          <Bar label="Genuine" value={stats.genuine} max={stats.total} color="#22c55e"/>
          <Bar label="Semi Genuine" value={stats.semi} max={stats.total} color="#f59e0b"/>
          <Bar label="Fake" value={stats.fake} max={stats.total} color="#ef4444"/>
        </Block>
        <Block title="By source">
          <Bar label="Training" value={stats.training} max={stats.total} color="#6366f1"/>
          <Bar label="3rd Party" value={stats.thirdParty} max={stats.total} color="#8b5cf6"/>
        </Block>
        <Block title="By batch">
          {Object.entries(batchData).sort((a,b)=>a[0].localeCompare(b[0])).map(([b,d])=>{
            const placedW = d.total ? Math.round((d.placed/d.total)*100) : 0;
            const activeW = d.total ? Math.round((d.active/d.total)*100) : 0;
            const droppedW = d.total ? Math.round((d.dropped/d.total)*100) : 0;
            return (
            <div key={b} style={{display:"flex",alignItems:"center",gap:12,marginBottom:8}}>
              <div style={{width:60,fontSize:12,color:"#94a3b8"}}>Batch {b}</div>
              <div style={{flex:1,display:"flex",height:20,borderRadius:5,overflow:"hidden",background:"rgba(255,255,255,0.04)"}}>
                {d.placed>0 ? <div style={{width:placedW+"%",background:"#22c55e",minWidth:12}}/> : null}
                {d.active>0 ? <div style={{width:activeW+"%",background:"#6366f1",minWidth:12}}/> : null}
                {d.dropped>0 ? <div style={{width:droppedW+"%",background:"#ef4444",minWidth:12}}/> : null}
              </div>
              <div style={{fontSize:12,fontWeight:600,width:24,textAlign:"right"}}>{d.total}</div>
            </div>
            );
          })}
          <div style={{display:"flex",gap:16,marginTop:12,fontSize:11,color:"#64748b"}}>
            <span><span style={{display:"inline-block",width:8,height:8,borderRadius:2,background:"#22c55e",marginRight:4}}/>Placed</span>
            <span><span style={{display:"inline-block",width:8,height:8,borderRadius:2,background:"#6366f1",marginRight:4}}/>Active</span>
            <span><span style={{display:"inline-block",width:8,height:8,borderRadius:2,background:"#ef4444",marginRight:4}}/>Dropped</span>
          </div>
        </Block>
        <Block title="Conversion funnel">
          {STAGES.filter(s=>s!=="Dropped").map((s,i,a)=>{
            const c = candidates.filter(x=>STAGES.indexOf(x.stage)>=STAGES.indexOf(s) && x.stage!=="Dropped").length;
            const pct = stats.total ? Math.round((c/stats.total)*100) : 0;
            return (
              <div key={s} style={{marginBottom:6}}>
                <div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:3}}>
                  <span style={{color:"#94a3b8"}}>{s}</span>
                  <span style={{color:STAGE_COLORS[s],fontWeight:700}}>{c} ({pct}%)</span>
                </div>
                <div style={{height:14,background:"rgba(255,255,255,0.04)",borderRadius:4,overflow:"hidden"}}>
                  <div style={{height:"100%",width:`${pct}%`,background:STAGE_COLORS[s],borderRadius:4,transition:"width 0.6s ease"}}/>
                </div>
              </div>
            );
          })}
        </Block>
      </div>
    </div>
  );
}

function SettingsView({apiUrl,saveApiUrl,syncFromSheets,syncing,lastSync,connectionStatus}) {
  const [urlInput,setUrlInput] = useState(apiUrl);
  const [showGuide,setShowGuide] = useState(false);
  return (
    <div style={{animation:"fadeIn 0.4s ease",maxWidth:720}}>
      <div style={{fontSize:14,fontWeight:700,marginBottom:16}}>Settings  Google Sheets connection</div>

      <div style={{background:"#111528",borderRadius:14,border:"1px solid rgba(255,255,255,0.06)",padding:24,marginBottom:16}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
          <div style={{width:10,height:10,borderRadius:5,background:connectionStatus==="connected"?"#22c55e":connectionStatus==="error"?"#ef4444":"#64748b"}}/>
          <span style={{fontSize:13,fontWeight:600,color:connectionStatus==="connected"?"#22c55e":connectionStatus==="error"?"#ef4444":"#94a3b8"}}>
            {connectionStatus==="connected"?"Connected to Google Sheets":connectionStatus==="error"?"Connection error":"Not connected"}
          </span>
          {lastSync && <span style={{fontSize:11,color:"#475569"}}>Last sync: {lastSync}</span>}
        </div>

        <div style={{fontSize:11,fontWeight:600,color:"#94a3b8",marginBottom:6,textTransform:"uppercase",letterSpacing:"0.06em"}}>Google Apps Script web app URL</div>
        <div style={{display:"flex",gap:8}}>
          <input value={urlInput} onChange={e=>setUrlInput(e.target.value)} placeholder="https://script.google.com/macros/s/AKfyc.../exec" style={{flex:1,padding:"10px 14px",fontSize:13}}/>
          <button onClick={()=>{saveApiUrl(urlInput);}} style={{padding:"10px 20px",borderRadius:8,border:"none",background:"#6366f1",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>Save & connect</button>
        </div>
        {apiUrl && (
          <div style={{display:"flex",gap:8,marginTop:12}}>
            <button onClick={()=>syncFromSheets()} disabled={syncing} style={{padding:"8px 16px",borderRadius:8,border:"1px solid rgba(99,102,241,0.3)",background:"transparent",color:"#818cf8",fontSize:12,fontWeight:600,cursor:"pointer"}}>{syncing?"Syncing...":"Sync now"}</button>
            <button onClick={()=>{saveApiUrl("");setUrlInput("");}} style={{padding:"8px 16px",borderRadius:8,border:"1px solid rgba(239,68,68,0.2)",background:"transparent",color:"#ef4444",fontSize:12,fontWeight:600,cursor:"pointer"}}>Disconnect</button>
          </div>
        )}
      </div>

      <div style={{background:"#111528",borderRadius:14,border:"1px solid rgba(255,255,255,0.06)",padding:24,marginBottom:16}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
          <div style={{fontSize:13,fontWeight:700}}>How to set up</div>
          <button onClick={()=>setShowGuide(!showGuide)} style={{fontSize:11,color:"#818cf8",background:"none",border:"none",cursor:"pointer",fontWeight:600"}}>
            {showGuide ? "Hide" : "Show"} guide
          </button>
        </div>

        {showGuide && <div style={{fontSize:12,color:"#94a3b8",lineHeight:2}}>
          <Step n="1" title="Upload Sheet 1  Candidate Registration" desc="Upload 1_Candidate_Registration.xlsx to Google Drive  Open with Google Sheets. Note the Sheet ID from the URL (between /d/ and /edit)."/>
          <Step n="2" title="Upload Sheet 2  Interview Tracker" desc="Upload 2_Interview_Tracker.xlsx to Google Drive  Open with Google Sheets. Copy the Sheet ID from this URL."/>
          <Step n="3" title="Link the two sheets" desc='In Sheet 1  Config tab  Paste the Interview Sheet ID in cell B1  Put your email in B2.'/>
          <Step n="4" title="Create Google Form for candidate registration" desc='Create a form with: Name, Email, Phone, Source (Training/3rd Party), Referred By, Exp Type (Genuine/Semi Genuine/Fake), Years of Exp, GCP Certifications, Key Skills, Technology, Batch. Link it to Sheet 1.'/>
          <Step n="5" title="(Optional) Create Google Form for interview logging" desc="If you want interviewers to fill a form too, create one and link to Sheet 2. Otherwise, log interviews from this dashboard."/>
          <Step n="6" title="Add the Apps Script to Sheet 1" desc='In Sheet 1  Extensions  Apps Script  Paste the Unified_API.js code  Save.'/>
          <Step n="7" title="Deploy as web app" desc='Deploy  New deployment  Web app  Execute as: Me  Who has access: Anyone  Deploy  Copy the URL.'/>
          <Step n="8" title="Connect this dashboard" desc="Paste the deployed URL above  Click Save & Connect. The dashboard will pull data from both sheets."/>
          <Step n="9" title="Set up form trigger" desc='In Apps Script  Select "setupTriggers"  Run  Authorize. New form submissions will auto-populate Sheet 1.'/>
        </div>}
      </div>

      <div style={{background:"#111528",borderRadius:14,border:"1px solid rgba(255,255,255,0.06)",padding:24}}>
        <div style={{fontSize:13,fontWeight:700,marginBottom:12}}>How data flows</div>
        <div style={{display:"flex",flexDirection:"column",gap:10,fontSize:12}}>
          <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
            <div style={{background:"rgba(139,92,246,0.12)","border":"1px solid rgba(139,92,246,0.3)",borderRadius:8,padding:"8px 14px",color:"#8b5cf6",fontWeight:600,whiteSpace:"nowrap"}}>Google Form</div>
            <span style={{color:"#475569"}}></span>
            <div style={{background:"rgba(99,102,241,0.12)","border":"1px solid rgba(99,102,241,0.3)",borderRadius:8,padding:"8px 14px",color:"#818cf8",fontWeight:600,whiteSpace:"nowrap"}}>Sheet 1: Registration</div>
            <span style={{color:"#475569"}}></span>
            <div style={{background:"rgba(245,158,11,0.12)","border":"1px solid rgba(245,158,11,0.3)",borderRadius:8,padding:"8px 14px",color:"#f59e0b",fontWeight:600,whiteSpace:"nowrap"}}>Apps Script API</div>
            <span style={{color:"#475569"}}></span>
            <div style={{background:"rgba(34,197,94,0.12)","border":"1px solid rgba(34,197,94,0.3)",borderRadius:8,padding:"8px 14px",color:"#22c55e",fontWeight:600,whiteSpace:"nowrap"}}>This dashboard</div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",marginLeft:40}}>
            <div style={{background:"rgba(71,85,105,0.12)","border":"1px solid rgba(71,85,105,0.3)",borderRadius:8,padding:"8px 14px",color:"#94a3b8",fontWeight:600,whiteSpace:"nowrap"}}>Sheet 2: Interviews</div>
            <span style={{color:"#475569"}}> linked via Sheet ID in Config tab</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Step({n,title,desc}) {
  return (
    <div style={{display:"flex",gap:12,marginBottom:12,alignItems:"flex-start"}}>
      <div style={{width:24,height:24,borderRadius:7,background:"rgba(99,102,241,0.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700,color:"#818cf8",flexShrink:0,marginTop:2}}>{n}</div>
      <div><span style={{fontWeight:600,color:"#e2e8f0"}}>{title}</span><br/><span style={{color:"#64748b"}}>{desc}</span></div>
    </div>
  );
}

function Modal({onClose,title,children,width=520}) {
  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.7)",backdropFilter:"blur(8px)",zIndex:200,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div onClick={e=>e.stopPropagation()} style={{background:"#111528",borderRadius:16,border:"1px solid rgba(255,255,255,0.08)",width,maxWidth:"95vw",maxHeight:"85vh",overflow:"auto",animation:"modalIn 0.25s ease"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"18px 24px",borderBottom:"1px solid rgba(255,255,255,0.06)",position:"sticky",top:0,background:"#111528",zIndex:1}}>
          <div style={{fontSize:15,fontWeight:700}}>{title}</div>
          <button onClick={onClose} style={{background:"none",border:"none",color:"#64748b",fontSize:20,cursor:"pointer",width:32,height:32,display:"flex",alignItems:"center",justifyContent:"center",borderRadius:8}} onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,0.05)"} onMouseLeave={e=>e.currentTarget.style.background="none"}></button>
        </div>
        <div style={{padding:24}}>{children}</div>
      </div>
    </div>
  );
}

function FormRow({label,children}) {
  return (
    <div style={{marginBottom:14}}>
      <label style={{fontSize:11,fontWeight:600,color:"#94a3b8",display:"block",marginBottom:5,textTransform:"uppercase",letterSpacing:"0.06em"}}>{label}</label>
      {children}
    </div>
  );
}

function AddCandidateModal({onClose,onAdd}) {
  const [form,setForm] = useState({name:"",email:"",phone:"",source:"Training",referredBy:"",expType:"Genuine",yearsExp:"",certs:"",skills:"",batch:"NA",remarks:""});
  const update = (k,v) => setForm({...form,[k]:v});
  return (
    <Modal onClose={onClose} title="Add new candidate">
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 16px"}}>
        <FormRow label="Name *"><input value={form.name} onChange={e=>update("name",e.target.value)} style={{width:"100%"}} placeholder="Full name"/></FormRow>
        <FormRow label="Email"><input value={form.email} onChange={e=>update("email",e.target.value)} style={{width:"100%"}} placeholder="email@example.com"/></FormRow>
        <FormRow label="Phone"><input value={form.phone} onChange={e=>update("phone",e.target.value)} style={{width:"100%"}} placeholder="+91 ..."/></FormRow>
        <FormRow label="Source"><select value={form.source} onChange={e=>update("source",e.target.value)} style={{width:"100%"}}>{SOURCES.map(s=><option key={s}>{s}</option>)}</select></FormRow>
        <FormRow label="Experience type"><select value={form.expType} onChange={e=>update("expType",e.target.value)} style={{width:"100%"}}>{EXP_TYPES.map(e=><option key={e}>{e}</option>)}</select></FormRow>
        <FormRow label="Years of experience"><input type="number" step="0.1" value={form.yearsExp} onChange={e=>update("yearsExp",e.target.value)} style={{width:"100%"}} placeholder="e.g. 5.5"/></FormRow>
        <FormRow label="Batch"><select value={form.batch} onChange={e=>update("batch",e.target.value)} style={{width:"100%"}}>{BATCHES.map(b=><option key={b}>{b}</option>)}</select></FormRow>
        <FormRow label="Referred by"><input value={form.referredBy} onChange={e=>update("referredBy",e.target.value)} style={{width:"100%"}} placeholder="Name"/></FormRow>
        <FormRow label="GCP certifications"><input value={form.certs} onChange={e=>update("certs",e.target.value)} style={{width:"100%"}} placeholder="PDE, ACE..."/></FormRow>
        <FormRow label="Key skills"><input value={form.skills} onChange={e=>update("skills",e.target.value)} style={{width:"100%"}} placeholder="BigQuery, Dataflow..."/></FormRow>
      </div>
      <FormRow label="Remarks"><textarea value={form.remarks} onChange={e=>update("remarks",e.target.value)} style={{width:"100%",height:60,resize:"vertical"}} placeholder="Any notes..."/></FormRow>
      <div style={{display:"flex",justifyContent:"flex-end",gap:10,marginTop:8}}>
        <button onClick={onClose} style={{padding:"10px 20px",borderRadius:8,border:"1px solid rgba(255,255,255,0.1)",background:"transparent",color:"#94a3b8",fontSize:13,cursor:"pointer"}}>Cancel</button>
        <button onClick={()=>{if(form.name.trim())onAdd({...form,yearsExp:parseFloat(form.yearsExp)||0})}} disabled={!form.name.trim()} style={{padding:"10px 24px",borderRadius:8,border:"none",background:form.name.trim()?"#6366f1":"#1e1b4b",color:"#fff",fontSize:13,fontWeight:700,cursor:form.name.trim()?"pointer":"not-allowed"}}>Add candidate</button>
      </div>
    </Modal>
  );
}

function AddInterviewModal({onClose,onAdd,candidates}) {
  const active = candidates.filter(c=>c.stage!=="Placed"&&c.stage!=="Dropped");
  const [form,setForm] = useState({candidateId:active[0]?.id||"",candidateName:active[0]?.name||"",round:INTERVIEW_ROUNDS[0],date:new Date().toISOString().split("T")[0],time:"10:00",company:"",interviewer:"",type:"Video",duration:"60",status:"Scheduled",score:"5",techScore:"5",commScore:"5",feedback:"",questions:"",nextStep:"Next Round",followUpDate:""});
  const update = (k,v) => {
    const u = {...form,[k]:v};
    if (k==="candidateId") { const c = active.find(x=>x.id===v); if(c) u.candidateName = c.name; }
    setForm(u);
  };
  return (
    <Modal onClose={onClose} title="Log interview" width={600}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 16px"}}>
        <FormRow label="Candidate"><select value={form.candidateId} onChange={e=>update("candidateId",e.target.value)} style={{width:"100%"}}>{active.map(c=><option key={c.id} value={c.id}>{c.name} ({c.id})</option>)}</select></FormRow>
        <FormRow label="Round"><select value={form.round} onChange={e=>update("round",e.target.value)} style={{width:"100%"}}>{INTERVIEW_ROUNDS.map(r=><option key={r}>{r}</option>)}</select></FormRow>
        <FormRow label="Date"><input type="date" value={form.date} onChange={e=>update("date",e.target.value)} style={{width:"100%"}}/></FormRow>
        <FormRow label="Time"><input type="time" value={form.time} onChange={e=>update("time",e.target.value)} style={{width:"100%"}}/></FormRow>
        <FormRow label="Company / Client"><input value={form.company} onChange={e=>update("company",e.target.value)} style={{width:"100%"}} placeholder="Company name"/></FormRow>
        <FormRow label="Interviewer name"><input value={form.interviewer} onChange={e=>update("interviewer",e.target.value)} style={{width:"100%"}} placeholder="Interviewer"/></FormRow>
        <FormRow label="Type"><select value={form.type} onChange={e=>update("type",e.target.value)} style={{width:"100%"}}>{["Phone","Video","In-Person","Coding Test","Assignment","System Design"].map(t=><option key={t}>{t}</option>)}</select></FormRow>
        <FormRow label="Duration (min)"><input type="number" value={form.duration} onChange={e=>update("duration",e.target.value)} style={{width:"100%"}}/></FormRow>
        <FormRow label="Status"><select value={form.status} onChange={e=>update("status",e.target.value)} style={{width:"100%"}}>{["Scheduled","Completed","Passed","Failed","Rescheduled","Cancelled","No Show"].map(s=><option key={s}>{s}</option>)}</select></FormRow>
        <FormRow label="Next step"><select value={form.nextStep} onChange={e=>update("nextStep",e.target.value)} style={{width:"100%"}}>{["Next Round","Offer Discussion","On Hold","Rejected","Client Round","Final Decision","Mock Again"].map(s=><option key={s}>{s}</option>)}</select></FormRow>
      </div>
      <div style={{fontSize:11,fontWeight:600,color:"#94a3b8",marginBottom:8,marginTop:4,textTransform:"uppercase",letterSpacing:"0.06em"}}>Scores (1-10)</div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginBottom:14}}>
        <FormRow label="Overall"><input type="number" min="1" max="10" value={form.score} onChange={e=>update("score",e.target.value)} style={{width:"100%"}}/></FormRow>
        <FormRow label="Technical"><input type="number" min="1" max="10" value={form.techScore} onChange={e=>update("techScore",e.target.value)} style={{width:"100%"}}/></FormRow>
        <FormRow label="Communication"><input type="number" min="1" max="10" value={form.commScore} onChange={e=>update("commScore",e.target.value)} style={{width:"100%"}}/></FormRow>
      </div>
      <FormRow label="Feedback notes"><textarea value={form.feedback} onChange={e=>update("feedback",e.target.value)} style={{width:"100%",height:60,resize:"vertical"}} placeholder="Interview feedback..."/></FormRow>
      <FormRow label="Questions asked"><textarea value={form.questions} onChange={e=>update("questions",e.target.value)} style={{width:"100%",height:50,resize:"vertical"}} placeholder="Key questions..."/></FormRow>
      <FormRow label="Follow-up date"><input type="date" value={form.followUpDate} onChange={e=>update("followUpDate",e.target.value)} style={{width:"100%"}}/></FormRow>
      <div style={{display:"flex",justifyContent:"flex-end",gap:10,marginTop:8}}>
        <button onClick={onClose} style={{padding:"10px 20px",borderRadius:8,border:"1px solid rgba(255,255,255,0.1)",background:"transparent",color:"#94a3b8",fontSize:13,cursor:"pointer"}}>Cancel</button>
        <button onClick={()=>onAdd(form)} style={{padding:"10px 24px",borderRadius:8,border:"none",background:"#6366f1",color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer"}}>Log interview</button>
      </div>
    </Modal>
  );
}

function CandidateDetailModal({candidate:c,onClose,updateStage,updateCandidate,deleteCandidate,interviews,setShowIntForm}) {
  const score = calcPriority(c);
  const pred = calcPredDays(c);
  const days = daysSince(c.submissionDate);
  const [editing,setEditing] = useState(false);
  const [editForm,setEditForm] = useState({});
  const [confirmDelete,setConfirmDelete] = useState(false);

  const startEdit = () => { setEditForm({email:c.email,phone:c.phone,skills:c.skills,certs:c.certs,remarks:c.remarks,referredBy:c.referredBy}); setEditing(true); };

  return (
    <Modal onClose={onClose} title={c.name} width={600}>
      <div style={{display:"flex",gap:16,marginBottom:20,flexWrap:"wrap"}}>
        <div style={{flex:1,minWidth:200}}>
          <div style={{display:"flex",gap:8,marginBottom:12,flexWrap:"wrap"}}>
            <span style={{padding:"4px 10px",borderRadius:6,fontSize:11,fontWeight:700,background:STAGE_BG[c.stage],color:STAGE_COLORS[c.stage]}}>{c.stage}</span>
            <span style={{padding:"4px 10px",borderRadius:6,fontSize:11,fontWeight:600,background:c.expType==="Genuine"?"rgba(34,197,94,0.12)":c.expType==="Semi Genuine"?"rgba(245,158,11,0.12)":"rgba(239,68,68,0.12)",color:c.expType==="Genuine"?"#22c55e":c.expType==="Semi Genuine"?"#f59e0b":"#ef4444"}}>{c.expType}</span>
            <span style={{padding:"4px 10px",borderRadius:6,fontSize:11,background:"rgba(255,255,255,0.06)",color:"#94a3b8"}}>{c.source}</span>
            {c.batch!=="NA"&&<span style={{padding:"4px 10px",borderRadius:6,fontSize:11,background:"rgba(99,102,241,0.1)",color:"#818cf8"}}>Batch {c.batch}</span>}
          </div>
          <div style={{fontSize:12,color:"#64748b",lineHeight:1.8}}>
            <div><span style={{color:"#94a3b8",fontWeight:600"}}>ID:</span> {c.id}</div>
            <div><span style={{color:"#94a3b8",fontWeight:600"}}>Experience:</span> {c.yearsExp} years</div>
            {c.email && <div><span style={{color:"#94a3b8",fontWeight:600"}}>Email:</span> {c.email}</div>}
            {c.phone && <div><span style={{color:"#94a3b8",fontWeight:600"}}>Phone:</span> {c.phone}</div>}
            {c.skills && <div><span style={{color:"#94a3b8",fontWeight:600"}}>Skills:</span> {c.skills}</div>}
            {c.certs && <div><span style={{color:"#94a3b8",fontWeight:600"}}>Certs:</span> {c.certs}</div>}
            {c.referredBy && <div><span style={{color:"#94a3b8",fontWeight:600"}}>Referred by:</span> {c.referredBy}</div>}
            <div><span style={{color:"#94a3b8",fontWeight:600"}}>Submitted:</span> {c.submissionDate}</div>
            <div><span style={{color:"#94a3b8",fontWeight:600"}}>Last updated:</span> {c.lastUpdated}</div>
            {c.remarks && <div><span style={{color:"#94a3b8",fontWeight:600"}}>Remarks:</span> {c.remarks}</div>}
          </div>
        </div>
        <div style={{width:160,textAlign:"center"}}>
          <div style={{background:"rgba(99,102,241,0.08)",borderRadius:14,padding:20}}>
            <div style={{fontSize:36,fontWeight:800,color:"#818cf8",letterSpacing:"-0.04em"}}>{score}</div>
            <div style={{fontSize:10,color:"#64748b",fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",marginTop:2}}>Priority score</div>
          </div>
          <div style={{marginTop:8,background:"rgba(255,255,255,0.04)",borderRadius:10,padding:12}}>
            <div style={{fontSize:18,fontWeight:700,color:"#f59e0b"}}>~{pred}d</div>
            <div style={{fontSize:10,color:"#64748b"}}>predicted close</div>
          </div>
          <div style={{marginTop:8,background:"rgba(255,255,255,0.04)",borderRadius:10,padding:12}}>
            <div style={{fontSize:18,fontWeight:700,color:days>30?"#ef4444":"#22c55e"}}>{days}d</div>
            <div style={{fontSize:10,color:"#64748b"}}>in pipeline</div>
          </div>
        </div>
      </div>

      {c.stage !== "Placed" && c.stage !== "Dropped" && (
        <div style={{marginBottom:20}}>
          <div style={{fontSize:11,fontWeight:600,color:"#94a3b8",marginBottom:8,textTransform:"uppercase",letterSpacing:"0.06em"}}>Move to stage</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {STAGES.map(s=>(
              <button key={s} onClick={()=>updateStage(c.id,s)} disabled={s===c.stage} style={{padding:"6px 12px",borderRadius:6,border:s===c.stage?"1px solid "+STAGE_COLORS[s]:"1px solid rgba(255,255,255,0.06)",background:s===c.stage?STAGE_BG[s]:"transparent",color:s===c.stage?STAGE_COLORS[s]:"#64748b",fontSize:11,fontWeight:600,cursor:s===c.stage?"default":"pointer",transition:"all 0.2s"}}>
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {editing ? (
        <div style={{background:"rgba(99,102,241,0.05)",borderRadius:12,padding:16,marginBottom:16}}>
          <div style={{fontSize:12,fontWeight:700,marginBottom:12}}>Edit details</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 12px"}}>
            <FormRow label="Email"><input value={editForm.email} onChange={e=>setEditForm({...editForm,email:e.target.value})} style={{width:"100%"}}/></FormRow>
            <FormRow label="Phone"><input value={editForm.phone} onChange={e=>setEditForm({...editForm,phone:e.target.value})} style={{width:"100%"}}/></FormRow>
            <FormRow label="Skills"><input value={editForm.skills} onChange={e=>setEditForm({...editForm,skills:e.target.value})} style={{width:"100%"}}/></FormRow>
            <FormRow label="Certs"><input value={editForm.certs} onChange={e=>setEditForm({...editForm,certs:e.target.value})} style={{width:"100%"}}/></FormRow>
          </div>
          <FormRow label="Remarks"><textarea value={editForm.remarks} onChange={e=>setEditForm({...editForm,remarks:e.target.value})} style={{width:"100%",height:50,resize:"vertical"}}/></FormRow>
          <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}>
            <button onClick={()=>setEditing(false)} style={{padding:"6px 14px",borderRadius:6,border:"1px solid rgba(255,255,255,0.1)",background:"transparent",color:"#94a3b8",fontSize:12,cursor:"pointer"}}>Cancel</button>
            <button onClick={()=>{updateCandidate(c.id,editForm);setEditing(false)}} style={{padding:"6px 14px",borderRadius:6,border:"none",background:"#6366f1",color:"#fff",fontSize:12,fontWeight:600,cursor:"pointer"}}>Save</button>
          </div>
        </div>
      ) : null}

      {interviews.length > 0 && (
        <div style={{marginBottom:16}}>
          <div style={{fontSize:11,fontWeight:600,color:"#94a3b8",marginBottom:8,textTransform:"uppercase",letterSpacing:"0.06em"}}>Interview history ({interviews.length})</div>
          {interviews.map(i=>(
            <div key={i.id} style={{background:"rgba(255,255,255,0.03)",borderRadius:8,padding:"10px 14px",marginBottom:6,fontSize:12}}>
              <div style={{display:"flex",justifyContent:"space-between"}}>
                <span style={{fontWeight:600}}>{i.round}</span>
                <span style={{color:i.status==="Passed"?"#22c55e":i.status==="Failed"?"#ef4444":"#f59e0b",fontWeight:600}}>{i.status}</span>
              </div>
              <div style={{color:"#64748b",marginTop:4}}>{i.date}  {i.company}  Score: {i.score}/10</div>
              {i.feedback && <div style={{color:"#94a3b8",marginTop:4}}>{i.feedback}</div>}
            </div>
          ))}
        </div>
      )}

      <div style={{display:"flex",gap:8,justifyContent:"space-between",borderTop:"1px solid rgba(255,255,255,0.06)",paddingTop:16}}>
        <div style={{display:"flex",gap:8}}>
          {!editing && <button onClick={startEdit} style={{padding:"8px 16px",borderRadius:8,border:"1px solid rgba(255,255,255,0.1)",background:"transparent",color:"#94a3b8",fontSize:12,cursor:"pointer",fontWeight:600}}>Edit details</button>}
          <button onClick={()=>{setShowIntForm(true)}} style={{padding:"8px 16px",borderRadius:8,border:"1px solid rgba(99,102,241,0.3)",background:"transparent",color:"#818cf8",fontSize:12,cursor:"pointer",fontWeight:600}}>Log interview</button>
        </div>
        {!confirmDelete ? (
          <button onClick={()=>setConfirmDelete(true)} style={{padding:"8px 16px",borderRadius:8,border:"1px solid rgba(239,68,68,0.2)",background:"transparent",color:"#ef4444",fontSize:12,cursor:"pointer",fontWeight:600}}>Delete</button>
        ) : (
          <div style={{display:"flex",gap:6,alignItems:"center"}}>
            <span style={{fontSize:11,color:"#ef4444"}}>Confirm?</span>
            <button onClick={()=>deleteCandidate(c.id)} style={{padding:"6px 12px",borderRadius:6,border:"none",background:"#ef4444",color:"#fff",fontSize:11,fontWeight:700,cursor:"pointer"}}>Yes, delete</button>
            <button onClick={()=>setConfirmDelete(false)} style={{padding:"6px 12px",borderRadius:6,border:"1px solid rgba(255,255,255,0.1)",background:"transparent",color:"#94a3b8",fontSize:11,cursor:"pointer"}}>No</button>
          </div>
        )}
      </div>
    </Modal>
  );
}

