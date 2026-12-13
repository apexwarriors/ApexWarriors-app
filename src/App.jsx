// ============================================================================
// APP SHELL: header, update bar, the six tabs, and the Team Share window.
// To add a new tab: make a file in src/screens/, then add one line to TABS below.
// ============================================================================
import React, { useEffect, useState } from 'react';
import { Home, CalendarDays, ClipboardList, Route, Wrench, ChartLine, SlidersHorizontal, BookOpen, Calculator, Share2, RefreshCw, Menu, X } from 'lucide-react';
import { TEAM } from './config/team.js';
import { BUILD, useUpdateCheck } from './lib/updates.js';
import { useSyncStatus } from './lib/sync.js';
import HomeScreen from './screens/HomeScreen.jsx';
import MatchesScreen from './screens/MatchesScreen.jsx';
import ScoutScreen from './screens/ScoutScreen.jsx';
import AutonScreen from './screens/AutonScreen.jsx';
import RobotScreen from './screens/RobotScreen.jsx';
import DataScreen from './screens/DataScreen.jsx';
import LearnScreen from './screens/LearnScreen.jsx';
import MathScreen from './screens/MathScreen.jsx';
import TeamShare from './components/TeamShare.jsx';
import logo from '../public/apex-logo.png';

function CalibrationScreen() {
  const [html, setHtml] = useState('');
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    fetch(import.meta.env.BASE_URL + 'Calibration.html', {cache: 'no-cache'})
      .then(r => { if (!r.ok) throw new Error('Calibration unavailable'); return r.text(); })
      .then(s => { if (!s.includes('APEX FIRST ENGINEERING LAB')) throw new Error('Unexpected page'); if (active) setHtml(s); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);
  if (error) return <p>Calibration Lab could not load. Please refresh and try again.</p>;
  if (!html) return <p>Loading Calibration Lab…</p>;
  return <iframe title="AI Smart Calibration Lab" srcDoc={html} className="w-full border-0 rounded-xl bg-white" style={{height:'calc(100dvh - 150px)', minHeight: 480}} />;
}

const TABS = [
  { id: 'home', label: 'Home', icon: Home, Screen: HomeScreen },
  { id: 'math', label: 'Math', icon: Calculator, Screen: MathScreen },
  { id: 'matches', label: 'Matches', icon: CalendarDays, Screen: MatchesScreen },
  { id: 'scout', label: 'Scout', icon: ClipboardList, Screen: ScoutScreen },
  { id: 'auton', label: 'Auton', icon: Route, Screen: AutonScreen },
  { id: 'robot', label: 'Robot', icon: Wrench, Screen: RobotScreen, more: true },
  { id: 'data', label: 'Data', icon: ChartLine, Screen: DataScreen, more: true },
  { id: 'calibration', label: 'Calibration', icon: SlidersHorizontal, Screen: CalibrationScreen, more: true },
  { id: 'learn', label: 'Learn', icon: BookOpen, Screen: LearnScreen, more: true }
];

// The address bar remembers the tab, e.g. ...#scout  (so a tab can be shared or bookmarked)
function useTab() {
  const read = () => {
    const [id, ...rest] = window.location.hash.replace('#', '').split('/');
    return { id: TABS.some((t) => t.id === id) ? id : 'home', arg: rest.join('/') };
  };
  const [tab, setTab] = useState(read);
  useEffect(() => {
    const on = () => setTab(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = (id, arg = '') => { window.location.hash = arg ? `${id}/${arg}` : id; window.scrollTo(0, 0); };
  return [tab, go];
}

const SHORT_TEXT = { idle: 'Device', connecting: 'Sync…', synced: 'Synced', offline: 'Offline', waiting: 'Sending', error: 'Sync!' };

const SYNC_TEXT = {
  idle: 'This device only',
  connecting: 'Connecting…',
  synced: 'Synced',
  offline: 'Offline: saved on device',
  waiting: 'Saved, sending…',
  error: 'Sync problem'
};

function SyncChip({ onClick }) {
  const s = useSyncStatus();
  const state = s.mode === 'local' ? 'idle' : s.state;
  const dot = { idle: 'bg-steel', connecting: 'bg-pollen', synced: 'bg-leaf', offline: 'bg-pollen', waiting: 'bg-pollen', error: 'bg-brand' }[state];
  return (
    <button onClick={onClick} className="inline-flex items-center gap-1.5 min-h-9 px-2.5 rounded-lg bg-field border border-mist text-xs font-semibold" title={s.error || ''}>
      <span className={`w-2 h-2 rounded-full ${dot}`} /> <span className="sm:hidden">{SHORT_TEXT[state]}</span><span className="hidden sm:inline">{SYNC_TEXT[state]}</span>
    </button>
  );
}

export default function App() {
  const [tab, go] = useTab();
  const [share, setShare] = useState(false);
  const { newer, update } = useUpdateCheck();
  const current = TABS.find((t) => t.id === tab.id);
  const Screen = current.Screen;

  return (
    <div className="min-h-screen md:pl-24 pb-24 md:pb-8">
      <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur border-b border-mist">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <button onClick={() => go('home')} className="flex items-center gap-3 min-w-0 text-left">
            <img src={logo} alt="" className="w-9 h-9 object-contain" />
            <div className="min-w-0">
              <div className="font-display font-bold text-lg leading-none truncate">{TEAM.name} <span className="text-brand">{TEAM.number}</span></div>
              <div className="text-[11px] text-steel mt-0.5">Version {BUILD}</div>
            </div>
          </button>
          <div className="flex items-center gap-2 shrink-0">
            <SyncChip onClick={() => setShare(true)} />
            <button onClick={() => setShare(true)} aria-label="Team share" className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg bg-ink text-white text-sm font-semibold">
              <Share2 className="w-4 h-4" /> <span className="hidden sm:inline">Team share</span>
            </button>
          </div>
        </div>
        {newer && (
          <div className="bg-pollen">
            <div className="max-w-5xl mx-auto px-4 py-2 flex items-center justify-between gap-3 text-sm font-semibold">
              <span>A newer version is ready ({newer}).</span>
              <button onClick={update} className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg bg-ink text-white">
                <RefreshCw className="w-4 h-4" /> Update now
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Left rail on iPad / laptop */}
      <nav className="hidden md:flex fixed left-0 top-0 bottom-0 w-24 flex-col items-center gap-1 pt-20 bg-paper border-r border-mist z-20" aria-label="Main">
        {TABS.map((t) => <NavButton key={t.id} t={t} active={tab.id === t.id} onClick={() => go(t.id)} />)}
      </nav>

      <main className="max-w-5xl mx-auto px-4 pt-4">
        <Screen arg={tab.arg} go={go} openShare={() => setShare(true)} />
      </main>

      {/* Bottom bar on phones: main tabs, plus More for the rest */}
      <PhoneBar tabs={TABS} active={tab.id} onPick={go} />

      {share && <TeamShare onClose={() => setShare(false)} />}
    </div>
  );
}

// Phones: the first tabs sit in the bar; the rest (more: true) open from the More button.
function PhoneBar({ tabs, active, onPick }) {
  const [open, setOpen] = useState(false);
  const main = tabs.filter((t) => !t.more);
  const extra = tabs.filter((t) => t.more);
  const moreActive = extra.some((t) => t.id === active);
  const pick = (id) => { setOpen(false); onPick(id); };
  return (
    <>
      {open && (
        <div className="md:hidden fixed inset-0 z-40 bg-ink/40" onClick={() => setOpen(false)}>
          <div className="absolute bottom-0 inset-x-0 bg-paper rounded-t-2xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <span className="font-display font-bold text-lg">More</span>
              <button onClick={() => setOpen(false)} aria-label="Close" className="w-10 h-10 flex items-center justify-center rounded-full bg-field"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {extra.map((t) => {
                const Icon = t.icon;
                const on = t.id === active;
                return (
                  <button key={t.id} onClick={() => pick(t.id)} aria-current={on ? 'page' : undefined}
                    className={`flex flex-col items-center justify-center gap-1 h-20 rounded-xl text-sm font-semibold ${on ? 'bg-pollen text-ink' : 'bg-field text-ink'}`}>
                    <Icon className="w-6 h-6" />{t.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-paper border-t border-mist pb-[env(safe-area-inset-bottom)]" aria-label="Main">
        <div className="grid" style={{ gridTemplateColumns: `repeat(${main.length + 1}, minmax(0, 1fr))` }}>
          {main.map((t) => <NavButton key={t.id} t={t} active={active === t.id} onClick={() => pick(t.id)} />)}
          <NavButton t={{ label: 'More', icon: Menu }} active={moreActive || open} onClick={() => setOpen(!open)} />
        </div>
      </nav>
    </>
  );
}

function NavButton({ t, active, onClick }) {
  const Icon = t.icon;
  return (
    <button onClick={onClick} aria-current={active ? 'page' : undefined}
      className={`flex flex-col items-center justify-center gap-0.5 h-16 md:w-20 md:rounded-xl text-[11px] font-semibold ${active ? 'text-ink md:bg-field' : 'text-steel'}`}>
      <span className={`flex items-center justify-center w-10 h-7 rounded-full ${active ? 'bg-pollen' : ''}`}><Icon className="w-5 h-5" /></span>
      {t.label}
    </button>
  );
}
