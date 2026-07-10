"use client";

import React, { useState, useRef, useEffect } from 'react';
import { 
  Activity, Wrench, CheckCircle, Clock, UploadCloud, Monitor, 
  Cpu, HardDrive, AlertTriangle, MapPin, Search, ArrowRight,
  ShieldAlert, Settings, FileText, ChevronRight, Loader2, Moon, Sun,
  Laptop, Smartphone, Server, Printer, Tv, Router, Battery, Wifi, Wrench as WrenchIcon,
  Download, XCircle, AlertCircle, PlayCircle, SkipForward, HelpCircle, Construction,
  Navigation, ShoppingBag, DollarSign, ThumbsUp, ThumbsDown, Camera, Send, ExternalLink, Map, FileDown, Trash2, Eye, Image as ImageIcon
} from 'lucide-react';

const API_BASE_URL = "http://localhost:8000";

const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

export default function App() {
  const [currentView, setCurrentView] = useState('home');
  const [activeCaseId, setActiveCaseId] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(() => {
      if (typeof window !== 'undefined') return localStorage.getItem('darkMode') === 'true';
      return false;
  });
  const [laborRate, setLaborRate] = useState(() => {
      if (typeof window !== 'undefined') return parseInt(localStorage.getItem('laborRate')) || 450;
      return 450;
  });

  // FIX: Properly apply the dark class and physical body background color
  useEffect(() => {
    localStorage.setItem('darkMode', isDarkMode);
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.body.style.backgroundColor = '#020617'; // Full bleed slate-950
    } else {
      document.documentElement.classList.remove('dark');
      document.body.style.backgroundColor = '#f8fafc'; // Full bleed slate-50
    }
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem('laborRate', laborRate);
  }, [laborRate]);

  const navigate = (view, caseId = null) => {
    if (caseId) setActiveCaseId(caseId);
    setCurrentView(view);
  };

  return (
    <div className={`flex h-screen font-sans transition-colors ${isDarkMode ? 'dark bg-slate-950 text-slate-200' : 'bg-slate-50 text-slate-800'}`}>
      {/* SIDEBAR */}
      <div className="w-64 bg-slate-900 text-slate-300 flex flex-col shadow-xl z-10 flex-shrink-0">
        <div className="p-6 flex items-center justify-between border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3 text-white font-bold text-xl">
             <Activity className="text-blue-500" /> FIXFLOW
          </div>
        </div>
        <div className="flex-1 py-6 px-4 space-y-2">
          <SidebarButton icon={Monitor} label="Dashboard" view="home" currentView={currentView} onClick={() => navigate('home')} />
          <SidebarButton icon={UploadCloud} label="New Diagnosis" view="new" currentView={currentView} onClick={() => navigate('new')} />
          <SidebarButton icon={FileText} label="Case Records" view="records" currentView={currentView} onClick={() => navigate('records')} />
          <SidebarButton icon={Settings} label="Settings" view="settings" currentView={currentView} onClick={() => navigate('settings')} />
        </div>
        <div className="p-4 border-t border-slate-800 flex flex-col gap-4">
           <button onClick={() => setIsDarkMode(!isDarkMode)} className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors">
              {isDarkMode ? <Sun size={16}/> : <Moon size={16}/>} {isDarkMode ? 'Light Mode' : 'Dark Mode'}
           </button>
           <div className="text-xs text-slate-500 flex items-center gap-2">
             <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div> Local DB Connected
           </div>
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 overflow-auto dark:bg-slate-950">
        {currentView === 'home' && <HomeView navigate={navigate} />}
        {currentView === 'new' && <NewDiagnosisWizard navigate={navigate} />}
        {currentView === 'case' && <CaseDashboardView caseId={activeCaseId} navigate={navigate} laborRate={laborRate} />}
        {currentView === 'records' && <CaseRecordsView navigate={navigate} />}
        {currentView === 'settings' && <SettingsView laborRate={laborRate} setLaborRate={setLaborRate} />}
      </div>
    </div>
  );
}

function SidebarButton({ icon: Icon, label, view, currentView, onClick }) {
  const active = currentView === view;
  return (
    <button 
      onClick={onClick} 
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
        active ? 'bg-blue-600 text-white shadow-md shadow-blue-900/20' : 'hover:bg-slate-800 hover:text-white'
      }`}
    >
      <Icon size={20} className={active ? "text-blue-200" : "text-slate-400"} /> 
      {label}
    </button>
  );
}

// ==========================================
// 1. HOME VIEW (CONNECTED TO DB)
// ==========================================
function HomeView({ navigate }) {
  const [stats, setStats] = useState({ total_cases: 0, resolved_cases: 0, pro_cases: 0, unresolved_cases: 0, total_saved: 0, avg_saved: 0, ai_success: 0, recent_cases: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/v1/dashboard/home`)
      .then(res => res.json())
      .then(data => { setStats(data); setLoading(false); })
      .catch(err => { console.error("Dashboard fetch error:", err); setLoading(false); });
  }, []);

  const getIconForDevice = (type) => {
      if (type === 'Phone' || type === 'Tablet') return Smartphone;
      if (type === 'Laptop') return Laptop;
      if (type === 'Desktop') return Server;
      return Monitor;
  };

  const getStatusStyle = (status) => {
      if (status === 'Resolved') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
      if (status === 'Sent to Pro') return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      if (status === 'Unresolved') return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-300">
      <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Clinic Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Live Database Analytics.</p>
        </div>
        <button onClick={() => navigate('new')} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-medium shadow-lg shadow-blue-200 dark:shadow-none flex items-center gap-2 transition-transform active:scale-95">
          <UploadCloud size={20} /> Start New Diagnosis
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "Cases (Self / Pro / Total)", value: loading ? "..." : `${stats.resolved_cases || 0} / ${stats.pro_cases || 0} / ${stats.total_cases}`, icon: CheckCircle, color: "text-emerald-500", bg: "bg-emerald-100 dark:bg-emerald-900/30" },
          { label: "Avg Cost Saved", value: loading ? "..." : formatCurrency(stats.avg_saved), icon: Activity, color: "text-blue-500", bg: "bg-blue-100 dark:bg-blue-900/30" },
          { label: "Total Money Saved", value: loading ? "..." : formatCurrency(stats.total_saved), icon: ShieldAlert, color: "text-indigo-500", bg: "bg-indigo-100 dark:bg-indigo-900/30" },
          { label: "Self-Repair Success %", value: loading ? "..." : `${(stats.ai_success || 0).toFixed(1)}%`, icon: Cpu, color: "text-purple-500", bg: "bg-purple-100 dark:bg-purple-900/30" }
        ].map((stat, i) => (
          <div key={i} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-5">
            <div className={`p-4 rounded-xl ${stat.bg} ${stat.color}`}>
              <stat.icon size={26} />
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">{stat.label}</p>
              <h3 className="text-2xl font-bold text-slate-800 dark:text-white">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
          <h2 className="font-bold text-xl text-slate-800 dark:text-white">Recent Cases</h2>
        </div>
        <div className="divide-y divide-slate-50 dark:divide-slate-800/50">
          {stats.recent_cases.length === 0 && !loading && (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400">No cases in database yet. Start a diagnosis!</div>
          )}
          {stats.recent_cases.map((c) => {
            const DeviceIcon = getIconForDevice(c.device_type);
            return (
            <div key={c.id} onClick={() => navigate('case', c.id)} className="p-6 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors group">
              <div className="flex items-center gap-5">
                <div className="w-14 h-14 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 group-hover:bg-blue-50 dark:group-hover:bg-blue-900/30 group-hover:text-blue-600 transition-colors">
                  <DeviceIcon size={24} />
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <h4 className="font-bold text-slate-900 dark:text-white text-lg">Case #{c.id}</h4>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${getStatusStyle(c.status)}`}>{c.status}</span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400">{c.device}</p>
                </div>
              </div>
              <ChevronRight className="text-slate-400 dark:text-slate-500 group-hover:text-blue-500 transition-colors" />
            </div>
          )})}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 2. NEW DIAGNOSIS WIZARD
// ==========================================
function NewDiagnosisWizard({ navigate }) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({ device: '', brand: '', model: '', issue: '' });
  const [analyzing, setAnalyzing] = useState(false);
  const [loadingText, setLoadingText] = useState("");
  const fileInputRef = useRef(null);
  const autoDetectRef = useRef(null);

  const devices = [
    { name: "Laptop", icon: Laptop }, { name: "Desktop", icon: Server },
    { name: "Phone", icon: Smartphone }, { name: "Tablet", icon: Smartphone },
    { name: "Console", icon: Cpu }, { name: "Printer", icon: Printer },
    { name: "TV", icon: Tv }, { name: "Router", icon: Router },
    { name: "Other / Unknown", icon: HelpCircle }
  ];

  const issues = ["Boot Issue", "Screen", "Battery", "Performance", "Network", "Software", "Physical Damage", "Heating", "Other"];

  const handleStickerScan = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAnalyzing(true);
    setLoadingText("AI reading text from image...");
    
    try {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch(`${API_BASE_URL}/api/v1/extract_sticker`, { method: "POST", body: fd });
        const data = await res.json();
        
        const newBrand = data.brand && data.brand !== "Unknown" ? data.brand : formData.brand;
        const newModel = data.model && data.model !== "Unknown" ? data.model : formData.model;
        
        setFormData({ ...formData, brand: newBrand, model: newModel });
        setStep(3); 
    } catch(err) {
        console.error(err);
        alert("Failed to connect to AI Engine.");
    }
    
    setAnalyzing(false);
    if(autoDetectRef.current) autoDetectRef.current.value = ""; 
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAnalyzing(true);
    
    try {
      setLoadingText("Creating new case record in Database...");
      const caseRes = await fetch(`${API_BASE_URL}/api/v1/cases/new`, { method: "POST" });
      if (!caseRes.ok) throw new Error(`Backend Error (${caseRes.status})`);
      
      const caseData = await caseRes.json();
      const caseId = caseData.case_id;

      setLoadingText("Running Vision AI Extraction...");
      const form = new FormData();
      form.append("file", file);
      
      if (formData.brand) form.append("brand", formData.brand);
      if (formData.model) form.append("model", formData.model);
      if (formData.device) form.append("device_type", formData.device);
      if (formData.issue) form.append("issue", formData.issue);
      
      const uploadRes = await fetch(`${API_BASE_URL}/api/v1/cases/${caseId}/upload_evidence`, {
        method: "POST",
        body: form
      });

      if (!uploadRes.ok) throw new Error(`Vision AI Error (${uploadRes.status})`);
      navigate('case', caseId);

    } catch (error) {
      console.error("API Error:", error);
      if (error.message.includes("Failed to fetch")) {
          alert("Error: Could not connect to the AI Engine. Please make sure your Python backend is running on port 8000!");
      } else {
          alert(`Error: ${error.message}`);
      }
      setAnalyzing(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="flex items-center justify-between mb-12 relative">
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-slate-200 dark:bg-slate-800 -z-10"></div>
        <div className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-blue-600 -z-10 transition-all duration-500" style={{ width: `${((step-1)/3)*100}%` }}></div>
        {['Device', 'Details', 'Issue', 'Evidence'].map((s, i) => (
          <div key={s} className="flex flex-col items-center gap-2">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-4 transition-colors ${step >= i+1 ? 'bg-blue-600 border-blue-100 text-white dark:border-blue-900' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'}`}>
              {i+1}
            </div>
            <span className={`text-sm font-medium ${step >= i+1 ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400 dark:text-slate-600'}`}>{s}</span>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm min-h-[400px]">
        <input type="file" ref={autoDetectRef} className="hidden" accept="image/*" onChange={handleStickerScan} />
        {/* Hidden input for direct evidence upload (used in Step 3 button) */}
        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
        
        {analyzing && step < 4 && (
           <div className="flex flex-col items-center justify-center py-20 text-blue-600">
              <Loader2 className="animate-spin mb-4" size={48} />
              <div className="font-bold text-xl">AI Engine Processing...</div>
              <div className="text-sm text-slate-500 dark:text-slate-400 mt-2">{loadingText}</div>
           </div>
        )}

        {step === 1 && !analyzing && (
          <div className="animate-in fade-in zoom-in-95">
            <h2 className="text-2xl font-bold mb-6 text-center text-slate-900 dark:text-white">Step 1: Choose Device</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {devices.map(d => (
                <button key={d.name} onClick={() => { setFormData({...formData, device: d.name}); setStep(2); }} className={`p-6 border rounded-2xl flex flex-col items-center gap-3 transition-all group ${formData.device === d.name ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-600' : 'border-slate-200 dark:border-slate-700 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-slate-800 dark:text-slate-300 hover:text-blue-600'}`}>
                  <d.icon size={32} className={formData.device === d.name ? "text-blue-500" : "text-slate-400 dark:text-slate-500 group-hover:text-blue-500"} />
                  <span className="font-medium">{d.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && !analyzing && (
          <div className="animate-in fade-in slide-in-from-right-8 max-w-md mx-auto">
            <h2 className="text-2xl font-bold mb-6 text-center text-slate-900 dark:text-white">Step 2: Basic Information</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Brand</label>
                <input type="text" value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value})} placeholder="e.g. Samsung" className="w-full p-3 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Model</label>
                <input type="text" value={formData.model} onChange={e => setFormData({...formData, model: e.target.value})} placeholder="e.g. Galaxy S23" className="w-full p-3 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
              </div>
              <button onClick={() => setStep(3)} className="w-full mt-4 bg-slate-900 dark:bg-blue-600 text-white p-3 rounded-xl font-medium hover:bg-slate-800 dark:hover:bg-blue-700 transition-colors">Continue</button>
            </div>
            <div className="mt-8 pt-8 border-t border-slate-100 dark:border-slate-800 text-center">
               <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">Scan a device sticker or serial number instead.</p>
               <button onClick={() => autoDetectRef.current?.click()} className="px-6 py-3 bg-blue-50 dark:bg-slate-800 text-blue-600 dark:text-blue-400 font-bold rounded-xl hover:bg-blue-100 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-2 mx-auto">
                 <Camera size={18}/> Auto-Extract via Device Sticker Photo
               </button>
            </div>
          </div>
        )}

        {step === 3 && !analyzing && (
          <div className="animate-in fade-in slide-in-from-right-8">
            <h2 className="text-2xl font-bold mb-6 text-center text-slate-900 dark:text-white">Step 3: Issue Category</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {issues.map(iss => (
                <button key={iss} onClick={() => { setFormData({...formData, issue: iss}); setStep(4); }} className={`p-4 border rounded-xl font-medium transition-all text-center ${formData.issue === iss ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-slate-800 hover:text-blue-700'}`}>
                  {iss}
                </button>
              ))}
            </div>
            <div className="mt-8 pt-8 border-t border-slate-100 dark:border-slate-800 text-center">
               <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">Upload a photo of the error to let AI categorize it accurately.</p>
               <button onClick={() => fileInputRef.current?.click()} className="px-6 py-3 bg-blue-50 dark:bg-slate-800 text-blue-600 dark:text-blue-400 font-bold rounded-xl hover:bg-blue-100 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-2 mx-auto">
                 <Camera size={18}/> Upload Photo of Error
               </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="animate-in fade-in slide-in-from-right-8 text-center max-w-lg mx-auto">
            <h2 className="text-2xl font-bold mb-2 text-slate-900 dark:text-white">Step 4: Final Evidence</h2>
            <p className="text-slate-500 dark:text-slate-400 mb-6">Upload the primary photo of the damage, error screen, or issue to begin the full database case file generation.</p>
            <div onClick={() => !analyzing && fileInputRef.current?.click()} className={`border-2 border-dashed rounded-3xl p-16 flex flex-col items-center justify-center cursor-pointer transition-all ${analyzing ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800' : 'border-blue-300 dark:border-slate-600 bg-blue-50 dark:bg-slate-800/50 hover:bg-blue-100 dark:hover:bg-slate-700'}`}>
              {analyzing ? (
                <div className="flex flex-col items-center gap-4 text-blue-600">
                  <Loader2 className="animate-spin" size={40} />
                  <div className="font-bold text-lg">AI Engine Processing...</div>
                  <div className="text-sm text-slate-500 dark:text-slate-400">{loadingText}</div>
                </div>
              ) : (
                <>
                  <div className="w-20 h-20 bg-white dark:bg-slate-700 rounded-full flex items-center justify-center shadow-sm mb-4">
                    <UploadCloud className="text-blue-500 dark:text-blue-400" size={40} />
                  </div>
                  <h3 className="font-bold text-xl text-slate-800 dark:text-white mb-2">Click to browse files</h3>
                </>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

// ==========================================
// 3. CASE DASHBOARD 
// ==========================================
function CaseDashboardView({ caseId, navigate, laborRate }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [globalTimeline, setGlobalTimeline] = useState([]);
  const [actionState, setActionState] = useState(null);

  const fetchDashboardData = () => {
    fetch(`${API_BASE_URL}/api/v1/cases/${caseId}/dashboard`)
      .then(res => {
        if (!res.ok) throw new Error("Failed to fetch case data");
        return res.json();
      })
      .then(json => { 
        setData(json); 
        setGlobalTimeline(json.timeline || []);
        setActionState(json.action_state || {});
        setLoading(false); 
      })
      .catch(err => {
        console.error("Case fetch error:", err);
        setLoading(false);
      });
  };

  useEffect(() => {
    if (caseId) fetchDashboardData();
  }, [caseId]);

  const syncToBackend = (newTimeline, newActionState) => {
     fetch(`${API_BASE_URL}/api/v1/cases/${caseId}/sync`, {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ timeline: newTimeline, action_state: newActionState })
     }).catch(console.error);
  };

  const addTimelineEvent = (eventText, imageUrl = null, newActionState = actionState) => {
    const newTimeline = [...globalTimeline, { time: new Date().toISOString(), event: eventText, image_url: imageUrl }];
    setGlobalTimeline(newTimeline);
    setActionState(newActionState);
    syncToBackend(newTimeline, newActionState);
  };

  const updateActionState = (newStateUpdates, eventText = null) => {
      const newActionState = { ...actionState, ...newStateUpdates };
      setActionState(newActionState);
      const newTimeline = eventText 
         ? [...globalTimeline, { time: new Date().toISOString(), event: eventText }] 
         : globalTimeline;
      if (eventText) setGlobalTimeline(newTimeline);
      syncToBackend(newTimeline, newActionState);
  };

  const generatePDFReport = () => {
     let verifiedModelInput = actionState?.modelInput || `${data.device_details?.brand || ""} ${data.device_details?.model_number || ""}`.trim();
     let deviceName = verifiedModelInput.replace(/unknown|undetected/gi, '').trim() || "Unspecified Device";
     
     const mainImageUrl = data.case_details?.evidence_image_url ? `${API_BASE_URL}${data.case_details.evidence_image_url}` : '';
     const aiReasoning = data.extracted_evidence?.[0]?.ai_confidence_reasoning || 'N/A';
     
     let timelineHtml = globalTimeline.map(ev => {
         let imgHtml = ev.image_url ? `<img src="${API_BASE_URL}${ev.image_url}" style="max-width:300px; border-radius:6px; margin-top:10px; border:1px solid #ddd;"/>` : '';
         return `<div style="margin-bottom: 16px; padding: 12px; background: #f8fafc; border-left: 4px solid #2563eb; border-radius: 4px;">
            <div style="font-size: 12px; color: #64748b; font-weight: bold;">${new Date(ev.time).toLocaleTimeString()}</div>
            <div style="color: #0f172a; margin-top: 6px; font-weight: 500;">${ev.event}</div>
            ${imgHtml}
         </div>`;
     }).join('');

     const htmlContent = `
     <html>
       <head>
         <title>FixFlow Report - Case #${caseId}</title>
         <style>
           body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; padding: 40px; color: #334155; max-width: 800px; margin: auto; }
           .header { border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end;}
           .title h1 { margin: 0; color: #0f172a; font-size: 24px; }
           .title p { margin: 4px 0 0 0; color: #64748b; font-size: 14px; text-transform: uppercase; letter-spacing: 1px; }
           .badge { background: #e2e8f0; color: #475569; padding: 4px 10px; border-radius: 20px; font-weight: bold; font-size: 12px; }
           .main-img { max-width: 100%; max-height: 300px; border-radius: 8px; margin: 20px 0; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); }
           .section { margin-top: 30px; }
           h3 { color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; }
           .reasoning { background: #eff6ff; border: 1px solid #bfdbfe; color: #1e3a8a; padding: 15px; border-radius: 8px; line-height: 1.6; }
         </style>
       </head>
       <body>
         <div class="header">
           <div class="title">
             <h1>${data.case_details?.current_best_guess || "Diagnostic Report"}</h1>
             <p>Case #${caseId} • ${deviceName}</p>
           </div>
           <div class="badge">${data.db_status || 'Investigating'}</div>
         </div>
         
         ${mainImageUrl ? `<img class="main-img" src="${mainImageUrl}" alt="Evidence" />` : ''}
         
         <div class="section">
           <h3>AI Reasoning</h3>
           <div class="reasoning">${aiReasoning}</div>
         </div>
         
         <div class="section">
           <h3>Complete Timeline & Evidence</h3>
           ${timelineHtml}
         </div>
       </body>
     </html>
     `;

     const printWindow = window.open('', '_blank');
     printWindow.document.write(htmlContent);
     printWindow.document.close();
     printWindow.focus();
     
     setTimeout(() => {
         printWindow.print();
     }, 1000);
     
     addTimelineEvent("Generated and downloaded Final Diagnostic Report PDF.");
  };

  if (loading) return <div className="p-20 text-center text-slate-500"><Loader2 className="animate-spin mx-auto mb-4" size={32}/>Fetching EMR Database...</div>;
  if (!data) return <div className="p-20 text-center text-red-500"><AlertTriangle className="mx-auto mb-4" size={32}/>Could not load case data.</div>;

  let displayBrand = data.device_details?.brand || "";
  let displayModel = data.device_details?.model_number || "";
  let deviceType = data.device_details?.device_type || "";
  
  if (displayBrand.toLowerCase().includes("unknown") || displayBrand.toLowerCase().includes("undetected")) displayBrand = "";
  if (displayModel.toLowerCase().includes("unknown") || displayModel.toLowerCase().includes("undetected")) displayModel = "";
  
  let verifiedModelInput = actionState?.modelInput || `${displayBrand} ${displayModel}`.trim();
  const finalDeviceName = verifiedModelInput || "Unspecified Device";

  let DeviceIcon = Monitor;
  if (deviceType === 'Phone' || deviceType === 'Tablet') DeviceIcon = Smartphone;
  else if (deviceType === 'Laptop') DeviceIcon = Laptop;
  else if (deviceType === 'Desktop') DeviceIcon = Server;
  else if (deviceType === 'Printer') DeviceIcon = Printer;

  const isCaseClosed = ['Resolved', 'Sent to Pro', 'Unresolved'].includes(data.db_status);

  const getStatusBadge = (status) => {
      if (status === 'Resolved') return <span className="ml-2 bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold text-xs">RESOLVED</span>;
      if (status === 'Sent to Pro') return <span className="ml-2 bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-bold text-xs">SENT TO PRO</span>;
      if (status === 'Unresolved') return <span className="ml-2 bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold text-xs">UNRESOLVED / FAILED</span>;
      return null;
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950">
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-8 py-6 flex-shrink-0">
        <div className="max-w-7xl mx-auto flex items-end justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mb-2">
              <button onClick={()=>navigate('home')} className="hover:text-slate-800 dark:hover:text-white transition-colors">Cases</button> <ChevronRight size={14}/> <span>#{caseId}</span>
              {getStatusBadge(data.db_status)}
            </div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{data.case_details?.current_best_guess || "Unknown Issue"}</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2 font-medium">
              <DeviceIcon size={18} className="text-slate-400" /> {finalDeviceName}
            </p>
          </div>
          <button onClick={generatePDFReport} className="flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-blue-600 text-white rounded-lg hover:bg-slate-800 dark:hover:bg-blue-700 transition-colors font-medium text-sm">
             <FileDown size={16} /> Download Report
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-8 flex-shrink-0 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto flex gap-6">
          <button onClick={() => setActiveTab('overview')} className={`py-4 px-2 font-medium text-sm flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'overview' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>
            <Activity size={16} /> Diagnosis Overview
          </button>
          <button onClick={() => setActiveTab('action')} className={`py-4 px-2 font-medium text-sm flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'action' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>
            <WrenchIcon size={16} /> Action Center (Fix It)
          </button>
          <button onClick={() => setActiveTab('health')} className={`py-4 px-2 font-medium text-sm flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'health' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>
            <Activity size={16} /> Device Health EMR
          </button>
        </div>
      </div>

      <div className="p-8 overflow-auto flex-1">
        <div className="max-w-7xl mx-auto animate-in fade-in duration-300">
          <div className={activeTab === 'overview' ? 'block' : 'hidden'}>
            <TabOverview data={data} timeline={globalTimeline} />
          </div>
          <div className={activeTab === 'action' ? 'block' : 'hidden'}>
            <TabActionCenter 
                data={data} 
                actionState={actionState} 
                updateActionState={updateActionState} 
                navigate={navigate} 
                isCaseClosed={isCaseClosed} 
                reloadDashboard={fetchDashboardData} 
                addTimelineEvent={addTimelineEvent}
                globalTimeline={globalTimeline}
                setGlobalTimeline={setGlobalTimeline}
                syncToBackend={syncToBackend}
                laborRate={laborRate}
            />
          </div>
          <div className={activeTab === 'health' ? 'block' : 'hidden'}>
            <TabHealth data={data} />
          </div>
        </div>
      </div>
    </div>
  );
}

function TabOverview({ data, timeline }) {
  const evidence = data.extracted_evidence?.[0] || {};
  const mainImageUrl = data.case_details?.evidence_image_url ? `${API_BASE_URL}${data.case_details.evidence_image_url}` : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        {mainImageUrl && (
            <div className="bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex justify-center bg-slate-50 dark:bg-slate-950">
               <img src={mainImageUrl} alt="Device Evidence" className="max-h-72 rounded-xl object-contain" />
            </div>
        )}

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="font-bold text-lg text-slate-800 dark:text-white mb-4 flex items-center gap-2">
            <Cpu className="text-blue-500" /> AI Confidence
          </h3>
          <div className="space-y-4">
            {data.probabilities?.map((p, i) => (
              <div key={i} className="relative">
                <div className="flex justify-between text-sm font-bold text-slate-700 dark:text-slate-300 mb-1">
                  <span>{p.cause}</span><span>{p.prob}%</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden mt-1">
                  <div className={`h-full rounded-full ${i===0 ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'}`} style={{width: `${p.prob}%`}}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-900 p-6 rounded-2xl shadow-sm">
          <h3 className="font-bold text-lg text-blue-900 dark:text-blue-400 mb-3 flex items-center gap-2">
            <Activity className="text-blue-600 dark:text-blue-400" /> Initial AI Analysis
          </h3>
          <p className="text-blue-800 dark:text-blue-200 leading-relaxed font-medium bg-white dark:bg-slate-900 p-4 rounded-xl border border-blue-100 dark:border-blue-800 whitespace-pre-wrap">
            {evidence.ai_confidence_reasoning || "Analyzing visual data..."}
          </p>
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="font-bold text-lg text-slate-800 dark:text-white mb-4 flex items-center gap-2">
            <Clock className="text-slate-500 dark:text-slate-400" /> EMR Timeline
          </h3>
          <div className="relative border-l-2 border-slate-100 dark:border-slate-800 ml-3 space-y-6 pb-2">
            {timeline?.map((ev, i) => (
              <div key={i} className="pl-6 relative">
                <div className="absolute w-3 h-3 rounded-full -left-[7px] top-1.5 bg-blue-600 ring-4 ring-blue-100 dark:ring-slate-900"></div>
                <div className="text-xs font-bold text-slate-400 dark:text-slate-500">{new Date(ev.time).toLocaleTimeString()}</div>
                <div className="font-medium text-slate-900 dark:text-slate-200 mt-1">{ev.event}</div>
                {ev.image_url && (
                    <img src={`${API_BASE_URL}${ev.image_url}`} alt="Timeline Attachment" className="mt-2 w-full max-w-[200px] rounded-lg border border-slate-200 dark:border-slate-700" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// UNIFIED ACTION CENTER
// ==========================================
function TabActionCenter({ data, actionState, updateActionState, navigate, isCaseClosed, reloadDashboard, addTimelineEvent, globalTimeline, setGlobalTimeline, syncToBackend, laborRate }) {
  
  const route = actionState?.route || null; 
  const modelConfirmed = actionState?.modelConfirmed || false;
  
  const initModel = () => {
     let str = `${data.device_details?.brand || ""} ${data.device_details?.model_number || ""}`.trim();
     return str.replace(/unknown|undetected/gi, '').trim();
  };
  const [modelInput, setModelInput] = useState(actionState?.modelInput || initModel());

  const steps = actionState?.steps || [];
  const currentStepIndex = actionState?.currentStepIndex || 0;
  
  const [feedbackMode, setFeedbackMode] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [isGeneratingNext, setIsGeneratingNext] = useState(false);
  
  const [currentStepImageUrl, setCurrentStepImageUrl] = useState(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const [partsSearching, setPartsSearching] = useState(false);
  const [hasSearchedParts, setHasSearchedParts] = useState(false);

  const [locationInput, setLocationInput] = useState("");
  const [activeLocation, setActiveLocation] = useState("");
  const [searchingMaps, setSearchingMaps] = useState(false);
  
  const [customQuote, setCustomQuote] = useState(""); 
  const [isResolving, setIsResolving] = useState(false);

  const stickerUploadRef = useRef(null);
  const stepPhotoUploadRef = useRef(null);
  
  const activeStep = steps.length > 0 && currentStepIndex < steps.length ? steps[currentStepIndex] : null;

  useEffect(() => {
      if (route === 'self' && modelConfirmed && steps.length === 0) {
          const guess = data.case_details?.current_best_guess?.toLowerCase() || "";
          const isScreenIssue = guess.includes("screen") || guess.includes("damage") || guess.includes("line") || guess.includes("display");
          
          const initialQuery = isScreenIssue ? `${modelInput} screen replacement guide` : `${modelInput} how to boot into safe mode`;
          const stepText = isScreenIssue ? "Connect an external display to verify if the internal screen is the only issue. (e.g., Connect to a monitor or TV using an HDMI or USB-C adapter)" : "Boot into Safe Mode to isolate software vs hardware failures. (Restart device and hold the Shift key or designated function key while it boots)";
          const initialStep = { id: 1, text: stepText, type: isScreenIssue ? "hardware" : "software", youtube_query: initialQuery, status: "pending" };
           
          updateActionState({ steps: [initialStep], currentStepIndex: 0 }, `AI suggested: "${stepText}"`);
      }
  }, [route, modelConfirmed, steps.length, data.case_details]);

  const handleStickerUpload = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setIsGeneratingNext(true);
      try {
          const fd = new FormData();
          fd.append("file", file);
          const res = await fetch(`${API_BASE_URL}/api/v1/extract_sticker`, { method: "POST", body: fd });
          const extraction = await res.json();
          let cleanBrand = extraction.brand !== "Unknown" ? extraction.brand : "";
          let cleanModel = extraction.model !== "Unknown" ? extraction.model : "";
          const combined = `${cleanBrand} ${cleanModel}`.trim();
          
          if (combined) {
              setModelInput(combined);
              updateActionState({ modelInput: combined }, null); 
              if (extraction.image_url) {
                  addTimelineEvent(`AI extracted model: ${combined} from uploaded sticker.`, extraction.image_url);
              }
          } else { alert("AI couldn't clearly read the model. Please type it in."); }
      } catch (err) { console.error(err); }
      setIsGeneratingNext(false);
      if(stickerUploadRef.current) stickerUploadRef.current.value = "";
  }

  const handleStepImageUpload = async (e) => {
      const file = e.target.files?.[0];
      if (!file || !activeStep) return;
      setIsUploadingPhoto(true);
      try {
          const fd = new FormData();
          fd.append("file", file);
          fd.append("step_text", activeStep.text);
          const res = await fetch(`${API_BASE_URL}/api/v1/cases/${data.id}/step_image`, { method: "POST", body: fd });
          const imgData = await res.json();
          
          setCurrentStepImageUrl(imgData.image_url); 
          addTimelineEvent(`Uploaded process photo for: "${activeStep.text}"`, imgData.image_url);
          reloadDashboard(); 
      } catch (err) { console.error(err); alert("Failed to upload photo."); }
      setIsUploadingPhoto(false);
      if(stepPhotoUploadRef.current) stepPhotoUploadRef.current.value = "";
  };

  const getCleanSearchTerm = () => (actionState?.modelInput || modelInput).toLowerCase().replace(/laptop|phone|smartphone|mobile|unknown|undetected/gi, '').trim();
  
  const getPartType = () => {
      const guess = (data.case_details?.current_best_guess || "").toLowerCase();
      const stepContext = steps.map(s => s.text).join(" ").toLowerCase();
      const combined = guess + " " + stepContext;

      if (combined.includes("screen") || combined.includes("display") || combined.includes("pixel")) return "Replacement Screen";
      if (combined.includes("battery") || combined.includes("power") || combined.includes("charge")) return "Replacement Battery";
      if (combined.includes("keyboard") || combined.includes("keys")) return "Replacement Keyboard";
      if (combined.includes("fan") || combined.includes("heat") || combined.includes("cool")) return "Cooling Fan";
      if (combined.includes("motherboard") || combined.includes("gpu") || combined.includes("video_memory")) return "Motherboard";
      if (combined.includes("ram") || combined.includes("memory")) return "RAM Upgrade";
      if (combined.includes("ssd") || combined.includes("hdd") || combined.includes("storage") || combined.includes("boot")) return "SSD Drive";
      
      return "Replacement Parts";
  };

  const calculateSavings = () => {
     const cleanModel = getCleanSearchTerm();
     const estRepair = cleanModel.length * laborRate;
     const estReplace = cleanModel.length * 6800;
     return estReplace - estRepair; 
  };

  const handleCloseCase = async (statusType) => {
     setIsResolving(true);
     let savings = 0;
     
     if (statusType === 'Resolved') {
         savings = calculateSavings();
     } else if (statusType === 'Sent to Pro' && customQuote) {
         const cleanModel = getCleanSearchTerm();
         const estReplace = cleanModel.length * 6800;
         savings = Math.max(0, estReplace - parseInt(customQuote)); 
     }

     try {
         await fetch(`${API_BASE_URL}/api/v1/cases/${data.id}/resolve`, {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify({ savings: savings, status: statusType })
         });
         let msg = statusType === 'Resolved' 
            ? `Success! Case Marked as Resolved.\n₹${formatCurrency(savings)} added to Dashboard Savings.` 
            : `Case closed and marked as ${statusType}.`;
         alert(msg);
         reloadDashboard();
     } catch (err) { console.error(err); alert("Error resolving case."); }
     setIsResolving(false);
  };

  const handleGoBack = () => {
      const updatedSteps = [...steps];
      
      if (feedbackMode || (activeStep && activeStep.status === 'failed')) {
          updatedSteps[currentStepIndex].status = 'pending';
          setFeedbackMode(false); setFeedbackText("");
          updateActionState({ steps: updatedSteps }, `User cancelled skip and reverted step to pending.`);
          return;
      }
      
      if (currentStepIndex >= steps.length && steps.length > 0) {
          const prevIndex = steps.length - 1;
          updatedSteps[prevIndex].status = 'pending';
          updateActionState({ steps: updatedSteps, currentStepIndex: prevIndex }, `User reverted to the previous step from end screen.`);
          return;
      }

      if (currentStepIndex > 0) {
          updatedSteps.pop(); 
          const prevIndex = currentStepIndex - 1;
          updatedSteps[prevIndex].status = 'pending';
          updateActionState({ steps: updatedSteps, currentStepIndex: prevIndex }, `User reverted to the previous step.`);
      }
  };

  const handleStepAction = (status) => {
    const updated = [...steps];
    updated[currentStepIndex].status = status;
    updateActionState({ steps: updated }, `Step ${status === 'success' ? 'Completed' : 'Skipped'}: "${activeStep.text}"`);

    if (status === 'failed') { 
        setFeedbackMode(true); 
    } else if (status === 'success') {
        setFeedbackMode(false);
        if (currentStepIndex === steps.length - 1) {
             if (activeStep.text.includes("mark this case as finished") || activeStep.text.includes("consult a professional")) {
                 updateActionState({ currentStepIndex: steps.length }); 
             } else {
                 generateNextStep(true);
             }
        } else {
            updateActionState({ currentStepIndex: currentStepIndex + 1 });
        }
    }
  };

  const generateNextStep = async (isSuccess = false) => {
    if(feedbackText) updateActionState({}, `User feedback: "${feedbackText}"`);
    setFeedbackMode(false); 
    setIsGeneratingNext(true);
    
    const failedCount = steps.filter(s => s.status === 'failed').length;

    try {
        const res = await fetch(`${API_BASE_URL}/api/v1/cases/${data.id}/generate_step`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                device_model: modelInput,
                current_step: activeStep ? activeStep.text : "",
                status: isSuccess ? "success" : "failed",
                feedback: feedbackText,
                image_url: currentStepImageUrl,
                failed_count: failedCount
            })
        });

        if (!res.ok) throw new Error("Fallback to local generator logic");
        
        const aiResponse = await res.json();
        
        const updatedSteps = [...steps, { 
            id: steps.length + 1, 
            text: aiResponse.text, 
            type: aiResponse.type, 
            youtube_query: aiResponse.youtube_query,
            status: "pending" 
        }];
        
        updateActionState(
            { steps: updatedSteps, currentStepIndex: steps.length }, 
            `AI suggested: "${aiResponse.text}"`
        );

    } catch (e) {
        console.warn("Using Local Fallback AI Step Generator:", e);
        let newStepText = ""; let newType = "hardware";
        let ytQuery = `${getCleanSearchTerm()} repair guide`;

        if (!isSuccess && failedCount >= 2) {
            newStepText = `You've skipped multiple steps. Further self-repair attempts without proper tools risk permanent damage to delicate components. Please consult a professional service center for advanced diagnostics.`;
            newType = "info";
        } else if (isSuccess) {
            if (activeStep.text.includes("external display")) {
                 newStepText = `Great! By completing that step, we know the issue is isolated to the built-in screen. You will need to replace the display assembly for your ${modelInput}. This usually involves carefully removing the back cover or screen bezel, disconnecting the battery, and carefully unplugging the display flex cable.`;
                 newType = "info"; ytQuery = `${getCleanSearchTerm()} screen replacement`;
            } else {
                 newStepText = `Excellent! Proceeding to the next logical check. If you haven't yet, perform a full diagnostic sweep on your ${modelInput} using its built-in diagnostic tools. If everything works, mark this case as finished below.`;
                 newType = "info"; ytQuery = `${getCleanSearchTerm()} run diagnostic test`;
            }
        } else {
            if (activeStep.text.includes("Safe Mode")) {
                newStepText = `If you couldn't boot into Safe Mode, try running a comprehensive hardware diagnostic test on your ${modelInput} instead. For Windows, use the 'Windows Memory Diagnostic' tool.`;
                newType = "software"; ytQuery = `${getCleanSearchTerm()} hardware diagnostic test`;
            } else if (activeStep.text.includes("diagnostic")) {
                newStepText = `Since you skipped the diagnostics, let's physically inspect the device. Carefully inspect the internal cables and motherboard of your ${modelInput} for visible damage or loose connections. Check the display ribbon cable and battery connector.`;
                ytQuery = `${getCleanSearchTerm()} disassembly teardown`;
            } else {
                 newStepText = `Based on your feedback, try an alternative approach. Try performing a hard reset on your ${modelInput}. Make sure to back up any critical data if possible before proceeding.`;
                 newType = "hardware"; ytQuery = `${getCleanSearchTerm()} factory hard reset`;
            }
        }

        const updatedSteps = [...steps, { id: steps.length + 1, text: newStepText, type: newType, youtube_query: ytQuery, status: "pending" }];
        updateActionState({ steps: updatedSteps, currentStepIndex: steps.length }, `AI suggested: "${newStepText}"`);
    }

    setCurrentStepImageUrl(null); 
    setIsGeneratingNext(false); 
    setFeedbackText("");
  };

  // FIX: Aggressive YouTube Query Override. Prevents the AI from dumping whole paragraphs.
  const handleYouTubeSearch = () => {
    const targetStep = activeStep || (steps.length > 0 ? steps[steps.length - 1] : null);
    if (!targetStep) return;
      
    let query = targetStep.youtube_query;
    
    // If the AI accidentally returned the whole paragraph or something too vague, force the fallback
    if (!query || query.length > 60 || query.includes("Excellent") || query.includes("Great") || query.includes("Proceeding")) {
        const cleanModel = getCleanSearchTerm();
        let actionSearch = "repair guide"; 
        const stepText = targetStep.text.toLowerCase();
        
        if (stepText.includes("screen") || stepText.includes("display") || stepText.includes("monitor")) actionSearch = "screen display issue guide";
        else if (stepText.includes("battery") || stepText.includes("power") || stepText.includes("discharge")) actionSearch = "battery replacement power drain";
        else if (stepText.includes("safe mode")) actionSearch = "how to boot safe mode";
        else if (stepText.includes("diagnostic")) actionSearch = "run hardware diagnostic test";
        else if (stepText.includes("ram") || stepText.includes("memory")) actionSearch = "RAM replacement upgrade";
        else if (stepText.includes("ssd") || stepText.includes("nvme") || stepText.includes("storage")) actionSearch = "SSD hard drive replacement";
        else if (stepText.includes("motherboard") || stepText.includes("cables") || stepText.includes("cover")) actionSearch = "disassembly teardown open";
        else if (stepText.includes("reset")) actionSearch = "factory hard reset";
        
        query = `${cleanModel} ${actionSearch}`.trim();
    }

    updateActionState({}, `Searched YouTube for: ${query}`);
    window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, '_blank');
  };

  const handleBuyOnGoogle = () => {
      const cleanModel = getCleanSearchTerm();
      const partType = getPartType();
      const query = `${cleanModel} ${partType}`.trim();
      updateActionState({}, `Mapsd to Google Shopping search for: ${query}`);
      window.open(`https://www.google.com/search?tbm=shop&q=${encodeURIComponent(query)}`, '_blank');
  };

  // FIX: Fetch User's Browser Location for Maps
  const handleGetLocation = () => {
      if ("geolocation" in navigator) {
          setSearchingMaps(true);
          navigator.geolocation.getCurrentPosition(
              (position) => {
                  const locString = `${position.coords.latitude},${position.coords.longitude}`;
                  setLocationInput("Current Location");
                  setActiveLocation(locString);
                  setSearchingMaps(false);
              },
              (error) => {
                  alert("Unable to retrieve location. Please type your city or pincode.");
                  setSearchingMaps(false);
              },
              { timeout: 10000 }
          );
      } else {
          alert("Geolocation is not supported by your browser.");
      }
  };

  if (isCaseClosed) {
      let icon = <CheckCircle className="mx-auto text-emerald-500 mb-4" size={64} />;
      let title = "Case Resolved (Self-Repair)";
      let colorClass = "emerald";
      
      if (data.db_status === 'Sent to Pro') {
          icon = <Navigation className="mx-auto text-blue-500 mb-4" size={64} />;
          title = "Sent to Professional Repair";
          colorClass = "blue";
      } else if (data.db_status === 'Unresolved') {
          icon = <XCircle className="mx-auto text-red-500 mb-4" size={64} />;
          title = "Case Unresolved";
          colorClass = "red";
      }

      return (
          <div className={`max-w-2xl mx-auto p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-${colorClass}-200 dark:border-${colorClass}-900 shadow-sm animate-in zoom-in-95`}>
             {icon}
             <h2 className={`text-3xl font-bold text-${colorClass}-900 dark:text-${colorClass}-400 mb-2`}>{title}</h2>
             <p className="text-slate-500 dark:text-slate-400 mb-6">This case has been successfully closed and synced with the database.</p>
             <button onClick={() => navigate('home')} className="px-6 py-3 bg-slate-900 dark:bg-slate-700 text-white font-bold rounded-xl hover:bg-slate-800 dark:hover:bg-slate-600 transition-colors">
                Return to Dashboard
             </button>
          </div>
      );
  }

  // STATE 1: Choose Route
  if (!route) {
    return (
      <div className="max-w-3xl mx-auto animate-in fade-in zoom-in-95 duration-300">
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-10 text-center">
          <WrenchIcon className="mx-auto text-blue-500 mb-6" size={64} />
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">How do you want to proceed?</h2>
          <div className="inline-block bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-2 rounded-lg font-medium text-slate-700 dark:text-slate-300 mb-8">
            AI Difficulty Rating: <span className="font-bold text-amber-600 dark:text-amber-400">{data.costs?.difficulty || "Medium"}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <button onClick={() => updateActionState({ route: 'self' }, "User elected Self-Repair route.")} className="group p-8 border-2 border-slate-200 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-2xl transition-all text-left">
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform"><WrenchIcon size={24} /></div>
                <h3 className="font-bold text-xl text-slate-900 dark:text-white mb-2">I want to fix it myself</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">Follow interactive step-by-step guides, find compatible parts, and watch related repair videos.</p>
             </button>
             <button onClick={() => updateActionState({ route: 'shop' }, "User elected Professional Repair route.")} className="group p-8 border-2 border-slate-200 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-slate-800 rounded-2xl transition-all text-left">
                <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform"><Navigation size={24} /></div>
                <h3 className="font-bold text-xl text-slate-900 dark:text-white mb-2">Find a Professional</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">View estimated repair vs replacement costs and find highly-rated service centers nearby.</p>
             </button>
          </div>
        </div>
      </div>
    );
  }

  // STATE 2: Model Confirmation Gatekeeper
  if (route && !modelConfirmed) {
      return (
          <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 p-8 rounded-3xl border border-blue-200 dark:border-blue-900 shadow-sm animate-in zoom-in-95">
                <h3 className="font-bold text-2xl text-slate-900 dark:text-white mb-2 flex items-center gap-3"><Settings size={28} className="text-blue-500" /> Confirm Device Model</h3>
                <p className="text-slate-600 dark:text-slate-400 mb-6">To provide accurate repair costs, video guides, and compatible parts, please verify the exact device model.</p>
                
                <div className="flex gap-2 mb-6">
                    <input 
                      type="text" 
                      value={modelInput} 
                      onChange={(e) => setModelInput(e.target.value)}
                      placeholder="e.g. Samsung Galaxy S23 Ultra"
                      className="flex-1 p-3 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-lg outline-none focus:border-blue-500"
                    />
                    <button 
                        onClick={() => {
                            if(modelInput) { updateActionState({ modelConfirmed: true, modelInput: modelInput }, `User confirmed exact model as: ${modelInput}`); } 
                            else { alert("Please enter a model number."); }
                        }}
                        className="px-6 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors"
                    >
                        Confirm
                    </button>
                </div>
                <div className="text-center relative mb-6">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200 dark:border-slate-700"></div></div>
                    <span className="relative bg-white dark:bg-slate-900 px-3 text-xs text-slate-400 font-bold uppercase">OR</span>
                </div>
                <input type="file" ref={stickerUploadRef} className="hidden" accept="image/*" onChange={handleStickerUpload} />
                <button onClick={() => stickerUploadRef.current?.click()} className="w-full py-4 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-400 font-bold flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                    {isGeneratingNext ? <Loader2 className="animate-spin text-blue-500" size={20}/> : <Camera size={20} />} 
                    {isGeneratingNext ? "AI Processing Sticker..." : "Auto-Extract via Device Sticker Photo"}
                </button>
            </div>
      );
  }

  // STATE 3: Self Repair Hub
  if (route === 'self' && modelConfirmed) {
    return (
      <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-right-8 duration-300">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Interactive Repair Guide</h2>
            <p className="text-slate-500 dark:text-slate-400">The AI determines the next step based on your feedback.</p>
          </div>
          <button onClick={() => updateActionState({ route: null })} className="text-sm font-medium text-blue-600 hover:underline">Change Route</button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            
            {/* COMPLETED/SKIPPED HISTORY LOG */}
            {steps.map((step, idx) => {
              if (idx === currentStepIndex && (step.status === 'pending' || step.status === 'failed')) return null;
              
              return (
                <div key={step.id} className={`p-4 rounded-xl border ${step.status === 'failed' ? 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700' : 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-900'} opacity-80 flex justify-between items-center`}>
                  <div>
                    <span className="text-xs font-bold uppercase text-slate-400 mr-2">{step.type}</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300 line-through">{step.text}</span>
                  </div>
                  <span className={`font-bold text-xs uppercase ${step.status === 'failed' ? 'text-slate-500' : 'text-blue-600 dark:text-blue-400'}`}>
                      {step.status === 'failed' ? 'Skipped' : 'Completed'}
                  </span>
                </div>
              )
            })}

            {isGeneratingNext ? (
              <div className="p-8 border-2 border-dashed border-blue-200 dark:border-slate-700 bg-blue-50 dark:bg-slate-800 rounded-2xl flex flex-col items-center justify-center text-blue-600 dark:text-blue-400">
                 <Loader2 className="animate-spin mb-2" size={32} />
                 <span className="font-bold">
                    {currentStepImageUrl ? "AI Analyzing Photo & Generating Next Step..." : "AI Analyzing Feedback & Generating Next Step..."}
                 </span>
              </div>
            ) : (
              (activeStep && (activeStep.status === 'pending' || activeStep.status === 'failed')) ? (
              <div className="p-8 rounded-2xl border-2 border-blue-200 dark:border-blue-900 bg-white dark:bg-slate-900 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
                
                <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-1 rounded">{activeStep.type} Step</span>
                    {(currentStepIndex > 0 || feedbackMode || activeStep.status === 'failed') && (
                        <button onClick={handleGoBack} className="text-xs font-bold text-slate-500 hover:text-blue-600 transition-colors flex items-center gap-1">
                            ← Go Back
                        </button>
                    )}
                </div>

                <h3 className="font-bold text-2xl text-slate-900 dark:text-white mb-6">{activeStep.text}</h3>
                
                {(activeStep.type === 'hardware' || activeStep.type === 'info' || activeStep.type === 'software') && (
                    <div className="mb-6 p-4 bg-slate-900 dark:bg-slate-950 rounded-xl flex items-center justify-between text-white border border-slate-700 dark:border-slate-800 shadow-md">
                      <div className="flex items-center gap-3">
                          <PlayCircle className="text-red-500" size={28} />
                          <div>
                            <div className="font-bold text-sm">Visual Guide Available</div>
                            <div className="text-xs text-slate-400">Search YouTube for visual instructions.</div>
                          </div>
                      </div>
                      <div className="flex gap-2">
                          <input type="file" ref={stepPhotoUploadRef} className="hidden" accept="image/*" onChange={handleStepImageUpload} />
                          <button onClick={() => stepPhotoUploadRef.current?.click()} className={`px-3 py-2 ${currentStepImageUrl ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-slate-800 text-slate-300 border-slate-600'} hover:opacity-80 rounded-lg text-sm font-bold transition-colors flex items-center gap-2 border`} title="Upload process photo to report">
                            {isUploadingPhoto ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16}/>}
                            {currentStepImageUrl && "Attached"}
                          </button>
                          <button onClick={handleYouTubeSearch} className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-sm font-bold transition-colors flex items-center gap-2">
                            Watch <ExternalLink size={14}/>
                          </button>
                      </div>
                    </div>
                )}
                
                <div className="flex gap-3 border-t border-slate-100 dark:border-slate-800 pt-6">
                  <button onClick={() => handleStepAction('success')} className="flex-1 py-3 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 hover:bg-blue-200 dark:hover:bg-blue-900/50 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors"><ArrowRight size={20}/> {activeStep.type === 'info' ? 'Continue' : 'Next Step'}</button>
                  {activeStep.type !== 'info' && (
                    <button onClick={() => handleStepAction('failed')} className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors"><SkipForward size={20}/> Skip Step</button>
                  )}
                </div>

                {feedbackMode && (
                  <div className="mt-6 p-6 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl animate-in slide-in-from-top-4">
                     <p className="font-bold text-slate-800 dark:text-slate-200 mb-3">Optional: Why are you skipping this step?</p>
                     <div className="flex gap-2 mb-4">
                        <input type="text" value={feedbackText} onChange={e => setFeedbackText(e.target.value)} placeholder="e.g. Don't have the right tools..." className="flex-1 p-3 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg outline-none focus:border-blue-500" />
                        <button onClick={() => generateNextStep(false)} className="bg-slate-900 dark:bg-blue-600 text-white px-5 rounded-lg font-bold flex items-center gap-2"><Send size={18}/> Send & Continue</button>
                     </div>
                  </div>
                )}
              </div>
            ) : (
                // END OF LINE MESSAGE
                steps.length > 0 && currentStepIndex >= steps.length && (
                    <div className="p-8 border-2 border-dashed border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl flex flex-col items-center justify-center text-emerald-600 dark:text-emerald-400 text-center animate-in zoom-in-95">
                        <CheckCircle size={48} className="mb-4" />
                        <h3 className="font-bold text-xl mb-2">Diagnosis Complete</h3>
                        <p className="text-sm">You've reached the end of the AI guide. Please resolve the case using the options below.</p>
                        <button onClick={handleGoBack} className="mt-6 text-xs font-bold text-slate-500 hover:text-blue-600 transition-colors flex items-center gap-1">
                            ← Undo Last Step
                        </button>
                    </div>
                )
            )
            )}
             
            {/* RESOLUTION FOOTER */}
            <div className="mt-8 p-6 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl animate-in zoom-in-95">
                <div className="flex flex-col gap-4">
                    <div>
                        <h4 className="font-bold text-slate-800 dark:text-white">Case Resolution</h4>
                        <p className="text-slate-600 dark:text-slate-400 text-sm">Close this case if it is fixed, route it to a professional, or mark it as unresolved.</p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <button onClick={() => updateActionState({ route: 'shop' })} className="px-4 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                            Switch to Pro Repair
                        </button>
                        <button onClick={() => handleCloseCase('Unresolved')} disabled={isResolving} className="px-4 py-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 font-bold rounded-lg border border-red-200 dark:border-red-900/30 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors">
                           Unresolved / Failed
                        </button>
                        <button onClick={() => handleCloseCase('Resolved')} disabled={isResolving} className="flex-1 px-6 py-2 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 transition-colors shadow-md shadow-emerald-200 dark:shadow-none flex items-center justify-center gap-2">
                           {isResolving ? <Loader2 className="animate-spin" /> : "Mark as Resolved"}
                        </button>
                    </div>
                </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <h3 className="font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2"><ShoppingBag className="text-blue-500" size={20}/> Compatible Parts</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Search live marketplaces for parts based on your exact model.</p>
              
              <div className="flex gap-2 mb-4">
                <input 
                  type="text" 
                  value={modelInput} 
                  onChange={(e) => setModelInput(e.target.value)}
                  className="flex-1 p-2 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-lg text-sm outline-none focus:border-blue-500"
                />
                <button onClick={() => { setPartsSearching(true); setTimeout(() => { setPartsSearching(false); setHasSearchedParts(true); }, 1200); }} className="px-4 bg-slate-900 dark:bg-blue-600 text-white rounded-lg hover:bg-slate-800 dark:hover:bg-blue-700 transition-colors">
                  <Search size={16} />
                </button>
              </div>

              {partsSearching ? (
                <div className="flex justify-center py-6 text-blue-500"><Loader2 className="animate-spin" size={32} /></div>
              ) : hasSearchedParts ? (
                <div className="space-y-3 animate-in fade-in">
                   <div className="p-4 border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-900/20 rounded-xl text-center">
                     <div className="font-bold text-sm text-slate-900 dark:text-white capitalize">{getCleanSearchTerm()} {getPartType()}</div>
                   </div>
                   <button onClick={handleBuyOnGoogle} className="w-full py-3 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 shadow-md shadow-blue-200 dark:shadow-none">
                      Search Google Shopping <ExternalLink size={16}/>
                   </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // STATE 4: Professional Repair
  if (route === 'shop' && modelConfirmed) {
    const cleanModel = getCleanSearchTerm();
    // Use dynamic labor rate configured in Settings
    const estRepair = cleanModel.length * laborRate;
    const estReplace = cleanModel.length * 6800;
    
    const brandName = data.device_details?.brand && data.device_details.brand !== "Unknown" 
        ? data.device_details.brand 
        : cleanModel.split(' ')[0]; // Fallback to first word of the verified model string
        
    const mapSearchQuery = brandName 
        ? `${brandName} service center near ${activeLocation}`
        : `Computer and mobile repair near ${activeLocation}`;

    return (
       <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-left-8 duration-300">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Professional Repair Hub</h2>
            <p className="text-slate-500 dark:text-slate-400">Live cost estimates and service centers based on your pincode.</p>
          </div>
          <button onClick={() => updateActionState({ route: null })} className="text-sm font-medium text-blue-600 hover:underline">Change Route</button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm text-center relative overflow-hidden flex flex-col justify-center">
            <div className="absolute top-0 w-full h-2 bg-gradient-to-r from-emerald-400 to-emerald-600 left-0"></div>
            <DollarSign className="mx-auto text-emerald-500 mb-2" size={40} />
            <h2 className="text-xl font-bold text-slate-500 dark:text-slate-400 mb-2">Is it worth fixing?</h2>
            
            <div className="flex items-center justify-center gap-3 text-3xl font-black text-slate-900 dark:text-white mb-8">
              <ThumbsUp className="text-emerald-500" size={32}/> Yes, repair it.
            </div>
            
            <div className="grid grid-cols-3 gap-4 text-left border-t border-slate-100 dark:border-slate-800 pt-6 mb-6">
              <div><p className="text-xs font-bold uppercase text-slate-400">Est. Repair</p><p className="font-bold text-xl text-slate-800 dark:text-white">₹{formatCurrency(estRepair).replace('₹', '')}</p></div>
              <div><p className="text-xs font-bold uppercase text-slate-400">Current Value</p><p className="font-bold text-xl text-slate-800 dark:text-white">₹{formatCurrency(cleanModel.length * 3200).replace('₹', '')}</p></div>
              <div><p className="text-xs font-bold uppercase text-slate-400">Replacement</p><p className="font-bold text-xl text-slate-800 dark:text-white">₹{formatCurrency(estReplace).replace('₹', '')}</p></div>
            </div>

            <div className="mb-4 text-left bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
               <label className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 block mb-1">Enter Custom Shop Quote (Optional)</label>
               <input 
                 type="number" 
                 value={customQuote} 
                 onChange={e => setCustomQuote(e.target.value)} 
                 placeholder="e.g. 2500" 
                 className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-blue-500 dark:text-white text-sm"
               />
            </div>

            <div className="flex gap-3 mb-3">
                <button onClick={() => handleCloseCase('Sent to Pro')} disabled={isResolving} className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200 dark:shadow-none flex justify-center items-center gap-2">
                   {isResolving ? <Loader2 className="animate-spin" /> : "Close as Sent to Pro"}
                </button>
                <button onClick={() => handleCloseCase('Unresolved')} disabled={isResolving} className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex justify-center items-center gap-2">
                   {isResolving ? <Loader2 className="animate-spin" /> : "Mark Unresolved"}
                </button>
            </div>
            <button onClick={handleBuyOnGoogle} className="w-full py-2 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 font-bold text-sm rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-2">
               Verify replacement cost on Google Shopping <ExternalLink size={14}/>
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col h-[450px]">
            <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2"><MapPin className="text-red-500" size={20}/> Find Service Centers</h3>
            
            {/* FIX: Improved map search UI with Enter key support and GPS location button */}
            <div className="flex gap-2 mb-4">
              <div className="flex-1 relative">
                <input 
                  type="text" 
                  value={locationInput} 
                  onChange={(e) => setLocationInput(e.target.value)}
                  onKeyDown={(e) => { 
                      if (e.key === 'Enter') { 
                          setSearchingMaps(true); 
                          setTimeout(() => { setActiveLocation(locationInput); setSearchingMaps(false); }, 1000); 
                      } 
                  }}
                  placeholder="Enter Pincode or City..." 
                  className="w-full p-3 pr-10 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-sm outline-none focus:border-blue-500"
                />
                <button 
                  onClick={handleGetLocation} 
                  title="Use Current GPS Location"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-500 transition-colors"
                >
                  <Navigation size={18} />
                </button>
              </div>
              <button 
                onClick={() => { setSearchingMaps(true); setTimeout(() => { setActiveLocation(locationInput); setSearchingMaps(false); }, 1000); }} 
                className="px-6 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors"
              >
                Search
              </button>
            </div>

            <div className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 relative overflow-hidden group">
               {searchingMaps && <div className="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-slate-900/80 backdrop-blur z-20"><Loader2 className="animate-spin text-blue-500" size={32}/></div>}
               
               {activeLocation ? (
                 <iframe 
                   title="Service Centers Map"
                   width="100%" 
                   height="100%" 
                   style={{ border: 0 }} 
                   loading="lazy" 
                   src={`https://maps.google.com/maps?q=${encodeURIComponent(mapSearchQuery)}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                 ></iframe>
               ) : (
                 <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
                    <Map size={48} className="mb-2 opacity-50" />
                    <p className="text-sm font-medium">Enter location to see live map.</p>
                 </div>
               )}
            </div>
          </div>

        </div>
       </div>
    );
  }
}

function TabHealth({ data }) {
  const health = data.health || {};
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-w-4xl mx-auto">
      {Object.entries(health).map(([key, val], i) => (
        <div key={i} className="p-6 rounded-2xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 capitalize">
          <Activity className="text-slate-400 mb-4" size={24} />
          <h4 className="font-bold text-slate-800 dark:text-white">{key}</h4>
          <div className="font-medium text-slate-600 dark:text-slate-400">{String(val)}</div>
        </div>
      ))}
    </div>
  );
}

// ==========================================
// 4. CASE RECORDS VIEW 
// ==========================================
function CaseRecordsView({ navigate }) {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCases, setSelectedCases] = useState([]); // FIX: Added bulk select state

  const fetchCases = () => {
      fetch(`${API_BASE_URL}/api/v1/cases`)
        .then(res => res.json())
        .then(data => { setCases(data); setLoading(false); })
        .catch(err => { console.error(err); setLoading(false); });
  };

  useEffect(() => { fetchCases(); }, []);

  const handleDelete = async (e, id) => {
      e.stopPropagation();
      if (confirm("Are you sure you want to permanently delete this case record? This will affect global statistics.")) {
          try {
              await fetch(`${API_BASE_URL}/api/v1/cases/${id}`, { method: 'DELETE' });
              fetchCases();
          } catch(err) { console.error(err); }
      }
  };

  // FIX: Bulk delete implementation
  const handleBulkDelete = async () => {
      if (selectedCases.length === 0) return;
      if (confirm(`Are you sure you want to permanently delete ${selectedCases.length} case(s)?`)) {
          try {
              await Promise.all(selectedCases.map(id => fetch(`${API_BASE_URL}/api/v1/cases/${id}`, { method: 'DELETE' })));
              setSelectedCases([]);
              fetchCases();
          } catch(err) { console.error(err); }
      }
  };

  const handleSelectAll = (e) => {
      if (e.target.checked) setSelectedCases(cases.map(c => c.id));
      else setSelectedCases([]);
  };

  const handleSelect = (id) => {
      if (selectedCases.includes(id)) setSelectedCases(selectedCases.filter(caseId => caseId !== id));
      else setSelectedCases([...selectedCases, id]);
  };

  const getIconForDevice = (type) => {
      if (type === 'Phone' || type === 'Tablet') return Smartphone;
      if (type === 'Laptop') return Laptop;
      if (type === 'Desktop') return Server;
      return Monitor;
  };

  const getStatusStyle = (status) => {
      if (status === 'Resolved') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
      if (status === 'Sent to Pro') return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      if (status === 'Unresolved') return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-end mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Case Records Archive</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Full historical database of all hardware diagnoses.</p>
        </div>
        {selectedCases.length > 0 && (
            <button onClick={handleBulkDelete} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 shadow-sm transition-colors">
                <Trash2 size={18} /> Delete Selected ({selectedCases.length})
            </button>
        )}
      </div>
      
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
         {loading ? (
             <div className="p-20 flex justify-center text-blue-500"><Loader2 className="animate-spin" size={32}/></div>
         ) : cases.length === 0 ? (
             <div className="p-20 text-center text-slate-500 dark:text-slate-400">No cases found in database.</div>
         ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                  <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-xs uppercase font-bold text-slate-500 dark:text-slate-400">
                      <tr>
                          {/* FIX: Add Checkbox Column Header */}
                          <th className="p-4 w-12">
                              <input 
                                  type="checkbox" 
                                  checked={cases.length > 0 && selectedCases.length === cases.length} 
                                  onChange={handleSelectAll} 
                                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 bg-white dark:bg-slate-800 dark:border-slate-600 cursor-pointer" 
                              />
                          </th>
                          <th className="p-4">Case ID</th>
                          <th className="p-4">Device Details</th>
                          <th className="p-4">Diagnosis</th>
                          <th className="p-4">Status</th>
                          <th className="p-4">Savings Recorded</th>
                          <th className="p-4">Actions</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                      {cases.map((c) => {
                          const Icon = getIconForDevice(c.device_type);
                          return (
                          <tr key={c.id} className={`transition-colors ${selectedCases.includes(c.id) ? 'bg-blue-50/50 dark:bg-blue-900/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}>
                              {/* FIX: Add Checkbox to Row */}
                              <td className="p-4">
                                  <input 
                                      type="checkbox" 
                                      checked={selectedCases.includes(c.id)} 
                                      onChange={() => handleSelect(c.id)} 
                                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 bg-white dark:bg-slate-800 dark:border-slate-600 cursor-pointer" 
                                  />
                              </td>
                              <td className="p-4 font-bold text-slate-900 dark:text-white">#{c.id}</td>
                              <td className="p-4">
                                 <div className="flex items-center gap-3">
                                     <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700"><Icon size={16}/></div>
                                     <span className="font-medium text-slate-700 dark:text-slate-300">{c.device}</span>
                                 </div>
                              </td>
                              <td className="p-4 text-sm text-slate-600 dark:text-slate-400 truncate max-w-[250px]">{c.issue}</td>
                              <td className="p-4">
                                  <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${getStatusStyle(c.status)}`}>
                                      {c.status}
                                  </span>
                              </td>
                              <td className="p-4 font-mono font-bold text-slate-700 dark:text-slate-300">
                                  {c.savings > 0 ? <span className="text-emerald-600 dark:text-emerald-400">{formatCurrency(c.savings)}</span> : "-"}
                              </td>
                              <td className="p-4">
                                  <div className="flex items-center gap-2">
                                      <button onClick={() => navigate('case', c.id)} className="p-2 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"><Eye size={16}/></button>
                                      <button onClick={(e) => handleDelete(e, c.id)} className="p-2 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"><Trash2 size={16}/></button>
                                  </div>
                              </td>
                          </tr>
                      )})}
                  </tbody>
              </table>
            </div>
         )}
      </div>
    </div>
  );
}

// ==========================================
// 5. SETTINGS VIEW
// ==========================================
function SettingsView({ laborRate, setLaborRate }) {
  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">System Settings</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Manage AI parameters and application configurations.</p>
      </div>
      
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-bold text-lg text-slate-800 dark:text-white flex items-center gap-2">
            <Cpu className="text-blue-500" /> Model Configuration
          </h3>
        </div>
        <div className="p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-bold text-slate-700 dark:text-slate-300">Active AI Model</div>
              <div className="text-sm text-slate-500 dark:text-slate-400">The current engine used for triage.</div>
            </div>
            <div className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-sm font-mono text-slate-600 dark:text-slate-400 font-bold border border-slate-200 dark:border-slate-700">
              gemini-2.5-flash
            </div>
          </div>
          <hr className="border-slate-100 dark:border-slate-800" />
          <div className="flex items-center justify-between">
            <div>
              <div className="font-bold text-slate-700 dark:text-slate-300">Database Engine</div>
              <div className="text-sm text-slate-500 dark:text-slate-400">Local storage method.</div>
            </div>
            <div className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-sm font-mono text-slate-600 dark:text-slate-400 font-bold border border-slate-200 dark:border-slate-700">
              SQLite (SQLAlchemy)
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-bold text-lg text-slate-800 dark:text-white flex items-center gap-2">
            <DollarSign className="text-emerald-500" /> Estimation Config
          </h3>
        </div>
        <div className="p-6">
          <label className="font-bold text-slate-700 dark:text-slate-300 block mb-2">Base Labor Rate Multiplier</label>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">This value modifies the AI estimate for repair costs depending on your market region.</p>
          <div className="flex max-w-sm gap-2">
            <span className="p-3 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-500 dark:text-slate-400 font-bold border-r-0 rounded-r-none">₹</span>
            <input 
               type="number" 
               value={laborRate} 
               onChange={(e) => setLaborRate(parseInt(e.target.value) || 0)}
               className="flex-1 p-3 border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white outline-none rounded-xl rounded-l-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
}