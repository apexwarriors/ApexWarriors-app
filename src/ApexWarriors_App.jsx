import React, { useState, useEffect, useMemo, useRef } from 'react';
import logoUrl from '../public/apex-logo.png';
import ProgressTab from './ProgressTab.jsx';
import TeamShare from './TeamShare.jsx';
import AutonTab from './AutonTab.jsx';
import LiveSchedule from './LiveSchedule.jsx';
import { loadTelemetry, saveTelemetry, mergeSessions } from './telemetry.js';
import {
  Home,
  Calendar,
  ClipboardCheck,
  MapPin,
  TrendingUp,
  Wrench,
  BookOpen,
  Share2,
  Sun,
  Moon,
  CheckCircle2,
  BatteryCharging,
  Activity,
  Upload,
  Plus,
  ChevronDown,
  ChevronUp,
  Award,
  Copy,
  Check,
  Compass,
  Trophy,
  Sparkles,
  X,
  ArrowRight,
  Cpu,
  Download,
  ExternalLink,
  Search,
  Undo2,
  Trash2,
  Save,
  FileSpreadsheet,
  Smartphone,
  Laptop,
  Tablet,
  Bot
} from 'lucide-react';

// ============================================================================
// 1. OFFICIAL APEX WARRIORS SHIELD LOGO SVG
// ============================================================================
function ApexLogo({ width = 36, height = 42, className = '' }) {
  return (
    <img
      src={logoUrl}
      width={width}
      height={height}
      alt="FTC Team 30451 Apex Warriors logo"
      className={`shrink-0 select-none object-contain ${className}`}
      style={{ width, height }}
    />
  );
}

// ============================================================================
// 2. PRE-LOADED TEAM 30451 TELEMETRY & SEASON DATA
// ============================================================================

const INITIAL_MATCHES = [];

const INITIAL_SCOUT_REPORTS = [];

const INITIAL_BATTERIES = [1, 2, 3, 4].map((n) => ({
  id: `BAT-0${n}`,
  label: `Pack #${n}`,
  voltage: '',
  status: 'Ready',
  cycles: 0
}));

const INITIAL_CHECKLIST = [
  { id: 'chk-1', text: 'Verify Flywheel PID+FF gains (P=100, I=0.5, D=0.5, FF=0.4975)', done: false },
  { id: 'chk-2', text: 'Confirm Hood Servo zero & shooting tilt angle = 0.395', done: false },
  { id: 'chk-3', text: 'Test Stopper Servo HOLD / RELEASE state transitions', done: false },
  { id: 'chk-4', text: 'Check Limelight AprilTag pipeline (Tags 34, 35, 36 @ 54 in)', done: false },
  { id: 'chk-5', text: 'Inspect polyurethane flywheel wheels & intake tubing', done: false },
  { id: 'chk-6', text: 'Verify Ready battery >= 13.4V installed & strapped', done: false }
];

const INITIAL_FIELD_PLANS = [
  {
    id: 'plan-1',
    name: 'Example: 2-Pollen Auto + 54" Tag 35 Burst',
    alliance: 'Red',
    partner: '14284',
    pins: [
      { x: 16, y: 26, type: 'Start', label: 'Start' },
      { x: 46, y: 45, type: 'Score Hive', label: 'Hive (+20)' },
      { x: 32, y: 66, type: 'Collect', label: 'Flower' },
      { x: 18, y: 84, type: 'Park', label: 'Park (+5)' }
    ],
    strokes: [[{ x: 16, y: 26 }, { x: 46, y: 45 }, { x: 32, y: 66 }, { x: 18, y: 84 }]]
  }
];

function loadLocal(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}


// ============================================================================
// 3. MAIN APPLICATION COMPONENT: ApexWarriors_App
// ============================================================================
export default function ApexWarriors_App() {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = window.localStorage.getItem('apex30451_theme');
      return saved === 'dark' ? 'dark' : 'light';
    } catch (e) {
      return 'light';
    }
  });
  const isDark = theme === 'dark';

  useEffect(() => {
    try {
      window.localStorage.setItem('apex30451_theme', theme);
    } catch (e) {
      // ignore
    }
  }, [theme]);

  const [activeTab, setActiveTab] = useState('home');
  const [autonAlliance, setAutonAlliance] = useState(null);
  const planAuton = (alliance) => {
    setAutonAlliance(alliance);
    setActiveTab('auton');
    window.scrollTo(0, 0);
  };
  const [showShareModal, setShowShareModal] = useState(false);

  const [matches, setMatches] = useState(() => loadLocal('apex30451_v2_matches', INITIAL_MATCHES));
  const [scoutReports, setScoutReports] = useState(() => loadLocal('apex30451_v2_scouts', INITIAL_SCOUT_REPORTS));
  const [batteries, setBatteries] = useState(() => loadLocal('apex30451_v2_batteries', INITIAL_BATTERIES));
  const [checklist, setChecklist] = useState(() => loadLocal('apex30451_v2_checklist', INITIAL_CHECKLIST));
  const [telemetrySessions, setTelemetrySessions] = useState([]);
  useEffect(() => {
    loadTelemetry().then(setTelemetrySessions);
  }, []);
  const updateTelemetry = async (sessions) => {
    setTelemetrySessions(sessions);
    await saveTelemetry(sessions);
  };
  const [fieldPlans, setFieldPlans] = useState(() => loadLocal('apex30451_v2_plans', INITIAL_FIELD_PLANS));

  const saveAndSync = (patch) => {
    try {
      const map = {
        matches: 'apex30451_v2_matches',
        scoutReports: 'apex30451_v2_scouts',
        batteries: 'apex30451_v2_batteries',
        checklist: 'apex30451_v2_checklist',
        fieldPlans: 'apex30451_v2_plans'
      };
      Object.entries(patch).forEach(([k, val]) => {
        if (map[k]) window.localStorage.setItem(map[k], JSON.stringify(val));
      });
    } catch (e) {
      // ignore
    }
  };

  const importTeamData = (incoming) => {
    const byId = (cur, inc) => {
      const m = new Map(cur.map((x) => [x.id, x]));
      let n = 0;
      (inc || []).forEach((x) => {
        if (x && x.id !== undefined) {
          if (!m.has(x.id)) n++;
          m.set(x.id, x);
        }
      });
      return [[...m.values()], n];
    };
    const parts = [];
    const patch = {};
    [
      ['matches', matches, setMatches, 'matches'],
      ['scoutReports', scoutReports, setScoutReports, 'scout reports'],
      ['batteries', batteries, setBatteries, 'batteries'],
      ['checklist', checklist, setChecklist, 'checklist items'],
      ['fieldPlans', fieldPlans, setFieldPlans, 'field plans']
    ].forEach(([key, cur, setter, label]) => {
      if (!incoming[key]) return;
      const [merged, n] = byId(cur, incoming[key]);
      setter(merged);
      patch[key] = merged;
      if (n) parts.push(`${n} new ${label}`);
    });
    saveAndSync(patch);
    if (incoming.telemetry) {
      const { merged, added } = mergeSessions(telemetrySessions, incoming.telemetry);
      updateTelemetry(merged);
      if (added) parts.push(`${added} new practice logs`);
    }
    return parts.length ? 'Added ' + parts.join(', ').replace(/(\d+) new /g, '$1 ') + '.' : 'Nothing new — this device already had all of it.';
  };

  // Home FTCScout Lookup State
  const [lookupNum, setLookupNum] = useState('30451');
  const [lookupData, setLookupData] = useState(() => loadLocal('apex30451_v2_lookup_30451', null));
  const [lookupBusy, setLookupBusy] = useState(false);

  const handleLookupTeam = async (e) => {
    e.preventDefault();
    const num = lookupNum.trim().replace(/[^0-9]/g, '');
    if (!num) return;
    setLookupBusy(true);
    const cacheKey = `apex30451_v2_lookup_${num}`;
    try {
      const res = await fetch(`https://api.ftcscout.org/rest/v1/teams/${num}`);
      if (!res.ok) throw new Error(res.status === 404 ? 'notfound' : 'offline');
      const data = await res.json();
      const info = {
        number: String(data.number || num),
        name: data.name || `Team ${num}`,
        location: [data.city, data.stateProv, data.country].filter(Boolean).join(', ') || '—',
        opr: data.quickStats?.tot?.value ? `${Number(data.quickStats.tot.value).toFixed(1)} OPR` : 'No OPR yet',
        record: data.rookieYear ? `Rookie year ${data.rookieYear}` : '—',
        source: `FTCScout • ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
      };
      setLookupData(info);
      try { window.localStorage.setItem(cacheKey, JSON.stringify(info)); } catch (e2) { /* ignore */ }
    } catch (err) {
      const cached = loadLocal(cacheKey, null);
      setLookupData(
        cached
          ? { ...cached, source: `Saved copy (offline) • ${cached.source}` }
          : {
              number: num,
              name: err.message === 'notfound' ? 'Team not found on FTCScout' : 'No signal — look this team up once while online',
              location: '—',
              opr: '—',
              record: '—',
              source: 'Not available'
            }
      );
    } finally {
      setLookupBusy(false);
    }
  };

  // Matches State
  const [showAddMatchModal, setShowAddMatchModal] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteRaw, setPasteRaw] = useState('');
  const [newMatch, setNewMatch] = useState({
    id: 'Q-38',
    time: '3:10 PM',
    field: 'Field 1',
    alliance: 'Red',
    partner: '14284',
    opponents: '10016, 8512',
    battery: 'Pack #1',
    strategy: 'Auto 2-Pollen Hive Tip + 54" AprilTag FF cycle.'
  });
  const [scoreModalId, setScoreModalId] = useState(null);
  const [scoreForm, setScoreForm] = useState({ us: '128', them: '102' });

  // Scout Wizard State
  const [scoutView, setScoutView] = useState('wizard');
  const [scoutStep, setScoutStep] = useState(1);
  const [scoutSavedToast, setScoutSavedToast] = useState(false);
  const BLANK_SCOUT = {
    teamNumber: '',
    teamName: '',
    matchNum: '',
    autoHiveTip: 0,
    autoLeave: false,
    autoPark: false,
    autoFlowers: 0,
    autoNectar: 0,
    autoGarden: 0,
    teleopHiveTip: 0,
    teleopFlowers: 0,
    teleopNectar: 0,
    teleopGarden: 0,
    endgamePark: false,
    swarmRP: false,
    pollinatorRP: false,
    notes: ''
  };
  const [scoutInput, setScoutInput] = useState(BLANK_SCOUT);
  const [scoutError, setScoutError] = useState('');

  const scoutTotalPoints = useMemo(() => {
    return (
      scoutInput.autoHiveTip * 20 +
      (scoutInput.autoLeave ? 3 : 0) +
      (scoutInput.autoPark ? 5 : 0) +
      scoutInput.autoFlowers * 2 +
      scoutInput.autoNectar * 5 +
      scoutInput.autoGarden * 1 +
      scoutInput.teleopHiveTip * 20 +
      scoutInput.teleopFlowers * 2 +
      scoutInput.teleopNectar * 5 +
      scoutInput.teleopGarden * 1 +
      (scoutInput.endgamePark ? 5 : 0)
    );
  }, [scoutInput]);

  // Field Map State
  const [fieldAlliance, setFieldAlliance] = useState('Red');
  const [fieldPartnerTag, setFieldPartnerTag] = useState('14284');
  const [fieldMode, setFieldMode] = useState('pin');
  const [selectedPinType, setSelectedPinType] = useState('Score Hive');
  const [fieldPins, setFieldPins] = useState(INITIAL_FIELD_PLANS[0].pins);
  const [fieldStrokes, setFieldStrokes] = useState(INITIAL_FIELD_PLANS[0].strokes);
  const [drawingNow, setDrawingNow] = useState(false);
  const [planTitle, setPlanTitle] = useState('');
  const svgFieldRef = useRef(null);

  const pinPalette = {
    Start: '#2563EB',
    Collect: '#10B981',
    'Score Hive': '#B92219',
    Garden: '#D97706',
    Park: '#7C3AED',
    Avoid: '#475569'
  };

  // Progress & Logs State

  // Guide Role Filter State
  const [guideRole, setGuideRole] = useState('All Roles');

  // Derived Values
  const telemetryStats = useMemo(() => {
    const fmtD = (iso) => new Date(iso.slice(0, 10) + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return {
      shots: telemetrySessions.reduce((a, x) => a + (x.shots_total || 0), 0),
      hours: telemetrySessions.reduce((a, x) => a + (x.duration_s || 0), 0) / 3600,
      range: telemetrySessions.length
        ? `${fmtD(telemetrySessions[0].started)} – ${fmtD(telemetrySessions[telemetrySessions.length - 1].started)}`
        : 'Import logs in Progress tab'
    };
  }, [telemetrySessions]);
  const upcomingMatches = useMemo(() => matches.filter((m) => m.status !== 'Completed'), [matches]);
  const nextUpBattery = useMemo(
    () => {
      const ready = batteries.filter((b) => b.status === 'Ready');
      const pool = ready.length ? ready : batteries;
      const v = (b) => parseFloat(b.voltage) || 0;
      return pool.reduce((best, b) => (v(b) > v(best) ? b : best), pool[0] || { label: 'No packs', voltage: '', status: '—' });
    },
    [batteries]
  );

  // Theme Styles
  const ui = {
    bg: isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900',
    header: isDark ? 'bg-slate-950/95 border-slate-800' : 'bg-white/95 border-slate-200',
    card: isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
    sub: isDark ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200',
    muted: isDark ? 'text-slate-400' : 'text-slate-500',
    sec: isDark ? 'text-slate-300' : 'text-slate-600',
    input: isDark
      ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-400'
      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400',
    nav: isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-slate-200'
  };

  // ==========================================================================
  // RENDER: HOME TAB
  // ==========================================================================
  const renderHome = () => (
    <div className="space-y-5">
      <div className={`border rounded-2xl p-5 shadow-sm ${ui.card}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <ApexLogo width={46} height={54} />
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#B92219]/15 text-[#B92219] border border-[#B92219]/30 mb-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                2026–2027 BIOBUZZ Season Standings
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">FTC 30451 • Apex Warriors</h1>
              <p className={`text-xs sm:text-sm mt-0.5 ${ui.sec}`}>
                Troy, Michigan • OCCRA Undefeated (10-0-0) • Competition &amp; Practice Command Center
              </p>
            </div>
          </div>
          <div className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border ${ui.sub}`}>
            <div className="text-right">
              <div className={`text-[10px] font-bold uppercase ${ui.muted}`}>Locked Spec</div>
              <div className="text-xs sm:text-sm font-extrabold">2525 RPM • FF + PID</div>
            </div>
            <Cpu className="w-5 h-5 text-[#B92219]" />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-500/20">
          <div className={`p-3 rounded-xl border ${ui.sub}`}>
            <div className={`text-xs font-semibold ${ui.muted}`}>OCCRA League Division</div>
            <div className="text-lg font-extrabold text-emerald-500 mt-0.5">#7 of 27</div>
            <div className={`text-[11px] ${ui.sec}`}>10-0-0 • 3.80 RP • 11-5 (33–129 pts)</div>
          </div>
          <div className={`p-3 rounded-xl border ${ui.sub}`}>
            <div className={`text-xs font-semibold ${ui.muted}`}>Southgate Qualifier</div>
            <div className="text-lg font-extrabold text-blue-500 mt-0.5">#24 of 29</div>
            <div className={`text-[11px] ${ui.sec}`}>High Match: 124 pts</div>
          </div>
          <div className={`p-3 rounded-xl border ${ui.sub}`}>
            <div className={`text-xs font-semibold ${ui.muted}`}>Shots Logged by Robot</div>
            <div className="text-lg font-extrabold mt-0.5">{telemetryStats.shots.toLocaleString()}</div>
            <div className={`text-[11px] ${ui.sec}`}>{telemetryStats.hours.toFixed(1)} h of practice logs</div>
          </div>
          <div className={`p-3 rounded-xl border ${ui.sub}`}>
            <div className={`text-xs font-semibold ${ui.muted}`}>Practice Telemetry</div>
            <div className="text-lg font-extrabold mt-0.5">{telemetrySessions.length} Sessions</div>
            <div className={`text-[11px] ${ui.sec}`}>{telemetryStats.range}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-slate-500/20">
          <a
            href="https://ftcscout.org/teams/30451"
            target="_blank"
            rel="noreferrer"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border ${ui.sub} hover:border-[#B92219]`}
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#B92219]" /> FTCScout 30451
          </a>
          <a
            href="https://www.ftcstats.org/2027/michigan.html"
            target="_blank"
            rel="noreferrer"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border ${ui.sub} hover:border-blue-500`}
          >
            <ExternalLink className="w-3.5 h-3.5 text-blue-500" /> FTCStats Michigan
          </a>
          <a
            href="https://ftc-events.firstinspires.org/2026/team/30451"
            target="_blank"
            rel="noreferrer"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border ${ui.sub} hover:border-emerald-500`}
          >
            <ExternalLink className="w-3.5 h-3.5 text-emerald-500" /> FIRST Events
          </a>
        </div>
      </div>

      <LiveSchedule ui={ui} onPlanAuton={planAuton} compact />

      {upcomingMatches.length === 0 ? (
        <div className={`border rounded-2xl p-5 shadow-sm ${isDark ? 'bg-slate-900 border-[#B92219]/40' : 'bg-red-50/60 border-red-200'}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#B92219] text-white">
                <Activity className="w-3.5 h-3.5" /> Off-Week / Practice Ready
              </span>
              <h2 className="text-lg font-extrabold">No Matches Scheduled Today — Shop &amp; Telemetry Focus</h2>
              <p className={`text-xs sm:text-sm ${ui.sec}`}>
                Flywheel tuned at <strong>2525 RPM</strong> (P=100, I=0.5, D=0.5, FF=0.4975), Tilt <strong>0.395</strong>, AprilTags <strong>34–36 @ 50–56 in</strong>.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                onClick={() => setActiveTab('progress')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#B92219] hover:bg-red-700 text-white text-xs sm:text-sm font-bold"
              >
                <TrendingUp className="w-4 h-4" /> Progress &amp; Logs
              </button>
              <button
                onClick={() => setActiveTab('field')}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold ${ui.card}`}
              >
                <MapPin className="w-4 h-4 text-blue-500" /> Field Map
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className={`border rounded-2xl p-5 shadow-sm ${ui.card}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold uppercase text-[#B92219]">Next Scheduled Match</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/20 text-amber-500">
              {upcomingMatches[0].id} • {upcomingMatches[0].time} ({upcomingMatches[0].status})
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-base font-extrabold">
                {upcomingMatches[0].alliance} Alliance w/ {upcomingMatches[0].partner}
              </div>
              <p className={`text-xs sm:text-sm ${ui.sec}`}>{upcomingMatches[0].strategy}</p>
            </div>
            <button
              onClick={() => setActiveTab('matches')}
              className="px-4 py-2 rounded-xl bg-[#B92219] text-white text-xs sm:text-sm font-bold"
            >
              Open Schedule
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className={`border rounded-2xl p-5 shadow-sm space-y-3 ${ui.card}`}>
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm sm:text-base flex items-center gap-2">
              <Search className="w-4 h-4 text-[#B92219]" /> Live FTCScout Team Lookup
            </h3>
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${ui.sub}`}>
              {lookupData ? lookupData.source : 'Type a team number'}
            </span>
          </div>
          <form onSubmit={handleLookupTeam} className="flex gap-2">
            <input
              type="text"
              placeholder="Team # (e.g. 30451, 14284)"
              value={lookupNum}
              onChange={(e) => setLookupNum(e.target.value)}
              className={`flex-1 px-3 py-2 rounded-xl border text-xs sm:text-sm ${ui.input}`}
            />
            <button
              type="submit"
              disabled={lookupBusy}
              className="px-4 py-2 rounded-xl bg-[#B92219] text-white text-xs sm:text-sm font-bold disabled:opacity-50"
            >
              {lookupBusy ? 'Searching...' : 'Lookup'}
            </button>
          </form>
          {lookupData && (
          <div className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${ui.sub}`}>
            <div>
              <div className="font-extrabold text-sm">
                FTC {lookupData.number} • {lookupData.name}
              </div>
              <div className={`text-xs ${ui.sec}`}>{lookupData.location}</div>
            </div>
            <div className="text-right">
              <div className="text-xs font-extrabold text-emerald-500">{lookupData.opr}</div>
              <div className={`text-[11px] ${ui.muted}`}>{lookupData.record}</div>
            </div>
          </div>
          )}
        </div>

        <div className={`border rounded-2xl p-5 shadow-sm space-y-3 ${ui.card}`}>
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm sm:text-base flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" /> Recent BIOBUZZ Match Results
            </h3>
            <button
              onClick={() => setActiveTab('matches')}
              className="text-xs font-bold text-[#B92219] hover:underline inline-flex items-center gap-1"
            >
              Schedule <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-2">
            {matches.slice(0, 3).map((m) => (
              <div key={m.id} className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${ui.sub}`}>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-extrabold">{m.id}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      m.alliance === 'Red' ? 'bg-red-500/15 text-red-500' : 'bg-blue-500/15 text-blue-500'
                    }`}
                  >
                    {m.alliance}
                  </span>
                  <span className={`text-xs truncate ${ui.sec}`}>w/ {m.partner}</span>
                </div>
                <span className="text-xs font-extrabold text-emerald-500 shrink-0">
                  {m.status === 'Completed' ? `${m.scoreUs} – ${m.scoreThem}` : m.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  // ==========================================================================
  // RENDER: MATCHES TAB
  // ==========================================================================
  const renderMatches = () => (
    <div className="space-y-4">
      <LiveSchedule ui={ui} onPlanAuton={planAuton} />
      <div className={`border rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-3 ${ui.card}`}>
        <div>
          <h2 className="text-lg font-extrabold">Day Match Schedule Planner</h2>
          <p className={`text-xs ${ui.sec}`}>Tap status pill to cycle Upcoming → Queuing Now → Completed</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowPasteModal(true)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold ${ui.sub}`}
          >
            <FileSpreadsheet className="w-4 h-4 text-blue-500" /> Paste Schedule
          </button>
          <button
            onClick={() => setShowAddMatchModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#B92219] text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" /> Add Match
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {matches.map((m) => (
          <div key={m.id} className={`border rounded-2xl p-4 sm:p-5 shadow-sm space-y-3 ${ui.card}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-sm font-extrabold px-2.5 py-1 rounded-lg border ${ui.sub}`}>{m.id}</span>
                <span
                  className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${
                    m.alliance === 'Red' ? 'bg-red-500/15 text-red-500' : 'bg-blue-500/15 text-blue-500'
                  }`}
                >
                  {m.alliance} Alliance
                </span>
                <span className={`text-xs ${ui.muted}`}>
                  {m.time} • {m.field}
                </span>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${ui.sub}`}>🔋 {m.battery}</span>
              </div>

              <button
                onClick={() => {
                  if (m.status === 'Upcoming') {
                    const up = matches.map((x) => (x.id === m.id ? { ...x, status: 'Queuing Now' } : x));
                    setMatches(up);
                    saveAndSync({ matches: up });
                  } else if (m.status === 'Queuing Now') {
                    setScoreModalId(m.id);
                    setScoreForm({ us: String(m.scoreUs || 128), them: String(m.scoreThem || 104) });
                  } else {
                    const up = matches.map((x) => (x.id === m.id ? { ...x, status: 'Upcoming' } : x));
                    setMatches(up);
                    saveAndSync({ matches: up });
                  }
                }}
                className={`text-xs font-extrabold px-3 py-1 rounded-full border ${
                  m.status === 'Completed'
                    ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                    : m.status === 'Queuing Now'
                    ? 'bg-amber-500/20 text-amber-500 border-amber-500/40 animate-pulse'
                    : 'bg-blue-500/15 text-blue-500 border-blue-500/30'
                }`}
              >
                {m.status === 'Completed' ? `Final: ${m.scoreUs} – ${m.scoreThem}` : m.status}
              </button>
            </div>

            <div className="text-sm font-bold">
              Partner: {m.partner} <span className={`font-normal text-xs ${ui.muted}`}>• Opp: {m.opponents}</span>
            </div>
            <p className={`text-xs sm:text-sm ${ui.sec}`}>{m.strategy}</p>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-500/20">
              <button
                onClick={() => {
                  setFieldAlliance(m.alliance);
                  setFieldPartnerTag((m.partner || '').replace(/[^0-9]/g, '').slice(0, 5) || '14284');
                  setActiveTab('field');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border ${ui.sub} hover:border-blue-500`}
              >
                <MapPin className="w-3.5 h-3.5 text-blue-500" /> Field Map
              </button>
              <button
                onClick={() => {
                  const pNum = (m.partner || '').replace(/[^0-9]/g, '').slice(0, 5);
                  setScoutInput({ ...scoutInput, matchNum: m.id, teamNumber: pNum });
                  setScoutView('wizard');
                  setActiveTab('scout');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border ${ui.sub} hover:border-[#B92219]`}
              >
                <ClipboardCheck className="w-3.5 h-3.5 text-[#B92219]" /> Scout Match
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // ==========================================================================
  // RENDER: SCOUT TAB
  // ==========================================================================
  const renderScout = () => (
    <div className="space-y-5">
      <div className={`border rounded-2xl p-5 shadow-sm ${ui.card}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-extrabold">BIOBUZZ Stand Scouting &amp; Leaderboard</h2>
            <p className={`text-xs ${ui.sec}`}>Hive Tips (+20), Bottom Nectar (+5), Park (+5), Leave (+3), Flowers (+2), Garden (+1)</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setScoutView('wizard')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold ${
                scoutView === 'wizard' ? 'bg-[#B92219] text-white' : `${ui.sub} ${ui.sec}`
              }`}
            >
              4-Step Wizard
            </button>
            <button
              onClick={() => setScoutView('board')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold ${
                scoutView === 'board' ? 'bg-[#B92219] text-white' : `${ui.sub} ${ui.sec}`
              }`}
            >
              Leaderboard ({scoutReports.length})
            </button>
          </div>
        </div>

        {scoutSavedToast && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Scouting report saved on this device. Send it to the pit with Team Share → Show a QR.
          </div>
        )}

        {scoutError && (
          <div className="mb-4 p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 text-xs font-bold">{scoutError}</div>
        )}

        {scoutView === 'wizard' ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="grid grid-cols-4 gap-2 flex-1 mr-3">
                {['1. Info', '2. Auto', '3. TeleOp', '4. Endgame'].map((lbl, i) => (
                  <button
                    key={lbl}
                    onClick={() => setScoutStep(i + 1)}
                    className={`py-2 px-2 rounded-xl text-xs font-extrabold border ${
                      scoutStep === i + 1
                        ? 'bg-[#B92219] text-white border-[#B92219]'
                        : scoutStep > i + 1
                        ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                        : `${ui.sub} ${ui.muted}`
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <span className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 shrink-0">
                {scoutTotalPoints} pts
              </span>
            </div>

            {scoutStep === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={`block text-xs font-bold mb-1 ${ui.sec}`}>Team Number *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="e.g. 23590"
                    value={scoutInput.teamNumber}
                    onChange={(e) => setScoutInput({ ...scoutInput, teamNumber: e.target.value })}
                    className={`w-full px-3 py-2.5 rounded-xl border text-sm ${ui.input}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-1 ${ui.sec}`}>Team Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Wildfire"
                    value={scoutInput.teamName}
                    onChange={(e) => setScoutInput({ ...scoutInput, teamName: e.target.value })}
                    className={`w-full px-3 py-2.5 rounded-xl border text-sm ${ui.input}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-1 ${ui.sec}`}>Match #</label>
                  <input
                    type="text"
                    placeholder="e.g. Q12"
                    value={scoutInput.matchNum}
                    onChange={(e) => setScoutInput({ ...scoutInput, matchNum: e.target.value })}
                    className={`w-full px-3 py-2.5 rounded-xl border text-sm ${ui.input}`}
                  />
                </div>
              </div>
            )}

            {scoutStep === 2 && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setScoutInput({ ...scoutInput, autoLeave: !scoutInput.autoLeave })}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold ${
                      scoutInput.autoLeave ? 'bg-emerald-600 text-white border-emerald-600' : `${ui.sub} ${ui.sec}`
                    }`}
                  >
                    {scoutInput.autoLeave ? '✓ ' : ''}Auto Leave (+3)
                  </button>
                  <button
                    type="button"
                    onClick={() => setScoutInput({ ...scoutInput, autoPark: !scoutInput.autoPark })}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold ${
                      scoutInput.autoPark ? 'bg-blue-600 text-white border-blue-600' : `${ui.sub} ${ui.sec}`
                    }`}
                  >
                    {scoutInput.autoPark ? '✓ ' : ''}Auto Park (+5)
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { key: 'autoHiveTip', label: 'Hive Tips (+20)', max: 5 },
                    { key: 'autoFlowers', label: 'Flowers (+2)', max: 10 },
                    { key: 'autoNectar', label: 'Nectar (+5)', max: 6 },
                    { key: 'autoGarden', label: 'Garden (+1)', max: 8 }
                  ].map((f) => (
                    <div key={f.key} className={`p-3 rounded-xl border ${ui.sub}`}>
                      <div className="text-xs font-bold mb-1">{f.label}</div>
                      <input
                        type="number"
                        min="0"
                        max={f.max}
                        value={scoutInput[f.key]}
                        onChange={(e) =>
                          setScoutInput({ ...scoutInput, [f.key]: Math.max(0, parseInt(e.target.value, 10) || 0) })
                        }
                        className={`w-full px-2.5 py-1.5 rounded-lg border text-sm font-extrabold ${ui.input}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {scoutStep === 3 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { key: 'teleopHiveTip', label: 'Hive Tips (+20)', max: 12 },
                  { key: 'teleopFlowers', label: 'Flowers (+2)', max: 25 },
                  { key: 'teleopNectar', label: 'Bottom Nectar (+5)', max: 15 },
                  { key: 'teleopGarden', label: 'Garden (+1)', max: 20 }
                ].map((f) => (
                  <div key={f.key} className={`p-3 rounded-xl border ${ui.sub}`}>
                    <div className="text-xs font-bold mb-1">{f.label}</div>
                    <input
                      type="number"
                      min="0"
                      max={f.max}
                      value={scoutInput[f.key]}
                      onChange={(e) =>
                        setScoutInput({ ...scoutInput, [f.key]: Math.max(0, parseInt(e.target.value, 10) || 0) })
                      }
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-sm font-extrabold ${ui.input}`}
                    />
                  </div>
                ))}
              </div>
            )}

            {scoutStep === 4 && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setScoutInput({ ...scoutInput, endgamePark: !scoutInput.endgamePark })}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold ${
                      scoutInput.endgamePark ? 'bg-emerald-600 text-white border-emerald-600' : `${ui.sub} ${ui.sec}`
                    }`}
                  >
                    {scoutInput.endgamePark ? '✓ ' : ''}Endgame Park (+5)
                  </button>
                  <button
                    type="button"
                    onClick={() => setScoutInput({ ...scoutInput, swarmRP: !scoutInput.swarmRP })}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold ${
                      scoutInput.swarmRP ? 'bg-blue-600 text-white border-blue-600' : `${ui.sub} ${ui.sec}`
                    }`}
                  >
                    {scoutInput.swarmRP ? '✓ ' : ''}Swarm RP
                  </button>
                  <button
                    type="button"
                    onClick={() => setScoutInput({ ...scoutInput, pollinatorRP: !scoutInput.pollinatorRP })}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold ${
                      scoutInput.pollinatorRP ? 'bg-amber-600 text-white border-amber-600' : `${ui.sub} ${ui.sec}`
                    }`}
                  >
                    {scoutInput.pollinatorRP ? '✓ ' : ''}Pollinator RP
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Scouting notes (intake speed, shooter accuracy, defense)..."
                  value={scoutInput.notes}
                  onChange={(e) => setScoutInput({ ...scoutInput, notes: e.target.value })}
                  className={`w-full px-3 py-2.5 rounded-xl border text-sm ${ui.input}`}
                />
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-500/20">
              <button
                type="button"
                disabled={scoutStep === 1}
                onClick={() => setScoutStep((s) => Math.max(1, s - 1))}
                className={`px-4 py-2 rounded-xl border text-xs font-bold disabled:opacity-40 ${ui.sub}`}
              >
                Back
              </button>
              {scoutStep < 4 ? (
                <button
                  type="button"
                  onClick={() => setScoutStep((s) => Math.min(4, s + 1))}
                  className="px-5 py-2 rounded-xl bg-[#B92219] text-white text-xs font-bold"
                >
                  Next Step
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const tn = String(scoutInput.teamNumber || '').replace(/[^0-9]/g, '');
                    if (!tn) {
                      setScoutError('Enter the team number in step 1 before submitting.');
                      setScoutStep(1);
                      return;
                    }
                    setScoutError('');
                    const entry = {
                      ...scoutInput,
                      id: `sr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                      teamNumber: tn,
                      teamName: scoutInput.teamName || '',
                      totalPoints: scoutTotalPoints,
                      notes: scoutInput.notes || ''
                    };
                    const updated = [entry, ...scoutReports];
                    setScoutReports(updated);
                    setScoutInput({ ...BLANK_SCOUT, matchNum: scoutInput.matchNum });   // fresh form for the next robot, same match
                    setScoutStep(1);
                    setScoutSavedToast(true);
                    saveAndSync({ scoutReports: updated });
                    setTimeout(() => setScoutSavedToast(false), 3000);
                  }}
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                >
                  Submit ({scoutTotalPoints} pts)
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                onClick={() => {
                  const csvHeader = 'Team,Name,Match,TotalPts,AutoHive,TeleopHive,SwarmRP,PollinatorRP,Notes\n';
                  const csvBody = scoutReports
                    .map(
                      (r) =>
                        `${r.teamNumber},"${r.teamName || ''}",${r.matchNum},${r.totalPoints},${r.autoHiveTip},${r.teleopHiveTip},${r.swarmRP},${r.pollinatorRP},"${(r.notes || '').replace(/"/g, '""')}"`
                    )
                    .join('\n');
                  const blob = new Blob([csvHeader + csvBody], { type: 'text/csv' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'FTC30451_Scouting.csv';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold ${ui.sub} hover:border-emerald-500`}
              >
                <Download className="w-4 h-4 text-emerald-500" /> Export CSV
              </button>
            </div>
            {[...scoutReports]
              .sort((a, b) => b.totalPoints - a.totalPoints)
              .map((r, i) => (
                <div key={r.id} className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${ui.sub}`}>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#B92219] text-white text-xs font-extrabold">#{i + 1}</span>
                      <span className="font-extrabold text-sm">
                        FTC {r.teamNumber} {r.teamName ? `• ${r.teamName}` : ''}
                      </span>
                      <span className={`text-xs ${ui.muted}`}>({r.matchNum})</span>
                    </div>
                    <p className={`text-xs mt-1 ${ui.sec}`}>{r.notes}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500">{r.totalPoints} pts</span>
                    {r.swarmRP && <span className="px-2 py-1 rounded-lg bg-blue-500/15 text-blue-500">Swarm</span>}
                    {r.pollinatorRP && <span className="px-2 py-1 rounded-lg bg-amber-500/15 text-amber-500">Pollinator</span>}
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );

  // ==========================================================================
  // RENDER: FIELD MAP TAB
  // ==========================================================================
  const renderField = () => (
    <div className={`border rounded-2xl p-5 shadow-sm space-y-4 ${ui.card}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold">12ft × 12ft BIOBUZZ Virtual Field Map</h2>
          <p className={`text-xs ${ui.sec}`}>Partner Team #{fieldPartnerTag} • Drop pins or draw paths</p>
        </div>
        <div className={`inline-flex p-1 rounded-xl border ${ui.sub}`}>
          {['Red', 'Blue'].map((al) => (
            <button
              key={al}
              onClick={() => setFieldAlliance(al)}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold ${
                fieldAlliance === al
                  ? al === 'Red'
                    ? 'bg-[#B92219] text-white'
                    : 'bg-blue-600 text-white'
                  : ui.sec
              }`}
            >
              {al} Alliance
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setFieldMode('pin')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
              fieldMode === 'pin' ? 'bg-slate-800 text-white border-slate-700' : `${ui.sub} ${ui.sec}`
            }`}
          >
            Drop Pin
          </button>
          <button
            onClick={() => setFieldMode('draw')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
              fieldMode === 'draw' ? 'bg-slate-800 text-white border-slate-700' : `${ui.sub} ${ui.sec}`
            }`}
          >
            Draw Path
          </button>
          {fieldMode === 'pin' &&
            Object.keys(pinPalette).map((p) => (
              <button
                key={p}
                onClick={() => setSelectedPinType(p)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                  selectedPinType === p ? 'text-white border-transparent' : `${ui.sub} ${ui.sec}`
                }`}
                style={selectedPinType === p ? { backgroundColor: pinPalette[p] } : {}}
              >
                {p}
              </button>
            ))}
        </div>
        <div className="flex gap-1.5">
          <button
            onClick={() => {
              if (fieldMode === 'draw' && fieldStrokes.length > 0) setFieldStrokes(fieldStrokes.slice(0, -1));
              else if (fieldPins.length > 0) setFieldPins(fieldPins.slice(0, -1));
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold ${ui.sub}`}
          >
            <Undo2 className="w-3.5 h-3.5" /> Undo
          </button>
          <button
            onClick={() => {
              setFieldPins([]);
              setFieldStrokes([]);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold text-red-500 ${ui.sub}`}
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear
          </button>
        </div>
      </div>

      <div className="relative w-full aspect-square max-h-[410px] mx-auto rounded-2xl border-2 border-slate-500/40 overflow-hidden bg-slate-900 select-none">
        <svg
          ref={svgFieldRef}
          viewBox="0 0 100 100"
          className="w-full h-full touch-none cursor-crosshair"
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const pt = {
              x: Math.max(4, Math.min(96, Math.round(((e.clientX - rect.left) / rect.width) * 100))),
              y: Math.max(4, Math.min(96, Math.round(((e.clientY - rect.top) / rect.height) * 100)))
            };
            if (fieldMode === 'pin') {
              setFieldPins([...fieldPins, { x: pt.x, y: pt.y, type: selectedPinType, label: selectedPinType }]);
            } else {
              setDrawingNow(true);
              setFieldStrokes([...fieldStrokes, [pt]]);
            }
          }}
          onPointerMove={(e) => {
            if (!drawingNow || fieldMode !== 'draw') return;
            const rect = e.currentTarget.getBoundingClientRect();
            const pt = {
              x: Math.max(4, Math.min(96, Math.round(((e.clientX - rect.left) / rect.width) * 100))),
              y: Math.max(4, Math.min(96, Math.round(((e.clientY - rect.top) / rect.height) * 100)))
            };
            setFieldStrokes((prev) => {
              const copy = [...prev];
              copy[copy.length - 1] = [...copy[copy.length - 1], pt];
              return copy;
            });
          }}
          onPointerUp={() => setDrawingNow(false)}
        >
          <defs>
            <pattern id="tiles6x6" width="16.666" height="16.666" patternUnits="userSpaceOnUse">
              <rect width="16.666" height="16.666" fill="#1E293B" stroke="#334155" strokeWidth="0.4" />
            </pattern>
          </defs>
          <rect width="100" height="100" fill="url(#tiles6x6)" />
          <line x1="50" y1="0" x2="50" y2="100" stroke="#64748B" strokeWidth="0.6" strokeDasharray="2,2" />
          <rect x="3" y="14" width="14" height="22" rx="2" fill="rgba(239,68,68,0.2)" stroke="#EF4444" strokeWidth="0.6" />
          <text x="10" y="26" textAnchor="middle" fontSize="2.4" fill="#FCA5A5" fontWeight="bold">RED START</text>
          <rect x="83" y="14" width="14" height="22" rx="2" fill="rgba(59,130,246,0.2)" stroke="#3B82F6" strokeWidth="0.6" />
          <text x="90" y="26" textAnchor="middle" fontSize="2.4" fill="#93C5FD" fontWeight="bold">BLUE START</text>
          <polygon points="50,36 60,50 50,64 40,50" fill="rgba(245,158,11,0.25)" stroke="#F59E0B" strokeWidth="0.9" />
          <text x="50" y="51" textAnchor="middle" fontSize="2.5" fill="#FDE68A" fontWeight="bold">HIVE +20</text>
          <circle cx="32" cy="34" r="3.5" fill="rgba(16,185,129,0.25)" stroke="#10B981" strokeWidth="0.5" />
          <circle cx="68" cy="34" r="3.5" fill="rgba(16,185,129,0.25)" stroke="#10B981" strokeWidth="0.5" />
          <circle cx="32" cy="66" r="3.5" fill="rgba(16,185,129,0.25)" stroke="#10B981" strokeWidth="0.5" />
          <circle cx="68" cy="66" r="3.5" fill="rgba(16,185,129,0.25)" stroke="#10B981" strokeWidth="0.5" />
          <rect x="3" y="78" width="18" height="18" rx="2" fill="rgba(16,185,129,0.16)" stroke="#10B981" strokeWidth="0.5" />
          <text x="12" y="88" textAnchor="middle" fontSize="2.3" fill="#6EE7B7" fontWeight="bold">RED GARDEN</text>
          <rect x="79" y="78" width="18" height="18" rx="2" fill="rgba(16,185,129,0.16)" stroke="#10B981" strokeWidth="0.5" />
          <text x="88" y="88" textAnchor="middle" fontSize="2.3" fill="#6EE7B7" fontWeight="bold">BLUE GARDEN</text>

          {fieldStrokes.map((st, idx) =>
            st.length > 1 ? (
              <path
                key={idx}
                d={st.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')}
                fill="none"
                stroke="#FACC15"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            ) : null
          )}
          {fieldPins.map((p, i) => (
            <g key={i} transform={`translate(${p.x}, ${p.y})`}>
              <circle r="3.6" fill={pinPalette[p.type] || '#B92219'} stroke="#FFFFFF" strokeWidth="0.7" />
              <text y="1.1" textAnchor="middle" fontSize="2.5" fontWeight="bold" fill="#FFFFFF">{i + 1}</text>
              <text y="6.3" textAnchor="middle" fontSize="2.2" fontWeight="bold" fill="#F8FAFC">{p.label}</text>
            </g>
          ))}
        </svg>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          placeholder="Strategy Plan Title (e.g. Q-38 Partner 14284 Auto)"
          value={planTitle}
          onChange={(e) => setPlanTitle(e.target.value)}
          className={`flex-1 min-w-[200px] px-3 py-2 rounded-xl border text-xs sm:text-sm ${ui.input}`}
        />
        <button
          onClick={() => {
            const p = {
              id: `plan-${Date.now()}`,
              name: planTitle.trim() || `${fieldAlliance} Plan #${fieldPlans.length + 1}`,
              alliance: fieldAlliance,
              partner: fieldPartnerTag,
              pins: fieldPins,
              strokes: fieldStrokes
            };
            const updated = [p, ...fieldPlans];
            setFieldPlans(updated);
            setPlanTitle('');
            saveAndSync({ fieldPlans: updated });
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-bold"
        >
          <Save className="w-4 h-4" /> Save Strategy Plan
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {fieldPlans.map((pl) => (
          <button
            key={pl.id}
            onClick={() => {
              setFieldAlliance(pl.alliance);
              setFieldPartnerTag(pl.partner || '14284');
              setFieldPins(pl.pins || []);
              setFieldStrokes(pl.strokes || []);
            }}
            className={`text-left p-3 rounded-xl border flex items-center justify-between ${ui.sub} hover:border-[#B92219]`}
          >
            <div>
              <div className="text-xs font-extrabold">{pl.name}</div>
              <div className={`text-[11px] ${ui.sec}`}>
                {pl.alliance} • Partner #{pl.partner} • {(pl.pins || []).length} pins
              </div>
            </div>
            <span className="text-xs font-bold text-[#B92219]">Load</span>
          </button>
        ))}
      </div>
    </div>
  );

  // ==========================================================================
  // RENDER: PROGRESS & TELEMETRY TAB
  // ==========================================================================
  const renderProgress = () => (
    <ProgressTab sessions={telemetrySessions} onChange={updateTelemetry} ui={ui} isDark={isDark} />
  );

  // ==========================================================================
  // RENDER: PIT & BATTERY ROTATION TAB
  // ==========================================================================
  const renderPit = () => (
    <div className="space-y-5">
      <div className={`border rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4 ${isDark ? 'bg-slate-900 border-emerald-500/40' : 'bg-emerald-50/70 border-emerald-200'}`}>
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-emerald-600 text-white">
            <BatteryCharging className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-extrabold uppercase text-emerald-500">Next Up Competition Battery</div>
            <div className="text-xl font-extrabold">
              {nextUpBattery.label}{nextUpBattery.voltage ? ` • ${nextUpBattery.voltage}` : ' • enter voltage below'}
            </div>
            <div className={`text-xs ${ui.sec}`}>Highest-voltage Ready pack for 2525 RPM FF spin-up</div>
          </div>
        </div>
        <span className="px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-emerald-600 text-white">
          {nextUpBattery.status}
        </span>
      </div>

      <div className={`border rounded-2xl p-5 shadow-sm ${ui.card}`}>
        <h2 className="text-lg font-extrabold mb-1">Battery Rotation Manager</h2>
        <p className={`text-xs mb-4 ${ui.sec}`}>Tap status pill to cycle Ready → In Robot → Charging → Resting</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {batteries.map((b) => {
            const order = ['Ready', 'In Robot', 'Charging', 'Resting'];
            const next = order[(order.indexOf(b.status) + 1) % order.length];
            return (
              <div key={b.id} className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${ui.sub}`}>
                <div className="space-y-1">
                  <div className="font-extrabold text-sm">{b.label}</div>
                  <div className="flex items-center gap-2 text-xs">
                    <input
                      type="text"
                      value={b.voltage}
                      onChange={(e) => {
                        const up = batteries.map((x) => (x.id === b.id ? { ...x, voltage: e.target.value } : x));
                        setBatteries(up);
                        saveAndSync({ batteries: up });
                      }}
                      className={`w-20 px-2 py-0.5 rounded border text-xs font-bold ${ui.input}`}
                    />
                    <button
                      onClick={() => {
                        const up = batteries.map((x) => (x.id === b.id ? { ...x, cycles: (x.cycles || 0) + 1 } : x));
                        setBatteries(up);
                        saveAndSync({ batteries: up });
                      }}
                      className={`px-2 py-0.5 rounded border text-xs font-bold ${ui.card}`}
                    >
                      {b.cycles} cycles (+1)
                    </button>
                  </div>
                </div>
                <button
                  onClick={() => {
                    const up = batteries.map((x) => (x.id === b.id ? { ...x, status: next } : x));
                    setBatteries(up);
                    saveAndSync({ batteries: up });
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold ${
                    b.status === 'Ready'
                      ? 'bg-emerald-600 text-white'
                      : b.status === 'In Robot'
                      ? 'bg-[#B92219] text-white'
                      : b.status === 'Charging'
                      ? 'bg-amber-500/20 text-amber-500 border border-amber-500/40'
                      : 'bg-blue-500/15 text-blue-500 border border-blue-500/30'
                  }`}
                >
                  {b.status}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className={`border rounded-2xl p-5 shadow-sm ${ui.card}`}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-extrabold">BIOBUZZ Pre-Match Checklist</h3>
          <span className="text-xs font-bold text-emerald-500">
            {checklist.filter((c) => c.done).length}/{checklist.length} Checked
          </span>
        </div>
        <div className="space-y-2">
          {checklist.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                const up = checklist.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c));
                setChecklist(up);
                saveAndSync({ checklist: up });
              }}
              className={`w-full text-left p-3 rounded-xl border flex items-center gap-3 ${
                item.done ? 'bg-emerald-500/10 border-emerald-500/30' : ui.sub
              }`}
            >
              <CheckCircle2 className={`w-5 h-5 shrink-0 ${item.done ? 'text-emerald-500' : 'text-slate-400'}`} />
              <span className={`text-xs sm:text-sm font-medium ${item.done ? 'line-through opacity-70' : ''}`}>
                {item.text}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  // ==========================================================================
  // RENDER: GUIDE TAB
  // ==========================================================================
  const renderGuide = () => {
    const cards = [
      {
        role: 'Drive Team',
        title: '1. Morning Check-In & Alliance Sync',
        desc: 'Load day matches in Matches tab, assign Ready batteries >= 13.4V, and align Limelight on Tags 34–36 @ 54 in.',
        jumpTab: 'matches',
        jumpLabel: 'Open Matches'
      },
      {
        role: 'Scouts',
        title: '2. 4-Step Stand Scouting',
        desc: 'Record Auto Hive Tips (+20), Leave (+3), TeleOp Flowers (+2), Nectar (+5), Garden (+1), and RPs. Export CSV for Alliance Selection.',
        jumpTab: 'scout',
        jumpLabel: 'Open Scout'
      },
      {
        role: 'Drive Team',
        title: '3. Partner Field Whiteboard',
        desc: 'Drop numbered Start, Collect, Score Hive, and Park pins on the 12x12 field map with alliance partners 2 matches ahead.',
        jumpTab: 'field',
        jumpLabel: 'Open Field Map'
      },
      {
        role: 'Pit Crew',
        title: '4. Pit Battery & Telemetry Logs',
        desc: 'Rotate fresh packs in Pit tab and bulk-upload new biobuzz_log_*.csv runs into Progress tab.',
        jumpTab: 'progress',
        jumpLabel: 'Open Progress'
      }
    ];
    const shown = guideRole === 'All Roles' ? cards : cards.filter((c) => c.role === guideRole);

    return (
      <div className="space-y-5">
        <div className={`border rounded-2xl p-5 shadow-sm space-y-4 ${ui.card}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">Competition-Day Playbook &amp; App Guide</h2>
              <p className={`text-xs ${ui.sec}`}>Role-based quick actions + official BIOBUZZ scoring values</p>
            </div>
            <div className={`inline-flex flex-wrap p-1 rounded-xl border ${ui.sub}`}>
              {['All Roles', 'Drive Team', 'Scouts', 'Pit Crew'].map((r) => (
                <button
                  key={r}
                  onClick={() => setGuideRole(r)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    guideRole === r ? 'bg-[#B92219] text-white' : ui.sec
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {shown.map((c) => (
              <div key={c.title} className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${ui.sub}`}>
                <div>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-[#B92219]/15 text-[#B92219]">
                    {c.role}
                  </span>
                  <div className="font-extrabold text-sm mt-1.5">{c.title}</div>
                  <p className={`text-xs mt-1 ${ui.sec}`}>{c.desc}</p>
                </div>
                <button
                  onClick={() => setActiveTab(c.jumpTab)}
                  className="self-start inline-flex items-center gap-1 text-xs font-extrabold text-[#B92219] hover:underline"
                >
                  {c.jumpLabel} <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className={`border rounded-2xl p-5 shadow-sm ${ui.card}`}>
          <h3 className="font-extrabold text-base mb-3">BIOBUZZ Official Scoring Quick-Reference</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center">
            {[
              { name: 'Hive Tip', pts: '+20 pts' },
              { name: 'Bottom Nectar', pts: '+5 pts' },
              { name: 'Auto / End Park', pts: '+5 pts' },
              { name: 'Auto Leave', pts: '+3 pts' },
              { name: 'Flower / Cell', pts: '+2 pts' },
              { name: 'Garden', pts: '+1 pt' }
            ].map((s) => (
              <div key={s.name} className={`p-3 rounded-xl border ${ui.sub}`}>
                <div className="text-sm font-extrabold text-[#B92219]">{s.pts}</div>
                <div className={`text-xs font-semibold mt-0.5 ${ui.sec}`}>{s.name}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const navTabs = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'matches', label: 'Matches', icon: Calendar },
    { id: 'scout', label: 'Scout', icon: ClipboardCheck },
    { id: 'auton', label: 'Auton', icon: Bot },
    { id: 'field', label: 'Field', icon: MapPin },
    { id: 'progress', label: 'Progress', icon: TrendingUp },
    { id: 'pit', label: 'Pit', icon: Wrench },
    { id: 'guide', label: 'Guide', icon: BookOpen }
  ];

  return (
    <div className={`min-h-screen flex flex-col pb-24 transition-colors duration-200 ${ui.bg}`}>
      <header className={`sticky top-0 z-30 backdrop-blur border-b ${ui.header}`}>
        <div className="max-w-5xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <ApexLogo width={36} height={42} />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-black tracking-tight truncate">
                FTC 30451 • Apex Warriors
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-500 truncate">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="truncate">Saved on this device • Works offline</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              aria-label="Toggle Light or Dark Mode"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold ${ui.card} hover:border-[#B92219]`}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
              <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
            </button>
            <button
              onClick={() => setShowShareModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#B92219] hover:bg-red-700 text-white text-xs font-bold shadow-sm"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Team Share</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-4 pt-5">
        {activeTab === 'home' && renderHome()}
        {activeTab === 'matches' && renderMatches()}
        {activeTab === 'scout' && renderScout()}
        {activeTab === 'auton' && <AutonTab ui={ui} isDark={isDark} initialAlliance={autonAlliance} />}
        {activeTab === 'field' && renderField()}
        {activeTab === 'progress' && renderProgress()}
        {activeTab === 'pit' && renderPit()}
        {activeTab === 'guide' && renderGuide()}
      </main>

      <nav className={`fixed bottom-0 inset-x-0 z-30 backdrop-blur border-t shadow-lg ${ui.nav}`}>
        <div className="max-w-5xl mx-auto px-1 sm:px-4 h-16 grid grid-cols-8 items-center">
          {navTabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
                  active ? 'text-[#B92219] font-extrabold' : `${ui.muted} font-medium`
                }`}
              >
                <div className={`p-1.5 rounded-xl ${active ? 'bg-[#B92219]/15 text-[#B92219]' : ''}`}>
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <span className="text-[10px] sm:text-xs mt-0.5 tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {showShareModal && (
        <TeamShare
          ui={ui}
          logo={<ApexLogo width={44} height={46} />}
          onClose={() => setShowShareModal(false)}
          onImport={importTeamData}
          data={{ matches, scoutReports, batteries, checklist, fieldPlans, telemetry: telemetrySessions }}
        />
      )}

      {showAddMatchModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const item = {
                ...newMatch,
                status: 'Upcoming',
                scoreUs: null,
                scoreThem: null
              };
              const up = [...matches, item];
              setMatches(up);
              setShowAddMatchModal(false);
              saveAndSync({ matches: up });
            }}
            className={`border rounded-2xl max-w-md w-full p-5 shadow-xl space-y-3 ${ui.card}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold">Add Competition Match</h3>
              <button type="button" onClick={() => setShowAddMatchModal(false)} className={ui.muted}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Match # (Q-38)"
                value={newMatch.id}
                onChange={(e) => setNewMatch({ ...newMatch, id: e.target.value })}
                className={`px-3 py-2 rounded-xl border text-sm ${ui.input}`}
                required
              />
              <input
                type="text"
                placeholder="Time (3:10 PM)"
                value={newMatch.time}
                onChange={(e) => setNewMatch({ ...newMatch, time: e.target.value })}
                className={`px-3 py-2 rounded-xl border text-sm ${ui.input}`}
              />
              <select
                value={newMatch.alliance}
                onChange={(e) => setNewMatch({ ...newMatch, alliance: e.target.value })}
                className={`px-3 py-2 rounded-xl border text-sm font-bold ${ui.input}`}
              >
                <option value="Red">Red Alliance</option>
                <option value="Blue">Blue Alliance</option>
              </select>
              <select
                value={newMatch.battery}
                onChange={(e) => setNewMatch({ ...newMatch, battery: e.target.value })}
                className={`px-3 py-2 rounded-xl border text-sm ${ui.input}`}
              >
                {batteries.map((b) => (
                  <option key={b.id} value={b.label}>
                    {b.label} ({b.voltage})
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              placeholder="Partner Team (e.g. 14284 • RoboHawks)"
              value={newMatch.partner}
              onChange={(e) => setNewMatch({ ...newMatch, partner: e.target.value })}
              className={`w-full px-3 py-2 rounded-xl border text-sm ${ui.input}`}
            />
            <input
              type="text"
              placeholder="Opponents (e.g. 10016, 8512)"
              value={newMatch.opponents}
              onChange={(e) => setNewMatch({ ...newMatch, opponents: e.target.value })}
              className={`w-full px-3 py-2 rounded-xl border text-sm ${ui.input}`}
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddMatchModal(false)} className={`px-4 py-2 rounded-xl border text-xs font-bold ${ui.sub}`}>
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#B92219] text-white text-xs font-bold">
                Save Match
              </button>
            </div>
          </form>
        </div>
      )}

      {showPasteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const rows = pasteRaw.split(/\r?\n/).filter((l) => l.trim());
              if (!rows.length) return;
              const parsed = rows.map((line, i) => {
                const segs = line.split('|').map((s) => s.trim());
                return {
                  id: segs[0] || `Q-${matches.length + i + 1}`,
                  time: segs[1] || 'TBD',
                  field: 'Field 1',
                  alliance: (segs[2] || '').toLowerCase().includes('blue') ? 'Blue' : 'Red',
                  partner: (segs[3] || 'Partner TBD').replace(/^Partner:\s*/i, ''),
                  opponents: (segs[4] || 'Opponents TBD').replace(/^Opp:\s*/i, ''),
                  battery: 'Pack #1',
                  strategy: 'Auto 2-Pollen Hive Tip + 54" AprilTag FF cycle.',
                  status: 'Upcoming',
                  scoreUs: null,
                  scoreThem: null
                };
              });
              const up = [...matches, ...parsed];
              setMatches(up);
              setPasteRaw('');
              setShowPasteModal(false);
              saveAndSync({ matches: up });
            }}
            className={`border rounded-2xl max-w-md w-full p-5 shadow-xl space-y-3 ${ui.card}`}
          >
            <h3 className="font-extrabold">Bulk Paste Match Schedule</h3>
            <p className={`text-xs ${ui.sec}`}>
              Format: <code>Q-38 | 3:10 PM | Red | Partner: 14284 | Opp: 10016, 8512</code>
            </p>
            <textarea
              rows={4}
              value={pasteRaw}
              onChange={(e) => setPasteRaw(e.target.value)}
              placeholder="Q-38 | 3:10 PM | Red | Partner: 14284 | Opp: 10016, 8512"
              className={`w-full px-3 py-2 rounded-xl border text-xs font-mono ${ui.input}`}
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowPasteModal(false)} className={`px-4 py-2 rounded-xl border text-xs font-bold ${ui.sub}`}>
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#B92219] text-white text-xs font-bold">
                Import Rows
              </button>
            </div>
          </form>
        </div>
      )}

      {scoreModalId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const up = matches.map((m) =>
                m.id === scoreModalId
                  ? {
                      ...m,
                      status: 'Completed',
                      scoreUs: parseInt(scoreForm.us, 10) || 0,
                      scoreThem: parseInt(scoreForm.them, 10) || 0
                    }
                  : m
              );
              setMatches(up);
              setScoreModalId(null);
              saveAndSync({ matches: up });
            }}
            className={`border rounded-2xl max-w-sm w-full p-5 shadow-xl space-y-4 ${ui.card}`}
          >
            <h3 className="font-extrabold">Final Match Score ({scoreModalId})</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={`block text-xs font-bold mb-1 ${ui.sec}`}>Our Alliance</label>
                <input
                  type="number"
                  value={scoreForm.us}
                  onChange={(e) => setScoreForm({ ...scoreForm, us: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border text-sm font-bold ${ui.input}`}
                />
              </div>
              <div>
                <label className={`block text-xs font-bold mb-1 ${ui.sec}`}>Opponents</label>
                <input
                  type="number"
                  value={scoreForm.them}
                  onChange={(e) => setScoreForm({ ...scoreForm, them: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border text-sm font-bold ${ui.input}`}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setScoreModalId(null)} className={`px-4 py-2 rounded-xl border text-xs font-bold ${ui.sub}`}>
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                Save Score
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}