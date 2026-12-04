// Depresso - Mental Health Assessment App
import React, { useState, useEffect, useRef } from 'react';
const API_BASE = '/api';

// Simple local user DB helpers using localStorage
function getUsers() {
  try { return JSON.parse(localStorage.getItem('depresso_users')) || []; } catch (_) { return []; }
}
function saveUsers(users) {
  try { localStorage.setItem('depresso_users', JSON.stringify(users)); } catch (_) { }
}
function findUserByEmail(email) {
  if (!email) return null;
  const users = getUsers();
  return users.find(u => (u.email || '').trim().toLowerCase() === email.trim().toLowerCase()) || null;
}
function addUserToDB(user) {
  try {
    const users = getUsers();
    users.push(user);
    saveUsers(users);
  } catch (_) { }
}
// Alias for compatibility
const saveNewUser = addUserToDB;

/* reusable anime-style SVG background */
function AnimeBackground({ darkMode }) {
  // Rich "Anime/Mystic" Aura Background
  return (
    <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden font-sans">
      {/* Base Layer */}
      <div className={`absolute inset-0 transition-colors duration-1000 ${darkMode ? 'bg-[#0f1016]' : 'bg-background'}`} />

      {/* Aura / Orb Layers */}
      {/* Aura / Orb Layers */}
      {darkMode ? (
        <>
          {/* Dark Mode: "Naruto/One Piece" mysterious energy (Deep Purple/Blue/Red) */}
          <div className="absolute -top-[10%] -left-[10%] w-[70vw] h-[70vw] rounded-full opacity-40 blur-[120px] bg-indigo-900 animate-pulse delay-75" />
          <div className="absolute -bottom-[10%] -right-[10%] w-[60vw] h-[60vw] rounded-full opacity-30 blur-[100px] bg-violet-900 animate-pulse delay-1000" />
          <div className="absolute top-[40%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[50vw] h-[50vw] rounded-full opacity-20 blur-[130px] bg-fuchsia-900 duration-1000" />
          <div className="absolute top-[20%] right-[30%] w-[40vw] h-[40vw] rounded-full opacity-30 blur-[110px] bg-rose-900 mix-blend-screen animate-pulse delay-500" />

          {/* Speed line accents */}
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(45deg, #ffffff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
        </>
      ) : (
        <>
          {/* Light Mode: "Crystal Indigo" Serene/Premium Aesthetic */}
          <div className="absolute -top-[10%] -left-[10%] w-[70vw] h-[70vw] rounded-full opacity-40 blur-[120px] bg-indigo-300/40 animate-pulse delay-75" />
          <div className="absolute -bottom-[10%] -right-[10%] w-[60vw] h-[60vw] rounded-full opacity-30 blur-[100px] bg-violet-300/40 animate-pulse delay-1000" />
          <div className="absolute top-[40%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[50vw] h-[50vw] rounded-full opacity-20 blur-[130px] bg-purple-200/50 duration-1000" />

          {/* Modern Dot Grid (Darker) */}
          <div className="absolute inset-0 opacity-[0.06]" style={{ backgroundImage: 'radial-gradient(#64748b 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        </>
      )}
    </div>
  );
}

/* =========================================================
   DEPRESSO – FINAL STABLE FRONTEND (PHASE B COMPLETE)
   Includes:
   - Landing
   - Dashboard shell
   - Sidebar
   - Topbar + profile
   - Audio assessment (text-based placeholder)
   - Transition screen
   - 12-question MCQ
   - Analysis animation (simulated)
   - Results
   ========================================================= */

/* ---------------- Landing Page ---------------- */

/* ---------------- Landing Page ---------------- */

function LandingPage({ onNavigate, darkMode, setDarkMode, bgVariant, setBgVariant }) {
  const [showAbout, setShowAbout] = useState(false);
  const [savedSid, setSavedSid] = useState(() => { try { return localStorage.getItem('depresso_session_id') || ''; } catch (_) { return ''; } });
  const [resumeSessionId, setResumeSessionId] = useState('');
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeError, setResumeError] = useState('');

  const handleResumeSession = async () => {
    if (!resumeSessionId.trim()) {
      setResumeError('Please enter a session ID');
      return;
    }

    setResumeLoading(true);
    setResumeError('');

    try {
      const fd = new URLSearchParams();
      fd.append('session_id', resumeSessionId.trim());
      const response = await fetch(`http://localhost:8000/text/start`, {
        method: 'POST',
        body: fd
      });

      if (!response.ok) {
        if (response.status === 404) {
          setResumeError('Session not found. Please check the session ID.');
        } else {
          setResumeError('Failed to load session. Please try again.');
        }
        setResumeLoading(false);
        return;
      }

      // Save the session ID and navigate to dashboard (MCQ stage will be set via localStorage flag)
      try { localStorage.setItem('depresso_session_id', resumeSessionId.trim()); } catch (_) { }
      localStorage.setItem('depresso_assessment_page', 'mcq');
      onNavigate('dashboard');

    } catch (error) {
      setResumeError('Network error. Please check your connection.');
      console.error('Resume session error:', error);
    } finally {
      setResumeLoading(false);
    }
  };

  // Dark Mode Persistence
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('depresso_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const [showLearnMore, setShowLearnMore] = useState(false);

  return (
    <div className="min-h-screen transition-colors duration-500 overflow-hidden bg-background text-foreground">

      {/* Background Blobs - Reduced opacity for subtle look */}
      <div className="absolute inset-0 -z-10 pointer-events-none">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[120px] animate-float" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-secondary/10 rounded-full blur-[120px] animate-float" style={{ animationDelay: '2s' }} />
      </div>

      <nav className="p-6 flex items-center justify-between relative z-10 max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold font-heading tracking-tight flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white shadow-lg">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          Depresso
        </h1>
        <div className="flex items-center gap-4">
          <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-full hover:bg-muted/50 transition-colors">
            {darkMode ? (
              // Dark Mode is ON, show SUN to switch to Light
              <svg className="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
            ) : (
              // Light Mode is ON, show MOON to switch to Dark
              <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
            )}
          </button>
          <button onClick={() => onNavigate('signin')} className="px-6 py-2 rounded-full font-semibold border border-primary/20 hover:bg-primary/5 transition-colors">Log In</button>
          <button onClick={() => onNavigate('signup')} className="btn-primary px-6 py-2 shadow-lg hover:shadow-primary/25">Sign Up</button>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-12 flex flex-col items-center text-center">
        <div className="w-full space-y-6 animate-fade-in-up">
          <h1 className="text-4xl md:text-5xl font-bold font-heading leading-tight">
            Discover your <br />
            <span className="gradient-text">inner peace.</span>
          </h1>

          <p className="text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Depresso isn't just an app — it's your personal mental health companion. Using advanced AI to understand your voice and guide you to clarity.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 items-center justify-center">
            <button onClick={() => onNavigate('signup')} className="btn-primary w-48 flex items-center justify-center gap-2 group px-6 py-3 shadow-lg hover:scale-105 transition-transform">
              Let's Get Started
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
            </button>
            <button onClick={() => setShowLearnMore(true)} className="w-48 px-6 py-3 rounded-full font-bold bg-background/50 hover:bg-background/80 transition-colors border border-primary/10 flex items-center justify-center gap-2 backdrop-blur-sm shadow-sm">
              Learn More
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </button>
          </div>



          <div className="pt-6 flex items-center gap-6 justify-center">
            <div>
              <div className="text-2xl font-bold font-heading text-foreground">2k+</div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Users Helping</div>
            </div>
            <div className="w-px h-10 bg-border" />
            <div>
              <div className="text-2xl font-bold font-heading text-foreground">94%</div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Precision</div>
            </div>
          </div>
        </div>
      </main>

      {/* Learn More Section */}
      <section id="learn-more" className="max-w-7xl mx-auto px-6 py-24">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="p-8 rounded-3xl bg-card border border-border shadow-sm hover:shadow-lg transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-600 mb-6 drop-shadow-md">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            </div>
            <h3 className="text-xl font-bold font-heading mb-3 text-foreground">Speech Analysis</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">Our advanced AI analyzes tone, pace, and sentiment to detect subtle emotional cues that words alone might miss.</p>
          </div>
          <div className="p-8 rounded-3xl bg-card border border-border shadow-sm hover:shadow-lg transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-600 mb-6 drop-shadow-md">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            </div>
            <h3 className="text-xl font-bold font-heading mb-3 text-foreground">Instant Reports</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">Get detailed insights and personalized suggestions immediately after your assessment, formatted for clarity.</p>
          </div>
          <div className="p-8 rounded-3xl bg-card border border-border shadow-sm hover:shadow-lg transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/10 flex items-center justify-center text-violet-600 mb-6 drop-shadow-md">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            </div>
            <h3 className="text-xl font-bold font-heading mb-3 text-foreground">Private & Secure</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">Your data is processed securely. We prioritize your privacy and anonymity above all else.</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 text-center text-sm font-medium text-muted-foreground/80 border-t border-border/50 backdrop-blur-sm">
        <p>&copy; 2026 Depresso. Your data stays local, safe, secure, and private.</p>
      </footer>

      {/* Learn More Modal - Moved outside animated container to fix clipping */}
      {showLearnMore && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/20 backdrop-blur-[2px] animate-in fade-in pt-8 md:pt-16 lg:pt-20" onClick={() => setShowLearnMore(false)}>
          <div className="bg-card dark:bg-card p-8 rounded-[2rem] max-w-3xl w-full mx-4 shadow-[0_20px_50px_rgba(0,0,0,0.15)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-border/50 relative overflow-hidden max-h-[85vh] overflow-y-auto custom-scrollbar" onClick={e => e.stopPropagation()}>
            {/* Subtle Glow */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl" />

            <h2 className="text-3xl font-bold font-heading mb-6 text-foreground relative z-10 flex items-center gap-3">
              About <span className="text-primary">Depresso</span>
              <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
            </h2>

            <div className="space-y-6 text-muted-foreground leading-relaxed relative z-10 text-left">
              <p className="text-lg">
                At Depresso, we believe every voice and word tells a unique story. We don't just assess; we <span className="text-foreground font-semibold">preserve</span> the nuance and rhythm of your emotions to guide you toward clarity and peace.
              </p>

              <p>
                By combining gentle vocal biomarkers—like the warmth in your tone—with advanced clinical text analysis and validated MCQ assessments, our AI offers a holistic and compassionate perspective that traditional surveys often overlook.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div className="p-5 rounded-2xl bg-transparent border border-border/60 hover:border-indigo-500/30 hover:bg-indigo-500/5 transition-all group/box">
                  <div className="w-8 h-8 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-600 mb-3 group-hover/box:scale-110 transition-transform drop-shadow-md">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                  </div>
                  <h4 className="font-bold text-foreground mb-1 text-sm">Multi-modal</h4>
                  <p className="text-[11px] leading-tight">Nuanced insight via voice, text, and validated clinical surveys.</p>
                </div>
                <div className="p-5 rounded-2xl bg-transparent border border-border/60 hover:border-green-500/30 hover:bg-green-500/5 transition-all group/box">
                  <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center text-green-600 mb-3 group-hover/box:scale-110 transition-transform drop-shadow-md">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 4.925-3.074 9.131-7.403 10.796a.75.75 0 01-.594 0C5.674 16.132 2.6 11.926 2.6 7c0-.682.057-1.35.166-2.001zm11.54 3.03a.75.75 0 00-1.06-1.06l-3.896 3.893-1.44-1.44a.75.75 0 00-1.06 1.061l1.969 1.97a.75.75 0 001.06 0l4.427-4.424z" clipRule="evenodd"></path></svg>
                  </div>
                  <h4 className="font-bold text-foreground mb-1 text-sm">Preservation</h4>
                  <p className="text-[11px] leading-tight">We preserve your emotional authenticity in a safe, private haven.</p>
                </div>
                <div className="p-5 rounded-2xl bg-transparent border border-border/60 hover:border-indigo-500/30 hover:bg-indigo-500/5 transition-all group/box">
                  <div className="w-8 h-8 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-600 mb-3 group-hover/box:scale-110 transition-transform drop-shadow-md">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z"></path></svg>
                  </div>
                  <h4 className="font-bold text-foreground mb-1 text-sm">Nurturing</h4>
                  <p className="text-[11px] leading-tight">A positive space designed for your continuous growth and healing.</p>
                </div>
              </div>

              {/* Something Special: Daily Spark */}
              <div className="mt-8 p-4 rounded-2xl bg-gradient-to-r from-primary/5 to-indigo-500/5 border border-primary/10 shadow-inner">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-xl">✨</span>
                  <h4 className="text-sm font-bold text-foreground">A Seed of Peace for You</h4>
                </div>
                <p className="text-xs text-muted-foreground">
                  "Your emotions are valid, your voice is powerful, and your journey toward healing is beautiful. Take a deep breath — you are exactly where you need to be."
                </p>
              </div>
            </div>

            <div className="mt-8 flex justify-end relative z-10 border-t border-border pt-6">
              <button onClick={() => setShowLearnMore(false)} className="px-8 py-2.5 rounded-xl bg-primary text-white hover:bg-primary/90 font-bold transition-all shadow-md hover:shadow-lg active:scale-95">
                Continue My Journey
              </button>
            </div>
          </div>
        </div>
      )}
    </div >
  );
}


/* ---------------- Sidebar Item Component (moved outside for React best practice) */

const SidebarItem = ({ id, label, page, darkMode, collapsed, setPage }) => (
  <button
    onClick={() => setPage(id)}
    className={`w-full px-4 py-3 rounded-lg text-left transition text-lg font-medium
      ${page === id
        ? (darkMode ? "bg-white/12 ring-1 ring-white/12 text-white" : "bg-gray-100 text-gray-900")
        : (darkMode ? "hover:bg-white/6 text-gray-200" : "hover:bg-black/5 text-gray-700")}`}
  >
    {!collapsed && label}
  </button>
);

/* ---------------- Sidebar ---------------- */

function Sidebar({ collapsed, setPage, page, darkMode }) {
  return (
    <div className={`h-full p-3 transition-all ${collapsed ? "w-16" : "w-56"}
      ${darkMode ? "bg-slate-900 text-white" : "bg-white text-gray-900"}`}>
      {!collapsed && <div className="font-bold text-lg mb-6">Depresso</div>}
      <SidebarItem id="home" label="Dashboard" page={page} darkMode={darkMode} collapsed={collapsed} setPage={setPage} />
      <SidebarItem id="assessment" label="Assessment" page={page} darkMode={darkMode} collapsed={collapsed} setPage={setPage} />
      <SidebarItem id="history" label="History" page={page} darkMode={darkMode} collapsed={collapsed} setPage={setPage} />
      <SidebarItem id="settings" label="Settings" page={page} darkMode={darkMode} collapsed={collapsed} setPage={setPage} />
    </div>
  );
}

/* ---------------- Top Bar ---------------- */

/* ---------------- Top Bar ---------------- */

function TopBar({ onAvatarClick, darkMode, setDarkMode, avatarRef, onMenuToggle, menuRef, user, show }) {
  // We use the 'show' prop controlled by parent scroll
  return (
    <div className={`h-20 px-6 flex items-center justify-between fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-in-out ${show ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'}
      ${darkMode
        ? "bg-background/80 backdrop-blur-md border-b border-white/5"
        : "bg-background/80 backdrop-blur-md border-b border-black/5"}`}>

      {/* Animated subtle background within header */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
        <div className={`absolute -top-10 -right-10 w-40 h-40 bg-primary/20 rounded-full blur-3xl animate-pulse`} />
        <div className={`absolute top-10 left-20 w-20 h-20 bg-secondary/20 rounded-full blur-2xl animate-pulse`} style={{ animationDelay: '1s' }} />
      </div>

      <div className="flex items-center gap-4 relative z-10">
        <button
          ref={menuRef}
          onClick={onMenuToggle}
          className="p-2.5 rounded-full hover:bg-muted transition-colors group"
          aria-label="Menu"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-foreground group-hover:text-primary transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
          </svg>
        </button>
        <div className="text-xl font-bold font-heading tracking-tight text-foreground hidden sm:block">
          Depresso
        </div>
      </div>

      <div className="flex items-center gap-3 mr-6 relative z-10">
        <button
          onClick={() => setDarkMode && setDarkMode(d => !d)}
          className="p-2.5 rounded-full bg-background/80 hover:bg-muted transition-colors text-foreground border border-border shadow-sm"
          aria-label="Toggle Theme"
        >
          {darkMode ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.25a.75.75 0 01.75.75v2.25a.75.75 0 01-1.5 0V3a.75.75 0 01.75-.75zM7.5 12a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM18.894 6.166a.75.75 0 00-1.06-1.06l-1.591 1.59a.75.75 0 101.06 1.061l1.591-1.59zM21.75 12a.75.75 0 01-.75.75h-2.25a.75.75 0 010-1.5H21a.75.75 0 01.75.75zM17.834 18.894a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 10-1.061 1.06l1.59 1.591zM12 18a.75.75 0 01.75.75V21a.75.75 0 01-1.5 0v-2.25A.75.75 0 0112 18zM7.758 17.303a.75.75 0 00-1.061-1.06l-1.591 1.59a.75.75 0 001.06 1.061l1.591-1.59zM6 12a.75.75 0 01-.75.75H3a.75.75 0 010-1.5h2.25A.75.75 0 016 12zM6.697 7.757a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 00-1.061 1.06l1.59 1.591z" /></svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-indigo-600 drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]" viewBox="0 0 24 24" fill="currentColor"><path fillRule="evenodd" d="M9.528 1.718a.75.75 0 01.162.819A8.97 8.97 0 009 6a9 9 0 009 9 8.97 8.97 0 003.463-.69.75.75 0 01.981.98 10.503 10.503 0 01-9.694 6.46c-5.799 0-10.5-4.701-10.5-10.5 0-4.368 2.667-8.112 6.46-9.694a.75.75 0 01.818.162z" clipRule="evenodd" /></svg>
          )}
        </button>

        {/* Glowing Slash Separator */}
        <div className="text-2xl font-light text-primary animate-pulse select-none" style={{ textShadow: '0 0 10px currentColor' }}>
          |
        </div>

        <button
          ref={avatarRef}
          id="avatar-btn"
          onClick={onAvatarClick}
          className={`w-10 h-10 rounded-full font-bold text-white flex items-center justify-center transition-transform hover:scale-110 shadow-lg ring-2 ring-white/20 overflow-hidden bg-gradient-to-br from-pink-500 to-orange-500`}
        >
          {user?.avatar ? (
            <img src={user.avatar} alt="User" className="w-full h-full object-cover" />
          ) : (
            (user?.name || 'M')[0].toUpperCase()
          )}
        </button>
      </div>
    </div>
  );
}

/* ---------------- Audio Assessment ---------------- */

function SpeechAssessment({ onComplete, darkMode }) {
  const API_BASE = 'http://localhost:8000';

  const [index, setIndex] = useState(0);
  const [questionText, setQuestionText] = useState('');
  const [sessionId, setSessionId] = useState(() => localStorage.getItem('depresso_session_id') || null);
  const [transcripts, setTranscripts] = useState(() => {
    try { return JSON.parse(localStorage.getItem('depresso_speech')) || Array(10).fill(''); } catch { return Array(10).fill(''); }
  });
  // store recorded audio blobs in memory for preview during session
  const [audioBlobs, setAudioBlobs] = useState(() => Array(10).fill(null));
  const [audioURLs, setAudioURLs] = useState(() => Array(10).fill(null));
  const [recording, setRecording] = useState(false);
  const [media, setMedia] = useState(null);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const dataArrayRef = useRef(null);
  const waveIntervalRef = useRef(null);
  const audioEnergyRef = useRef(0);
  const silenceCounterRef = useRef(0);
  const timerIntervalRef = useRef(null);
  const recognitionRef = useRef(null);
  const waveRef = useRef(null);
  const [seconds, setSeconds] = useState(0);
  const [nextProcessing, setNextProcessing] = useState(false);
  const savedTranscriptsRef = useRef(Array(10).fill(''));

  useEffect(() => {
    localStorage.setItem('depresso_speech', JSON.stringify(transcripts));
  }, [transcripts]);

  // ensure backend session exists and fetch current question (only when a session id is present)
  useEffect(() => {
    async function init() {
      try {
        const sid = sessionId;
        if (!sid) return; // do not auto-create sessions on mount — Begin must start one

        // fetch next question; if server returns 404 (session missing), create a fresh session and retry
        let qres = await fetch(`${API_BASE}/session/${sid}/next`);
        if (qres.status === 404) {
          const res2 = await fetch(`${API_BASE}/session/start`, { method: 'POST', body: new URLSearchParams({ user_email: (() => { try { return JSON.parse(localStorage.getItem('depresso_user') || '{}').email || ''; } catch { return ''; } })() }) });
          const j2 = await res2.json();
          const newSid = j2.session_id;
          setSessionId(newSid);
          localStorage.setItem('depresso_session_id', newSid);
          qres = await fetch(`${API_BASE}/session/${newSid}/next`);
        }
        if (qres.status === 200) {
          const qj = await qres.json();
          setIndex(qj.question_index - 1);
          setQuestionText(qj.question_text || '');
        }
      } catch (e) {
        // ignore — fallback to local static prompt
      }
    }
    init();
    // re-run if sessionId changes (e.g., beginAssessment sets a new id)
  }, [sessionId]);

  // show a small generation modal while text questions are produced
  const [generating, setGenerating] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [finalVariant, setFinalVariant] = useState(0);
  const [ending, setEnding] = useState(false);

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMedia(stream);
      const mr = new MediaRecorder(stream);
      recorderRef.current = mr;
      chunksRef.current = [];
      mr.ondataavailable = e => chunksRef.current.push(e.data);
      mr.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        // upload to backend if session exists (await to avoid races)
        if (sessionId) {
          try {
            setUploadingAudio(true);
            const fd = new FormData();
            fd.append('file', blob, `q${index + 1}.webm`);
            await fetch(`${API_BASE}/session/${sessionId}/audio`, { method: 'POST', body: fd });
          } catch (e) {
            // ignore upload errors — keep local copy
          } finally {
            setUploadingAudio(false);
          }
        }
        // store blob for preview and a placeholder transcript suggestion
        setAudioBlobs(prev => {
          const next = [...prev];
          next[index] = blob;
          return next;
        });
        const url = URL.createObjectURL(blob);
        setAudioURLs(prev => { const next = [...prev]; if (next[index]) URL.revokeObjectURL(next[index]); next[index] = url; return next; });
        setTranscripts(prev => {
          const next = [...prev];
          next[index] = next[index] || `Recorded audio (${Math.round(blob.size / 1000)} KB). Edit transcript here.`;
          return next;
        });
        // auto-save transcript to backend to ensure qN.json exists for server-side LLM generation
        try { await saveTranscript(); } catch (e) { }
        // stop media tracks
        stream.getTracks().forEach(t => t.stop());
        // stop visualizers
        if (waveIntervalRef.current) { clearInterval(waveIntervalRef.current); waveIntervalRef.current = null; }
        if (timerIntervalRef.current) { clearInterval(timerIntervalRef.current); timerIntervalRef.current = null; }
        if (audioCtxRef.current) { try { audioCtxRef.current.close(); } catch (e) { } audioCtxRef.current = null; }
        if (recognitionRef.current) { try { recognitionRef.current.stop(); } catch (e) { } recognitionRef.current = null; }
        setMedia(null);
        setRecording(false);
        // resolve any awaiting stop promise so callers (like Next) can continue
        try {
          if (recorderRef.current && recorderRef.current._resolveStop) {
            recorderRef.current._resolveStop();
          }
        } catch (e) { }
      };
      // create a promise that will be resolved when onstop finishes handling upload
      mr._stopPromise = new Promise(resolve => { mr._resolveStop = resolve; });
      mr.start();
      setRecording(true);

      // set up waveform + timer
      try {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
        analyserRef.current = audioCtxRef.current.createAnalyser();
        analyserRef.current.fftSize = 128;
        const src = audioCtxRef.current.createMediaStreamSource(stream);
        src.connect(analyserRef.current);
        dataArrayRef.current = new Uint8Array(analyserRef.current.frequencyBinCount);

        setSeconds(0);
        timerIntervalRef.current = setInterval(() => setSeconds(s => s + 1), 1000);

        // ensure new wave animation keyframes exist once
        if (!document.getElementById('depresso-wave-styles')) {
          const s = document.createElement('style');
          s.id = 'depresso-wave-styles';
          s.innerHTML = `
            @keyframes depressoWaveNew {
              0% { transform: translateY(6px) scaleY(0.75); opacity:0.6 }
              25% { transform: translateY(-4px) scaleY(1.05); opacity:1 }
              60% { transform: translateY(2px) scaleY(0.9); opacity:0.85 }
              100% { transform: translateY(6px) scaleY(0.8); opacity:0.65 }
            }
            @keyframes depressoWaveGlow {
              0% { box-shadow: 0 0 6px rgba(0,0,0,0) }
              50% { box-shadow: 0 0 12px rgba(0,0,0,0.06) }
              100% { box-shadow: 0 0 6px rgba(0,0,0,0) }
            }
          `;
          document.head.appendChild(s);
        }

        waveIntervalRef.current = setInterval(() => {
          try {
            analyserRef.current.getByteFrequencyData(dataArrayRef.current);
            const arr = Array.from(dataArrayRef.current);
            const container = waveRef.current;
            if (!container) return;

            // Clear previous bars each frame
            container.innerHTML = '';
            container.style.display = 'flex';
            container.style.alignItems = 'flex-end';
            container.style.overflow = 'hidden';
            container.style.height = '100%';
            container.style.gap = '6px';

            // Check if there's actual audio (not silence)
            const activeThreshold = 8;
            const hasActiveSpeech = arr.some(v => v >= activeThreshold);

            // choose palette based on UI theme: dark uses purple->teal, light uses indigo->violet
            const darkA = '#7c3aed'; const darkB = '#36d6c9';
            // Light Mode: Indigo -> Violet to match "Crystal Indigo" theme
            const lightA = '#4f46e5'; const lightB = '#8b5cf6';
            const primaryA = darkMode ? darkA : lightA;
            const primaryB = darkMode ? darkB : lightB;

            // NEW WAVEFORM: Spectrum Bars
            const canvas = waveRef.current;
            // Ensure we have a canvas with context
            if (canvas && canvas.getContext) {
              const ctx = canvas.getContext('2d');
              const width = canvas.width;
              const height = canvas.height;

              ctx.clearRect(0, 0, width, height);

              const barCount = arr.length;
              // Add some spacing
              const barWidth = (width / barCount) * 0.6;
              const gap = (width / barCount) * 0.4;
              let x = gap / 2;

              for (let i = 0; i < barCount; i++) {
                const val = arr[i]; // 0..255
                // scale height, maybe amplify low volumes
                const barHeight = Math.max(4, (val / 255.0) * height);

                // styling
                const grad = ctx.createLinearGradient(0, height, 0, height - barHeight);
                grad.addColorStop(0, darkMode ? 'rgba(124, 58, 237, 0.5)' : 'rgba(67, 56, 202, 0.5)'); // Base
                grad.addColorStop(1, darkMode ? '#36d6c9' : '#10b981'); // Tip

                ctx.fillStyle = grad;

                // rounded rect (manual)
                ctx.beginPath();
                ctx.roundRect(x, height - barHeight, barWidth, barHeight, 4);
                ctx.fill();

                x += barWidth + gap;
              }
            }
          } catch (e) { }
        }, 120);
      } catch (e) {
        // ignore visualizer errors
      }

      // live speech recognition (if available)
      try {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SR) {
          const r = new SR();
          recognitionRef.current = r;
          r.lang = 'en-US';
          r.interimResults = true;
          r.continuous = true;
          let finalTranscript = '';
          r.onresult = e => {
            let interim = '';
            for (let i = e.resultIndex; i < e.results.length; i++) {
              const t = e.results[i][0].transcript;
              if (e.results[i].isFinal) finalTranscript += t + ' ';
              else interim += t;
            }
            const full = (finalTranscript + interim).trim();
            setTranscripts(prev => { const next = [...prev]; next[index] = full; return next; });
          };
          r.start();
        }
      } catch (e) { }
    } catch (e) {
      setTranscripts(prev => { const next = [...prev]; next[index] = next[index] || 'Recording not available — please type your response.'; return next; });
    }
  }

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop();
    setRecording(false);
    // stop visualizers and audio context immediately
    if (waveIntervalRef.current) { clearInterval(waveIntervalRef.current); waveIntervalRef.current = null; }
    if (timerIntervalRef.current) { clearInterval(timerIntervalRef.current); timerIntervalRef.current = null; }
    if (audioCtxRef.current) { try { audioCtxRef.current.close(); } catch (e) { } audioCtxRef.current = null; }
    if (recognitionRef.current) { try { recognitionRef.current.stop(); } catch (e) { } recognitionRef.current = null; }
    // return a promise that resolves when the recorder onstop completes its upload/cleanup
    try {
      if (recorderRef.current && recorderRef.current._stopPromise) return recorderRef.current._stopPromise;
    } catch (e) { }
    return Promise.resolve();
  }

  async function saveTranscript() {
    localStorage.setItem('depresso_speech', JSON.stringify(transcripts));
    // persist a lightweight marker for which questions have audio recorded
    try {
      const audioFlags = audioBlobs.map(b => !!b);
      localStorage.setItem('depresso_speech_audioFlags', JSON.stringify(audioFlags));
    } catch (e) { }
    // also POST transcript to backend for current question; always send (may be empty)
    const text = (transcripts[index] || '').trim();
    if (!sessionId) return;
    // avoid duplicate transcript POSTs for the same question
    try {
      if (savedTranscriptsRef.current[index] === text) return;
    } catch (e) { }
    try {
      const fd = new FormData();
      fd.append('transcript', text);
      // backend requires the question index as a form field
      fd.append('question_index', String(index + 1));
      let r = await fetch(`${API_BASE}/session/${sessionId}/transcript`, { method: 'POST', body: fd });
      if (r.status === 404) {
        // session missing on server — create a new one and retry once
        try {
          const sres = await fetch(`${API_BASE}/session/start`, { method: 'POST', body: new URLSearchParams({ user_email: (() => { try { return JSON.parse(localStorage.getItem('depresso_user') || '{}').email || ''; } catch { return ''; } })() }) });
          const sj = await sres.json();
          setSessionId(sj.session_id);
          localStorage.setItem('depresso_session_id', sj.session_id);
          r = await fetch(`${API_BASE}/session/${sj.session_id}/transcript`, { method: 'POST', body: fd });
        } catch (e) { }
      }
      // if POST succeeded, record that we've saved this transcript
      try { if (r && r.ok) savedTranscriptsRef.current[index] = text; } catch (e) { }
    } catch (e) { }
  }

  async function discardCurrent() {
    // if currently recording, stop first
    try { if (recording) await stopRecording(); } catch (e) { }

    // remove audio blob and clear transcript for current index
    setAudioBlobs(prev => { const next = [...prev]; next[index] = null; return next; });
    setAudioURLs(prev => {
      const next = [...prev];
      if (next[index]) {
        try { URL.revokeObjectURL(next[index]); } catch (e) { }
        next[index] = null;
      }
      return next;
    });
    setTranscripts(prev => { const next = [...prev]; next[index] = ''; return next; });

    // reset visualizers and timer
    try { setSeconds(0); } catch (e) { }
    try { if (waveRef.current) waveRef.current.innerHTML = ''; } catch (e) { }

    // update persisted storage for transcripts and audio flags
    try {
      const saved = JSON.parse(localStorage.getItem('depresso_speech') || '[]');
      saved[index] = '';
      localStorage.setItem('depresso_speech', JSON.stringify(saved));
    } catch (e) {
      localStorage.setItem('depresso_speech', JSON.stringify(transcripts.map((t, i) => i === index ? '' : t)));
    }
    try {
      const audioFlags = audioBlobs.map((b, i) => i === index ? false : !!b);
      localStorage.setItem('depresso_speech_audioFlags', JSON.stringify(audioFlags));
    } catch (e) { }

    // also request backend to delete current files (fire-and-forget)
    (async () => {
      if (!sessionId) return;
      try {
        await fetch(`${API_BASE}/session/${sessionId}/discard?index=${index + 1}`, { method: 'DELETE' });
      } catch (e) { }
    })();
  }

  async function next() {
    setNextProcessing(true);
    // Stop recording and wait for upload/cleanup; then ensure transcript is saved once
    try { if (recording) await stopRecording(); } catch (e) { }
    try { await saveTranscript(); } catch (e) { }

    // send answer to server in background
    const sid = sessionId;
    if (sid) {
      (async () => {
        try {
          const fd = new URLSearchParams();
          fd.append('answer_text', transcripts[index] || '');
          const resp = await fetch(`${API_BASE}/session/${sid}/answer`, { method: 'POST', body: fd });
          if (resp.status === 404) {
            try {
              const sres = await fetch(`${API_BASE}/session/start`, { method: 'POST', body: new URLSearchParams({ user_email: (() => { try { return JSON.parse(localStorage.getItem('depresso_user') || '{}').email || ''; } catch { return ''; } })() }) });
              const sj = await sres.json();
              setSessionId(sj.session_id);
              localStorage.setItem('depresso_session_id', sj.session_id);
            } catch (e) { }
          }
        } catch (e) {
          // ignore network errors
        }
      })();
    }

    // attempt to fetch server-provided next question in background; if available, apply it
    (async () => {
      try {
        const qres = await fetch(`${API_BASE}/session/${sid || sessionId}/next`);
        if (qres.status === 200) {
          const qj = await qres.json();
          const newIdx = qj.question_index - 1;
          setIndex(newIdx);
          setQuestionText(qj.question_text || '');
          try { setSeconds(0); } catch (e) { }
          try { if (waveRef.current) waveRef.current.innerHTML = ''; } catch (e) { }
          return;
        }
        if (qres.status === 202) {
          // LLM follow-ups are being generated. Show spinner and poll status.
          try { setGenerating(true); } catch (e) { }
          const sidLocal = sid || sessionId;
          const start = Date.now();
          const timeout = 45000; // 45s
          while (Date.now() - start < timeout) {
            try {
              await new Promise(r => setTimeout(r, 800));
              const st = await fetch(`${API_BASE}/session/${sidLocal}/llm_status`);
              if (st.status === 200) {
                const sj = await st.json();
                if (sj.llm_generated) {
                  // now fetch the next question again
                  const qres2 = await fetch(`${API_BASE}/session/${sidLocal}/next`);
                  if (qres2.status === 200) {
                    const qj2 = await qres2.json();
                    const newIdx2 = qj2.question_index - 1;
                    setIndex(newIdx2);
                    setQuestionText(qj2.question_text || '');
                    try { setSeconds(0); } catch (e) { }
                    try { if (waveRef.current) waveRef.current.innerHTML = ''; } catch (e) { }
                    setGenerating(false);
                    return;
                  }
                }
              }
            } catch (e) {
              // ignore transient errors and continue polling
            }
          }
          // timed out waiting — hide spinner and proceed locally
          try { setGenerating(false); } catch (e) { }
          try { setSeconds(0); } catch (e) { }
          try { if (waveRef.current) waveRef.current.innerHTML = ''; } catch (e) { }
          return;
        }
        if (qres.status === 204) {
          try { setSeconds(0); } catch (e) { }
          try { if (waveRef.current) waveRef.current.innerHTML = ''; } catch (e) { }
          return onComplete && onComplete();
        }
      } catch (e) {
        // ignore fetch errors — we already advanced locally below
      }
    })();

    // Immediately advance locally so the UI feels responsive
    setIndex(i => {
      const ni = Math.min(9, i + 1);
      if (ni !== i) {
        try { setSeconds(0); } catch (e) { }
        try { if (waveRef.current) waveRef.current.innerHTML = ''; } catch (e) { }
      }
      return ni;
    });
    setNextProcessing(false);
  }

  return (
    <div className="max-w-2xl mx-auto p-6 rounded-3xl bg-card/80 backdrop-blur-xl border border-white/10 shadow-2xl relative overflow-hidden animate-in fade-in slide-in-from-bottom-5">
      {/* Background decoration - reduced brightness */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-secondary/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none" />

      <h3 className="text-2xl font-bold font-heading tracking-tight mb-6 relative z-10 text-foreground">Speech Assessment</h3>

      {sessionId && (
        <div className="mb-4 flex items-center justify-between relative z-10 w-full">
          <div className="flex items-center border border-border bg-muted/20 rounded-md overflow-hidden shadow-sm">
            <div className="px-3 py-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest bg-muted/40 border-r border-border">Session</div>
            <div className="px-3 py-1.5 text-xs font-mono text-foreground tracking-wide select-all bg-background/50">{sessionId}</div>
            <button onClick={() => { navigator.clipboard && navigator.clipboard.writeText(sessionId); }} className="p-1.5 hover:bg-muted text-muted-foreground transition-colors border-l border-border" title="Copy ID">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
            </button>
          </div>

          <button onClick={async () => {
            if (!sessionId || ending) return;
            setEnding(true);
            try {
              try { await fetch(`${API_BASE}/session/${sessionId}/end`, { method: 'POST', body: new URLSearchParams() }); } catch (e) { }
            } finally {
              try { localStorage.removeItem('depresso_session_id'); } catch (e) { }
              try { setSessionId(null); } catch (e) { }
              setEnding(false);
              try { localStorage.setItem('depresso_route', 'dashboard'); } catch (e) { }
              try { sessionStorage.removeItem('depresso_auto_resume'); } catch (e) { }
              window.location.href = '/';
            }
          }} className="px-4 py-2 rounded-md bg-destructive text-destructive-foreground text-xs font-bold hover:bg-destructive/90 shadow-sm transition-colors tracking-wide uppercase">End Session</button>
        </div>
      )}

      <div className="mb-4 relative z-10 flex items-center justify-center w-full">
        {nextProcessing ? (
          <div className="flex flex-col items-center gap-4 py-8 relative z-20">
            <div className="relative">
              <div className="w-12 h-12 rounded-full border-4 border-primary/20 border-t-primary animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
              </div>
            </div>
            <span className="text-sm font-medium text-muted-foreground animate-pulse">Generating next question...</span>
          </div>
        ) : (
          <div className="w-full relative z-20 py-2">
            <div className="bg-card/30 backdrop-blur-sm border border-border rounded-2xl p-6 w-full shadow-sm mx-auto max-w-4xl flex flex-col items-center">
              <div className="inline-block px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-bold uppercase tracking-widest text-primary mb-3 shadow-sm">
                Question {index + 1}
              </div>
              <h2 className="text-xl md:text-2xl font-bold font-heading leading-tight text-foreground drop-shadow-sm text-center">
                {questionText || "How are you feeling right now?"}
              </h2>
            </div>
          </div>
        )}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3 relative z-10">
        <button onClick={startRecording} disabled={recording} className={`bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2.5 text-sm rounded-xl shadow-md flex items-center gap-2.5 transition-transform ${recording ? 'opacity-50 cursor-not-allowed' : 'hover:scale-[1.02]'}`}>
          {recording ? (
            <>
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
              </span>
              <span>Recording...</span>
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
              <span>Record Response</span>
            </>
          )}
        </button>

        <button onClick={stopRecording} disabled={!recording} className={`px-6 py-3 rounded-xl font-semibold border transition-all ${recording ? 'bg-background text-foreground border-white/20 hover:bg-muted' : 'bg-muted/30 text-muted-foreground border-transparent cursor-not-allowed'}`}>
          Stop
        </button>

        <div className="flex-1" />

        <div className="flex gap-2">
          <button onClick={discardCurrent} disabled={!transcripts[index] && !audioBlobs[index]} className="p-3 rounded-xl hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors disabled:opacity-30 disabled:hover:bg-transparent" title="Discard">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
          <button onClick={saveTranscript} className="p-3 rounded-xl hover:bg-emerald-500/10 text-muted-foreground hover:text-emerald-500 transition-colors" title="Save Draft">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg>
          </button>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between text-xs font-mono text-muted-foreground/70 relative z-10 px-1">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${recording ? 'bg-red-500 animate-pulse' : 'bg-muted-foreground'}`} />
          <span>{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</span>
        </div>
        <div>{index + 1} / 10</div>
      </div>

      <div className="mb-6 w-full flex justify-center relative z-10">
        <canvas ref={waveRef} width={600} height={80} className="w-full h-24 rounded-2xl bg-black/5 dark:bg-black/20 border border-white/5 shadow-inner" />
      </div>

      {
        audioURLs[index] && (
          <div className="mb-6 relative z-10">
            <audio controls src={audioURLs[index]} className="w-full h-10 opacity-90 hover:opacity-100 transition-opacity" />
          </div>
        )
      }

      <div className="relative z-10 group">
        <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-2xl blur opacity-0 group-hover:opacity-100 transition duration-500"></div>
        <textarea
          value={transcripts[index]}
          onChange={e => setTranscripts(prev => { const next = [...prev]; next[index] = e.target.value; return next; })}
          className="relative w-full h-40 p-4 rounded-2xl bg-background/50 border border-white/10 focus:border-primary/50 focus:bg-background/80 outline-none transition-all resize-none shadow-inner text-sm leading-relaxed"
          placeholder="Transcript will appear here... you can also type your response."
        />
      </div>

      <div className="mt-6 flex justify-end relative z-10">
        {index === 9 ? (
          <button
            onClick={async () => {
              if (generating || finalizing) return;
              try { setFinalVariant(Math.floor(Math.random() * 3)); } catch (e) { setFinalVariant(0); }
              setFinalizing(true);
              try {
                try { if (recording) await stopRecording(); } catch (e) { }
                await saveTranscript();
                const finalizedMarker = sessionId ? localStorage.getItem(`depresso_finalized_${sessionId}`) : null;
                if (!finalizedMarker && sessionId) {
                  let createRes = null;
                  try { createRes = await fetch(`${API_BASE}/session/${sessionId}/create_final`, { method: 'POST' }); } catch (e) { setFinalizing(false); return alert('Connection failed'); }
                  if (!createRes.ok) { setFinalizing(false); return alert('Server error'); }
                  try { localStorage.setItem(`depresso_finalized_${sessionId}`, '1'); } catch (e) { }
                  setGenerating(true);
                  try {
                    const fd = new URLSearchParams(); fd.append('session_id', sessionId || '');
                    const textRes = await fetch(`${API_BASE}/text/start`, { method: 'POST', body: fd });
                    if (textRes.ok) {
                      const textData = await textRes.json();
                      if (textData.questions?.length > 0) localStorage.getItem(`depresso_mcq_${sessionId}`, JSON.stringify(textData.questions));
                    }
                  } catch (e) { } finally { setGenerating(false); }
                }
                return onComplete && onComplete();
              } finally { setFinalizing(false); }
            }}
            disabled={generating || finalizing}
            className="btn-primary px-8 py-3 rounded-xl shadow-lg shadow-primary/25 disabled:opacity-70 disabled:grayscale"
          >
            {finalizing ? 'Finalizing...' : 'Finish & Finalize'}
          </button>
        ) : (
          <button onClick={next} disabled={nextProcessing} className="btn-secondary px-8 py-3 rounded-xl flex items-center gap-2 group">
            Next Question
            <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </button>
        )}
      </div>

      {
        generating && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-md animate-in fade-in">
            <div className="bg-card/80 p-8 rounded-3xl shadow-2xl flex flex-col items-center border border-white/10 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 to-secondary/10 animate-pulse" />

              <div className="w-full flex justify-center items-center h-32 mb-4 relative z-10">
                <div className="relative w-16 h-16">
                  {/* Outer Ring */}
                  <div className="w-16 h-16 rounded-full absolute top-0 left-0 border-4 border-solid border-gray-200"></div>
                  {/* Inner Spinning Ring */}
                  <div className="w-16 h-16 rounded-full animate-spin absolute top-0 left-0 border-4 border-solid border-indigo-500 border-t-transparent shadow-md"></div>
                </div>
              </div>

              <div className="text-lg font-bold font-heading relative z-10 bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">Generating Next Question...</div>
              <div className="text-xs text-muted-foreground mt-2 relative z-10 font-mono">AI is analyzing your response</div>
            </div>
          </div>
        )
      }


      {
        finalizing && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md">
            <div className="bg-card text-card-foreground p-8 rounded-3xl shadow-2xl max-w-sm text-center border border-white/10 relative overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-purple-500 to-secondary animate-pulse" />
              <div className="w-16 h-16 mx-auto mb-6 relative">
                <div className="absolute inset-0 bg-primary/20 rounded-full animate-ping" />
                <div className="relative bg-background rounded-full p-4 border border-primary/20">
                  <svg className="w-8 h-8 text-primary animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path></svg>
                </div>
              </div>
              <h4 className="text-xl font-bold mb-2">Finalizing Session</h4>
              <p className="text-sm text-muted-foreground">Analysing your responses and preparing the next stage. Almost there.</p>
            </div>
          </div>
        )
      }
    </div >
  );
}


/* ---------------- Transition Screen ---------------- */

function TransitionScreen({ onNext }) {
  // keep animation running until server reports questions ready
  useEffect(() => {
    let mounted = true;
    const API_BASE = 'http://localhost:8000';
    const sid = localStorage.getItem('depresso_session_id');
    let poll = null;
    if (!sid) {
      // if no session id, fallback to short timeout
      const t = setTimeout(() => { try { onNext && onNext(); } catch (e) { } }, 1800);
      return () => clearTimeout(t);
    }

    async function checkReady() {
      try {
        const r = await fetch(`${API_BASE}/text/next/${sid}`);
        if (!mounted) return;
        if (r.ok) {
          const j = await r.json();
          // when text service returns a question (not a pending state), advance
          if (j && (j.question || j.status === 'completed' || j.status === 'ready' || j.status === 'question')) {
            try { onNext && onNext(); } catch (e) { }
            return;
          }
        }
      } catch (e) {
        // ignore transient errors
      }
      // schedule next poll
      poll = setTimeout(checkReady, 700);
    }

    // start polling immediately
    checkReady();

    return () => { mounted = false; if (poll) clearTimeout(poll); };
  }, [onNext]);

  return (
    <div className="flex items-center justify-center p-6 h-full min-h-[50vh] animate-in fade-in duration-700">
      <div className="text-center w-full max-w-sm mx-auto p-10 rounded-3xl bg-card/60 backdrop-blur-xl border border-white/10 shadow-2xl relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 via-transparent to-secondary/5 opacity-50 group-hover:opacity-100 transition-opacity duration-1000" />

        <div className="mb-8 relative z-10">
          <svg width="120" height="120" viewBox="0 0 160 160" className="mx-auto drop-shadow-2xl" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.8" />
                <stop offset="100%" stopColor="hsl(var(--secondary))" stopOpacity="0.2" />
              </linearGradient>
            </defs>
            <g transform="translate(80,80)">
              <circle r="44" stroke="currentColor" strokeWidth="6" className="text-muted/20" fill="none" />
              <circle r="44" stroke="url(#grad1)" strokeWidth="6" strokeLinecap="round" strokeDasharray="100 200" className="animate-spin-slow origin-center" fill="none" />
              <circle r="44" fill="none" stroke="hsl(var(--primary))" strokeOpacity="0.1" strokeWidth="6" />
              <circle r="44" fill="none" stroke="hsl(var(--primary))" strokeOpacity="0.4" strokeWidth="6" strokeDasharray="100 180" className="animate-spin duration-[3s]" />

              <g className="animate-pulse">
                <circle r="28" fill="url(#grad1)" opacity="0.1" />
                <g className="animate-spin-slow">
                  <circle r="6" fill="hsl(var(--primary))" cx="0" cy="-28" />
                  <circle r="6" fill="hsl(var(--secondary))" cx="0" cy="28" />
                </g>
              </g>
            </g>
          </svg>
        </div>

        <h3 className="text-2xl font-bold font-heading mb-2 text-foreground relative z-10 text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">Syncing</h3>
        <p className="text-sm text-muted-foreground font-medium animate-pulse relative z-10">Preparing next module...</p>
      </div>
    </div >
  );
}

/* ---------------- MCQ Section ---------------- */

function MCQAssessment({ onFinish, darkMode }) {
  const API_BASE = 'http://localhost:8000';
  const sessionId = localStorage.getItem('depresso_session_id');

  console.log('[MCQAssessment] Mounted with sessionId:', sessionId, 'darkMode:', darkMode);

  const [loading, setLoading] = useState(true);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState([]);
  const [index, setIndex] = useState(0);
  const [total, setTotal] = useState(12);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState(null);  // Error state for failed initialization

  // local backup store
  const [answers, setAnswers] = useState(() => {
    try { return JSON.parse(localStorage.getItem('depresso_mcq')) || {}; } catch { return {}; }
  });
  const [completed, setCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // keep a cache/history of fetched questions so Back navigation works
  const [history, setHistory] = useState([]);

  // Prevent duplicate initialization in StrictMode
  const initAttempted = useRef(false);

  useEffect(() => {
    async function initText() {
      setLoading(true);
      setError(null);
      try {
        if (!sessionId) throw new Error('No session id');
        const fd = new URLSearchParams(); fd.append('session_id', sessionId);
        // call start and prefer the returned `questions` payload if present
        const startRes = await fetch(`${API_BASE}/text/start`, { method: 'POST', body: fd });
        console.log('[MCQAssessment] /text/start response status:', startRes.status);
        let startJson = null;
        try { startJson = await startRes.json(); console.log('[MCQAssessment] Parsed JSON:', startJson); } catch (err) { console.log('[MCQAssessment] JSON parse error:', err); startJson = null; }

        if (!startRes.ok) {
          const errorMsg = startJson?.detail || startJson?.message || `Failed to generate questions (${startRes.status})`;
          throw new Error(errorMsg);
        }

        if (!startJson) {
          throw new Error('Invalid response from server');
        }

        if (startJson && Array.isArray(startJson.questions) && startJson.questions.length > 0) {
          console.log('[MCQAssessment] Got', startJson.questions.length, 'questions from backend');
          const qs = startJson.questions.map((q, idx) => ({
            ...q,
            // ensure question_index and total exist for older backends
            question_index: q.question_index || idx + 1,
            total: startJson.total || q.total || startJson.questions.length || 12,
          }));
          if (startJson.status === 'completed') return onFinish && onFinish();
          setHistory(qs);
          setQuestion(qs[0].question);
          setOptions(qs[0].options || []);
          setIndex(qs[0].question_index - 1);
          setTotal(qs[0].total || qs.length || 12);
          console.log('[MCQAssessment] Initialized with question:', qs[0].question);
          return;
        }

        // fallback: ask server for next question (older behavior)
        const qres = await fetch(`${API_BASE}/text/next/${sessionId}`);
        if (!qres.ok) {
          throw new Error(`Failed to fetch questions (${qres.status})`);
        }
        const qj = await qres.json();
        if (qj.status === 'completed') return onFinish && onFinish();
        setQuestion(qj.question);
        setOptions(qj.options || []);
        setIndex(qj.question_index - 1);
        setTotal(qj.total || 12);
        setHistory([qj]);
      } catch (e) {
        console.log('[MCQAssessment] Error during init:', e);
        setError(e.message || 'Failed to generate questions. Please try again.');
      } finally {
        setLoading(false);
      }
    }

    if (!initAttempted.current) {
      initAttempted.current = true;
      initText();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    localStorage.setItem('depresso_mcq', JSON.stringify(answers));
  }, [answers]);

  useEffect(() => {
    // sync selected with any previously chosen answer when index changes
    setSelected(answers[String(index + 1)] || null);
  }, [index, answers]);

  // Selecting an option only highlights it locally. Use `confirmAndAdvance`
  // to send the answer to the backend and load the next question.
  function submitOption(opt) {
    setSelected(opt);
  }

  async function confirmAndAdvance() {
    if (selected == null) return;

    // Save locally immediately (optimistic)
    const newAnswers = { ...answers };
    newAnswers[String(index + 1)] = selected;
    setAnswers(newAnswers);
    try { localStorage.setItem('depresso_mcq', JSON.stringify(newAnswers)); } catch (e) { }

    // Advance UI immediately - don't wait for backend
    const optimisticIdx = Math.min(total - 1, index + 1);
    setIndex(optimisticIdx);
    setQuestion('Loading next question...');
    setOptions([]);
    setSelected(newAnswers[String(optimisticIdx + 1)] || null);

    // Send answer to backend asynchronously (fire-and-forget)
    // Backend answer saves happen in background without blocking UI
    if (sessionId) {
      const fd = new URLSearchParams();
      fd.append('session_id', sessionId);
      fd.append('question_index', String(index + 1));  // Send which question this answer is for
      fd.append('option', selected);
      // Intentionally not awaiting - let it complete in background
      fetch(`${API_BASE}/text/answer`, { method: 'POST', body: fd })
        .catch(e => console.log('[MCQ] Background answer save failed (OK):', e));
    }

    // if we already have next cached, use it immediately
    if (history[optimisticIdx]) {
      const cached = history[optimisticIdx];
      setQuestion(cached?.question || '');
      setOptions(cached?.options || []);
      setSelected(newAnswers[String(optimisticIdx + 1)] || null);
      return;
    }

    // fetch next question in background and update when ready
    fetch(`${API_BASE}/text/next/${sessionId}`)
      .then(res => res.json())
      .then(qj => {
        if (qj.status === 'completed') {
          setCompleted(true);
          return;
        }
        // only update if user is still on the same optimistic index
        if (qj.question_index - 1 === optimisticIdx) {
          setHistory(h => { const next = [...h]; next[qj.question_index - 1] = qj; return next; });
          setQuestion(qj.question);
          setOptions(qj.options || []);
          setTotal(qj.total || total);
          setSelected(null);
        }
      })
      .catch(e => console.log('[MCQ] Failed to fetch next question:', e));
  }

  // When all questions are answered (or user is on the final question),
  // call this to finalize text, create finalized artifacts, run inference,
  // store results locally, then call onFinish.
  async function handleFinalSubmit() {
    if (submitting) return;
    setSubmitting(true);
    try {
      if (!sessionId) throw new Error('No session id');

      // Allow submission as long as at least one question is answered.
      const answeredCount = Object.keys(answers).length;
      if (answeredCount < 1) {
        alert('Please answer at least one question before submitting.');
        setSubmitting(false);
        return;
      }

      console.log('[MCQAssessment] Submitting MCQ with answers:', answers);

      // IMPORTANT: Ensure the current question's answer is saved to backend BEFORE finalizing
      if (selected) {
        console.log('[MCQAssessment] Saving current answer (Q' + (index + 1) + ') to backend...');
        try {
          const fd = new URLSearchParams();
          fd.append('session_id', sessionId);
          fd.append('question_index', String(index + 1));  // Explicitly send which question
          fd.append('option', selected);
          await fetch(`${API_BASE}/text/answer`, { method: 'POST', body: fd });
          console.log('[MCQAssessment] Current answer saved');
        } catch (e) {
          console.warn('[MCQAssessment] Failed to save current answer:', e);
          // Continue anyway - user data is in localStorage
        }
      }

      // TRIGGER ANIMATION IMMEDIATELY (Immediate Feedback)
      // "when I click submit the animation should come as soon as possible"
      if (onFinish) onFinish(); // This switches UI to ProcessingScreen immediately

      // finalize text session (handles: append MCQ to transcript, normalize, run model inference)
      // Run this in background while user sees animation
      let inferenceResults = null;
      try {
        const fd = new URLSearchParams();
        fd.append('session_id', sessionId);
        const tf = await fetch(`${API_BASE}/text/finalize`, { method: 'POST', body: fd });
        console.log('[MCQAssessment] /text/finalize response status:', tf.status);
        if (!tf.ok) {
          // If silent failure, we might want to alert, but UI is already gone.
          // Ideally we would redirect back or show error, but for now we proceed.
          console.error("Finalize failed silently in bg");
        }
        const finResult = await tf.json().catch(() => ({}));
        console.log('[MCQAssessment] Finalize result:', finResult);
        // Save the FULL response so suggestions (LLM anime quote) are preserved.
        // finResult = { status, results, suggestions } — we need all three.
        const storeObj = finResult.results
          ? { results: finResult.results, suggestions: finResult.suggestions || null }
          : finResult;
        inferenceResults = finResult.results || finResult;

        // Store results locally and mark as finalized
        try {
          localStorage.setItem(`depresso_inference_${sessionId}`, JSON.stringify(storeObj));
          localStorage.setItem(`depresso_finalized_${sessionId}`, '1');
          // If we have results, we can signal the ProcessingScreen to finish faster if needed,
          // but the user requested "make the last some more time" (5s delay).
        } catch (e) { }

      } catch (e) {
        console.error('[MCQAssessment] Finalize error:', e);
      }

      // Keep strict 5s delay minimum (Rasengan time!)
      await new Promise(resolve => setTimeout(resolve, 5000));

      setSubmitting(false);
      // We already called onFinish, so we don't need to call it again unless we want to signal "done-done".
      // But onFinish just switched the view. The ProcessingScreen checks for results itself.
      // So we are good.
      return;

    } finally { try { setSubmitting(false); } catch (e) { } }
  }

  function goBack() {
    if (index <= 0) return;
    const prev = index - 1;
    const hq = history[prev];
    if (hq) {
      setQuestion(hq.question);
      setOptions(hq.options || []);
    }
    setIndex(prev);
  }

  async function handleRetry() {
    setError(null);
    setLoading(true);
    try {
      if (!sessionId) throw new Error('No session id');
      const fd = new URLSearchParams(); fd.append('session_id', sessionId);
      const startRes = await fetch(`${API_BASE}/text/start`, { method: 'POST', body: fd });
      console.log('[MCQAssessment] Retry: /text/start response status:', startRes.status);
      let startJson = null;
      try { startJson = await startRes.json(); } catch (err) { startJson = null; }

      if (!startRes.ok) {
        const errorMsg = startJson?.detail || startJson?.message || `Failed to generate questions (${startRes.status})`;
        throw new Error(errorMsg);
      }

      if (!startJson || !Array.isArray(startJson.questions) || startJson.questions.length === 0) {
        throw new Error('No questions were generated');
      }

      const qs = startJson.questions.map((q, idx) => ({
        ...q,
        question_index: q.question_index || idx + 1,
        total: startJson.total || q.total || startJson.questions.length || 12,
      }));
      if (startJson.status === 'completed') return onFinish && onFinish();
      setHistory(qs);
      setQuestion(qs[0].question);
      setOptions(qs[0].options || []);
      setIndex(qs[0].question_index - 1);
      setTotal(qs[0].total || qs.length || 12);
      return;
    } catch (e) {
      console.log('[MCQAssessment] Retry error:', e);
      setError(e.message || 'Failed to generate questions. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto p-8 rounded-3xl bg-card/60 backdrop-blur-xl border border-white/10 shadow-2xl min-h-[60vh] flex items-center justify-center animate-in fade-in zoom-in-95">
        <div className="text-center p-8 max-w-md">
          <div className="mb-6 relative inline-block">
            <div className="absolute inset-0 bg-destructive/30 rounded-full blur-xl animate-pulse" />
            <div className="relative bg-background rounded-full p-4 border border-destructive/30 text-4xl">⚠️</div>
          </div>
          <h2 className="text-2xl font-bold mb-3 font-heading text-destructive">Generation Failed</h2>
          <p className="mb-8 text-muted-foreground leading-relaxed">{error}</p>
          <button
            onClick={handleRetry}
            className="btn-primary px-8 py-3 rounded-xl shadow-lg shadow-primary/25 flex items-center gap-2 mx-auto"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            Retry Generation
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    console.log('[MCQAssessment] Still loading...');
    return (
      <div className="max-w-3xl mx-auto p-8 rounded-3xl bg-card/60 backdrop-blur-xl border border-white/10 shadow-2xl min-h-[60vh] flex flex-col items-center justify-center animate-in fade-in">
        <div className="relative w-20 h-20 mb-6">
          <div className="absolute inset-0 bg-primary/30 rounded-full blur-xl animate-pulse" />
          <div className="relative w-full h-full border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
        <div className="text-lg font-medium text-foreground">Creating Your Personal Assessment</div>
        <div className="text-sm text-muted-foreground mt-2 animate-pulse">Analyzing your interview... this may take up to a minute.</div>
      </div>
    );
  }

  console.log('[MCQAssessment] Rendering questions. Question:', question, 'Options:', options);

  return (
    <div className="max-w-3xl mx-auto p-8 rounded-3xl bg-card/60 backdrop-blur-xl border border-white/10 shadow-2xl relative overflow-hidden animate-in fade-in slide-in-from-bottom-5">
      {/* Background blobs */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-secondary/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none" />

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Question {index + 1} <span className="text-muted-foreground/50">/</span> {total}</h3>
          <div className="h-2 w-32 bg-secondary/20 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-500" style={{ width: `${((index + 1) / total) * 100}%` }} />
          </div>
        </div>

        <p className="text-2xl font-bold font-heading leading-snug mb-8 text-foreground">
          {question || 'Loading question...'}
        </p>

        <div className="space-y-4 mb-8">
          {options && options.length > 0 ? (
            options.map((o, idx) => {
              const isSelected = (selected === o) || (answers[String(index + 1)] === o && selected == null);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => submitOption(o)}
                  className={`w-full text-left p-5 rounded-2xl border transition-all duration-200 group relative overflow-hidden ${isSelected
                    ? 'bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20 scale-[1.01]'
                    : 'bg-background/40 hover:bg-background/60 border-white/5 hover:border-primary/30 text-foreground/80 hover:text-foreground'
                    }`}
                >
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="font-medium text-lg">{o}</span>
                    {isSelected && (
                      <div className="bg-white/20 rounded-full p-1">
                        <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                      </div>
                    )}
                  </div>
                  {isSelected && <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent pointer-events-none" />}
                </button>
              );
            })
          ) : (
            <div className="p-8 text-center rounded-2xl bg-muted/20 border border-white/5 text-muted-foreground">
              No options available
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-6 border-t border-white/5">
          <button onClick={goBack} disabled={index === 0} className="px-5 py-2.5 rounded-xl text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors disabled:opacity-30 disabled:hover:bg-transparent flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            Back
          </button>

          {(completed || index === total - 1) ? (
            <button
              onClick={handleFinalSubmit}
              disabled={submitting}
              className="btn-primary px-8 py-3 rounded-xl shadow-lg flex items-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <span>Submit Assessment</span>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                </>
              )}
            </button>
          ) : (
            <button onClick={confirmAndAdvance} disabled={!selected || submitting} className={`btn-secondary px-8 py-3 rounded-xl flex items-center gap-2 group ${(!selected || submitting) ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:scale-[1.02]'}`}>
              {submitting ? 'Saving...' : 'Next Question'}
              <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Analysis Screen ---------------- */

function ProcessingScreen({ onDone, darkMode }) {
  // call backend inference and store results. show staged progress text.
  const API_BASE = 'http://localhost:8000';
  const [stageText, setStageText] = useState('Analyzing your responses...');
  const [rawResponse, setRawResponse] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function run() {
      const sessionId = localStorage.getItem('depresso_session_id');
      if (!sessionId) { onDone && onDone(); return; }

      try {
        setStageText('Analyzing your responses...');
        // First try to read authoritative persisted inference JSON produced by backend
        try {
          const rfile = await fetch(`${API_BASE}/session/${sessionId}/finalized/inference_response.json`);
          if (rfile.ok) {
            const body = await rfile.json();
            if (mounted) {
              setRawResponse(body);
              try { localStorage.setItem(`depresso_inference_${sessionId}`, JSON.stringify(body)); } catch (e) { }
              setStageText('Compiling assessment results...');
              try { sessionStorage.setItem('depresso_on_results', '1'); } catch (e) { }
              setTimeout(() => { onDone && onDone(); }, 1200);
              return;
            }
          }
        } catch (e) {
          // file not available yet — continue to run inference
        }

        // ensure final artifacts exist (best-effort create_final)
        try {
          const alreadyFinal = localStorage.getItem(`depresso_finalized_${sessionId}`);
          if (!alreadyFinal) {
            await fetch(`${API_BASE}/session/${sessionId}/create_final`, { method: 'POST' });
            try { localStorage.setItem(`depresso_finalized_${sessionId}`, '1'); } catch (e) { }
          }
        } catch (e) { }

        setStageText('Processing with our models...');

        const r = await fetch(`${API_BASE}/session/${sessionId}/run_inference`, { method: 'POST' });
        let j = null;
        if (r.ok) { try { j = await r.json(); } catch (e) { j = null; } }
        else { try { j = await r.json(); } catch (e) { j = { error: `Inference request failed: ${r.status}` }; } }

        if (mounted) {
          // normalize: if backend returned wrapper {status, results}, convert to {results, suggestions}
          let outObj = null;
          try {
            if (j && j.results) {
              outObj = { results: j.results, suggestions: (j.suggestions || null) };
            } else if (j && j.status && j.results) {
              outObj = { results: j.results, suggestions: (j.suggestions || null) };
            } else if (j && j.inference) {
              outObj = j.inference;
            } else {
              outObj = { results: j };
            }
          } catch (e) { outObj = { results: j }; }

          if (outObj) {
            setRawResponse(outObj);
            try { localStorage.setItem(`depresso_inference_${sessionId}`, JSON.stringify(outObj)); } catch (e) { }
          }

          setStageText('Preparing your report...');
          try { sessionStorage.setItem('depresso_on_results', '1'); } catch (e) { }
          setTimeout(() => { onDone && onDone(); }, 1200);
        }
      } catch (e) {
        try { localStorage.removeItem('depresso_inference'); } catch (er) { }
        setStageText('Assessment complete.');
        setTimeout(() => { onDone && onDone(); }, 1200);
      }
    }
    run();
    return () => { mounted = false; };
  }, []);


  // FIXED: Strictly concentric rings using absolute positioning and explicit sizes.
  return (
    <div className={`flex flex-col items-center justify-center min-h-[60vh] animate-in fade-in zoom-in-95 duration-500`}>

      <div className="relative w-80 h-80 flex items-center justify-center mb-8">
        {/* Base Glow */}
        <div className="absolute inset-0 rounded-full bg-purple-500/5 blur-3xl animate-pulse"></div>

        {/* Ring 1 (Outermost) */}
        <div className="absolute w-64 h-64 rounded-full border-2 border-purple-400/30 shadow-[0_0_15px_rgba(168,85,247,0.1)]"></div>

        {/* Ring 2 */}
        <div className="absolute w-48 h-48 rounded-full border-2 border-purple-500/40 shadow-[0_0_15px_rgba(147,51,234,0.2)]"></div>

        {/* Ring 3 */}
        <div className="absolute w-32 h-32 rounded-full border-2 border-purple-600/50 shadow-[0_0_15px_rgba(126,34,206,0.3)]"></div>

        {/* Ring 4 (Innermost) */}
        <div className="absolute w-16 h-16 rounded-full border-2 border-purple-700/60 shadow-[0_0_15px_rgba(107,33,168,0.4)] bg-purple-900/10"></div>

        {/* The Ripple Effect (Using the existing rinnegan-pulse keyframe) */}
        <div className="absolute w-16 h-16 rounded-full animate-[rinnegan-pulse_2s_infinite]"></div>

        {/* Pupil */}
        <div className="absolute w-3 h-3 rounded-full bg-black shadow-[0_0_10px_rgba(0,0,0,0.8)] z-10"></div>

        {/* Tomoe 1 (Orbiting) */}
        <div className="absolute w-64 h-64 animate-[spin_6s_linear_infinite]">
          <div className="absolute top-0 left-1/2 w-3 h-3 bg-black rounded-full -translate-x-1/2 shadow-sm transform -translate-y-1.5"></div>
        </div>
      </div>

      <div className="text-center space-y-4 relative z-10">
        <p className="text-lg text-purple-800 font-bold uppercase tracking-widest">{stageText}</p>

        <div className="flex justify-center gap-2 mt-4">
          <div className="w-2 h-2 rounded-full bg-purple-600 animate-bounce" style={{ animationDelay: '0s' }}></div>
          <div className="w-2 h-2 rounded-full bg-purple-600 animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          <div className="w-2 h-2 rounded-full bg-purple-600 animate-bounce" style={{ animationDelay: '0.4s' }}></div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Results ---------------- */

function ResultsScreen() {
  const API_BASE = 'http://localhost:8000';
  const [inference, setInference] = useState(() => { try { const sid = localStorage.getItem('depresso_session_id'); return sid ? JSON.parse(localStorage.getItem(`depresso_inference_${sid}`) || 'null') : null; } catch { return null; } });
  const [redoing, setRedoing] = useState(false);
  const [suggestions, setSuggestions] = useState(null);

  const darkMode = (() => { try { return JSON.parse(localStorage.getItem('depresso_dark') || 'false'); } catch (e) { return false; } })();

  useEffect(() => {
    try {
      const navEntries = (performance.getEntriesByType && performance.getEntriesByType('navigation')) || [];
      const navType = navEntries[0] && navEntries[0].type;
      const isReload = navType === 'reload' || (performance.navigation && performance.navigation.type === 1);
      // Only treat this as a hard reload when we were on results AND
      // the client-side inference for this session is missing. This
      // avoids redirecting during normal SPA navigation or transient
      // navigation events where data is present.
      const sid = localStorage.getItem('depresso_session_id');
      const hasInference = sid ? localStorage.getItem(`depresso_inference_${sid}`) : null;
      if (isReload && sessionStorage.getItem('depresso_on_results') && !hasInference) {
        try { if (sid) { localStorage.removeItem(`depresso_inference_${sid}`); localStorage.removeItem(`depresso_finalized_${sid}`); } localStorage.removeItem('depresso_session_id'); } catch (e) { }
        sessionStorage.removeItem('depresso_on_results');
        window.location.href = '/';
        return;
      }
    } catch (e) { }
    return () => { try { sessionStorage.removeItem('depresso_on_results'); } catch (e) { } };
  }, []);

  // Ensure we show the authoritative backend outputs. If cached inference
  // exists, display it immediately but refresh from server so UI matches
  // backend-run models exactly (this may re-run the model on server).
  useEffect(() => {
    let mounted = true;
    async function refresh() {
      const sid = localStorage.getItem('depresso_session_id');
      if (!sid) return;
      // Prefer the backend-persisted finalized inference file if present
      try {
        const rfile = await fetch(`http://localhost:8000/session/${sid}/finalized/inference_response.json`);
        if (rfile.ok) {
          const body = await rfile.json();
          try { localStorage.setItem(`depresso_inference_${sid}`, JSON.stringify(body)); } catch (e) { }
          if (mounted) {
            setInference(body);
            const s = body.results && body.results.suggestions || body.suggestions || null;
            if (s) {
              if (typeof s === 'string') setSuggestions(s.split(/\n|\r|\u2022|\u2023/).map(x => x.trim()).filter(Boolean));
              else if (Array.isArray(s)) setSuggestions(s.slice(0, 10));
            }
            return;
          }
        }
      } catch (e) {
        // file not present; fall back to invoking run_inference endpoint
      }

      // fallback: call run_inference and store normalized result
      try {
        const r = await fetch(`http://localhost:8000/session/${sid}/run_inference`, { method: 'POST' });
        let j = null;
        if (r.ok) { try { j = await r.json(); } catch (e) { j = null; } }
        else { try { j = await r.json(); } catch (e) { j = { error: `Inference request failed: ${r.status}` }; } }
        if (j) {
          let outObj = null;
          try { outObj = j.results ? { results: j.results, suggestions: j.suggestions || null } : j.inference ? j.inference : { results: j }; } catch (e) { outObj = { results: j }; }
          try { localStorage.setItem(`depresso_inference_${sid}`, JSON.stringify(outObj)); } catch (e) { }
          if (mounted) setInference(outObj);
        }
      } catch (e) { }
    }
    refresh();
    return () => { mounted = false; };
  }, []);

  async function runRedo() {
    const sessionId = localStorage.getItem('depresso_session_id');
    if (!sessionId) return;
    setRedoing(true);
    try {
      // force=true deletes the cached inference_response.json and re-runs the ML model
      const r = await fetch(`${API_BASE}/session/${sessionId}/run_inference?force=true`, { method: 'POST' });
      let j = null;
      try { j = r.ok ? await r.json() : await r.json(); } catch (e) { j = { error: 'No JSON response' }; }
      if (j) {
        // Merge top-level suggestions into results so the renderer finds them
        const merged = j.results ? {
          ...j.results,
          suggestions: j.results.suggestions || j.suggestions || null
        } : j;
        const outObj = { results: merged, suggestions: j.suggestions || null };
        try { localStorage.setItem(`depresso_inference_${sessionId}`, JSON.stringify(outObj)); } catch (e) { }
        setInference(outObj);
      }
    } catch (e) {
      console.error('Redo failed', e);
    } finally { setRedoing(false); }
  }

  // If inference exists, render model-based summary
  if (inference && inference.results) {
    const res = inference.results || {};
    const phq = res.phq_model || {};
    const sev = res.severity_model || {};

    function extractNumericScore(obj) {
      if (obj == null) return null;
      if (typeof obj === 'number') return obj;
      if (typeof obj === 'string' && !Number.isNaN(parseFloat(obj))) return parseFloat(obj);
      if (typeof obj === 'object') {
        const keys = ['score', 'phq_score', 'predicted_score', 'prediction', 'value'];
        for (const k of keys) {
          if (k in obj) {
            const v = obj[k];
            if (typeof v === 'number') return v;
            if (typeof v === 'string' && !Number.isNaN(parseFloat(v))) return parseFloat(v);
          }
        }
        for (const k of Object.keys(obj)) {
          try {
            const v = obj[k];
            const found = extractNumericScore(v);
            if (found !== null && !Number.isNaN(found)) return found;
          } catch (e) { }
        }
      }
      return null;
    }

    const phqScore = extractNumericScore(phq);
    // Prefer the raw score value from the backend if available (preserve decimals)
    const phqRawValue = (() => {
      try {
        if (res && res.phq_model) {
          const r = res.phq_model;
          if (typeof r.score === 'number') return r.score;
          if (r.predicted_score && !Number.isNaN(Number(r.predicted_score))) return Number(r.predicted_score);
          if (r.value && !Number.isNaN(Number(r.value))) return Number(r.value);
        }
      } catch (e) { }
      return null;
    })();
    function phqRuleClass(score) {
      if (score === null || isNaN(score)) return { idx: '-', label: 'Unknown', range: '-' };
      if (score <= 4) return { idx: 0, label: 'None–Minimal (0–4)', range: '0–4' };
      if (score <= 9) return { idx: 1, label: 'Mild (5–9)', range: '5–9' };
      if (score <= 14) return { idx: 2, label: 'Moderate (10–14)', range: '10–14' };
      if (score <= 19) return { idx: 3, label: 'Moderately Severe (15–19)', range: '15–19' };
      return { idx: 4, label: 'Severe (20+)', range: '20+' };
    }

    const rule = phqRuleClass(phqScore);
    // Prefer authoritative fused name from backend severity model when present
    let fusedLabel = null;
    try {
      if (sev) {
        fusedLabel = sev.fused_name || sev.model_class_name || sev.severity || null;
      }
    } catch (e) { fusedLabel = null; }
    if (!fusedLabel) fusedLabel = rule.label;

    // Use backend-provided summary when available (keeps wording identical to server)
    let summary = '';
    try {
      if (inference && inference.results && typeof inference.results.summary === 'string' && inference.results.summary.trim()) {
        summary = inference.results.summary.trim();
      } else if (inference && typeof inference.summary === 'string' && inference.summary.trim()) {
        summary = inference.summary.trim();
      } else {
        // fallback: human-friendly mapping using fusedLabel
        if (typeof fusedLabel === 'string') {
          if (/severe/i.test(fusedLabel)) summary = 'Overall, this person is likely suffering from severe depression.';
          else if (/moderately severe|moderate/i.test(fusedLabel)) summary = 'Overall, this person is likely experiencing moderate depression.';
          else if (/mild/i.test(fusedLabel)) summary = 'Overall, this person is likely experiencing mild depression.';
          else if (/none|minimal/i.test(fusedLabel)) summary = 'Overall, this person shows minimal or no depressive symptoms.';
          else summary = `Overall, predicted severity: ${fusedLabel}`;
        } else {
          summary = 'No severity information available.';
        }
      }
    } catch (e) {
      summary = 'No severity information available.';
    }

    // Suggestions: prefer what the backend returned (LLM-generated), fall back to hardcoded lists
    let suggestionsArray = (
      inference?.results?.suggestions ||
      inference?.suggestions ||
      []
    );
    // Normalise: backend may return a raw string (newline-separated) instead of an array
    if (typeof suggestionsArray === 'string') {
      suggestionsArray = suggestionsArray.split('\n').map(s => s.trim()).filter(Boolean);
    }

    const fallback = {
      severe: [
        '🚨 Immediate Action Required: If you are in immediate danger, please contact emergency services (100 in India) or your local crisis hotline immediately.',
        '📞 Someone is always ready to listen — AASRA: 9820466626 | iCall: 9152987821 | Vandrevala Foundation: 9999 666 555',
        '💬 Reach Out Now: Tell someone you trust — family, friend, therapist, or counselor — that you need support right now.',
        '🏥 Professional Help This Week: Schedule an urgent appointment with a mental health professional or your doctor.',
        '🧘 Grounding Technique: When distressed, use 5-4-3-2-1: name 5 things you see, 4 you feel, 3 you hear, 2 you smell, 1 you taste.',
        '⏰ Basic Self-Care: Maintain simple routines: eat meals, drink water, and rest when you can.',
        '💥 "Giving up kills people. When people reject giving up... they finally win the right to transcend humanity." — Alucard, Hellsing',
      ],
      moderate: [
        '👨‍⚕️ Professional Connection: Schedule a session with a therapist or counselor this week.',
        '🚶 Daily Movement: Take a 15-20 minute walk every morning or evening.',
        '😴 Sleep Routine: Set a consistent bedtime and wake time. Aim for 7-9 hours of quality sleep.',
        '📓 Mood Journal: Spend 5 minutes each evening writing down 3 things you did well or felt good about today.',
        '👥 Social Connection: Reach out to one friend or family member every day, even just a text or call.',
        '🧘 Grounding Practice: Practice 5-minute deep breathing when you feel overwhelmed.',
        '🌈 "The world is cruel, but also very beautiful." — Mikasa Ackerman, Attack on Titan',
      ],
      mild: [
        '💪 Your Growth: You\'re showing incredible self-awareness by checking in on your mental health. That\'s strength!',
        '🌟 Keep Going: Small consistent actions create big changes.',
        '🎯 Small Wins Matter: Celebrate every positive choice: good sleep, a workout, time with friends.',
        '☀️ Daily Sunshine: Spend 15 minutes outdoors each day.',
        '🎨 Protect Your Joy: Keep doing what makes you happy — hobbies, creativity, time with loved ones.',
        '🚀 Future Vision: Keep pursuing your dreams with the same determination you\'re showing today.',
        '🔥 "Hard work is worthless for those that don\'t believe in themselves." — Naruto Uzumaki, Naruto',
      ],
      none: [
        '🌟 You\'re doing great! Your mental health is in an excellent place.',
        '🔥 Keep Your Flame Alive: Your current practices are clearly working.',
        '💪 Your Momentum: Use this energy to pursue your goals and lift others up.',
        '🎯 Keep Evolving: Success isn\'t just about reaching the top — it\'s about continuous growth.',
        '🎉 Celebrate Yourself: You\'ve earned this peace of mind. Be proud!',
        '🏴‍☠️ "I don\'t want to conquer anything. I just think the guy with the most freedom in this ocean is the Pirate King!" — Monkey D. Luffy, One Piece',
      ]
    };

    if (suggestionsArray.length === 0) {
      if (/severe/i.test(fusedLabel)) suggestionsArray = fallback.severe;
      else if (/moderately severe|moderate/i.test(fusedLabel)) suggestionsArray = fallback.moderate;
      else if (/mild/i.test(fusedLabel)) suggestionsArray = fallback.mild;
      else suggestionsArray = fallback.none;
    }

    return (
      <div className="max-w-4xl mx-auto p-8 rounded-3xl bg-card/60 backdrop-blur-xl border border-black/10 dark:border-white/10 shadow-2xl relative overflow-hidden animate-in fade-in slide-in-from-bottom-5">

        {/* Decorative Background */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-secondary/10 rounded-full blur-[100px] translate-y-1/2 -translate-x-1/2 pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Score & Download */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-background/40 rounded-2xl p-6 border border-black/10 dark:border-white/5 text-center shadow-lg">
              <h2 className="text-lg font-bold font-heading mb-4 text-foreground">Assessment Result</h2>

              <div className="mb-4 relative inline-flex items-center justify-center">
                <svg className="w-32 h-32 -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="8" className="text-muted/20" />
                  <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="8" className="text-primary transition-all duration-1000 ease-out"
                    strokeDasharray="283"
                    strokeDashoffset={283 - (283 * (Math.min(Number(phqRawValue || phqScore || 0), 27) / 27))}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-bold text-foreground">{(phqRawValue !== null && !Number.isNaN(Number(phqRawValue))) ? String(Number(phqRawValue).toFixed(1)) : (phqScore || '0')}</span>
                  <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">PHQ-9 Score</span>
                </div>
              </div>

              <div className="space-y-1 mb-6">
                <div className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary leading-tight">
                  {String(fusedLabel)}
                </div>
                <div className="text-xs text-muted-foreground font-medium">Severity Level</div>
              </div>

              <div className="space-y-3">
                <button onClick={runRedo} disabled={redoing} className="w-full btn-secondary py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 group">
                  <svg className={`w-4 h-4 ${redoing ? 'animate-spin' : 'group-hover:-rotate-180 transition-transform duration-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                  {redoing ? 'Running...' : 'Redo Assessment'}
                </button>

                <button onClick={async function downloadReport() {
                  try {
                    const sid = localStorage.getItem('depresso_session_id');
                    if (!sid) return alert('No active session.');

                    // Enforce strict PHQ-based labeling for consistency in report
                    const scoreVal = (phqRawValue !== null && !Number.isNaN(Number(phqRawValue))) ? Number(phqRawValue) : (phqScore || 0);
                    const scoreDisplay = scoreVal.toFixed(1);

                    let reportLabel = 'Unknown';
                    // Strict mapping: 0-4 None, 5-9 Mild, 10-14 Moderate, 15+ Severe (Matches backend fix)
                    if (scoreVal <= 4) reportLabel = 'None–Minimal';
                    else if (scoreVal <= 9) reportLabel = 'Mild';
                    else if (scoreVal <= 14) reportLabel = 'Moderate';
                    // User requested "Moderately Severe" to show as just "Severe"
                    else reportLabel = 'Severe';

                    const escapeHtml = (text) => { const div = document.createElement('div'); div.textContent = text; return div.innerHTML; };
                    const renderMarkdown = (text) => {
                      const escaped = escapeHtml(text);
                      // Replace **text** with <strong>text</strong>
                      return escaped.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
                    };
                    const suggestionsHtml = suggestionsArray.map(s => `<li>${renderMarkdown(s)}</li>`).join('');

                    const html = `<!doctype html><html><head><meta charset="utf-8"><title>ACMA2 Assessment Report ${sid}</title><style>
    @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
    
    /* ACMA2 Fusion Theme: Dark Ambience + Light Clarity */
    :root {
      --primary: #059669;    /* Deep Emerald */
      --secondary: #0f172a;  /* Dark Slate */
      --accent: #d97706;     /* Muted Gold */
      --bg-dark: #020617;    /* Deep Night */
      --glass-light: rgba(255, 255, 255, 0.98);
      --text-main: #1e293b;
      --text-muted: #64748b;
    }

    * { margin: 0; padding: 0; box-sizing: border-box; }
    
    body { 
      font-family: 'Plus Jakarta Sans', sans-serif; 
      margin: 0; 
      padding: 40px; 
      background-color: var(--bg-dark);
      background-image: 
        radial-gradient(circle at 0% 0%, rgba(5, 150, 105, 0.15) 0%, transparent 50%),
        radial-gradient(circle at 100% 100%, rgba(15, 23, 42, 0.3) 0%, transparent 50%);
      color: var(--text-main); 
      line-height: 1.6; 
      -webkit-print-color-adjust: exact; 
      print-color-adjust: exact;
      min-height: 100vh;
      display: flex;
      justify-content: center;
    }
    
    .page { 
      max-width: 850px; 
      width: 100%;
      background: var(--glass-light);
      position: relative;
      border-radius: 24px;
      padding: 60px;
      box-shadow: 
        0 20px 50px -12px rgba(0, 0, 0, 0.5),
        0 0 0 1px rgba(255, 255, 255, 0.1);
      overflow: hidden;
    }

    /* Decorative Top Bar */
    .page::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 6px;
      background: linear-gradient(90deg, var(--primary), #34d399, var(--secondary));
    }
    
    /* Watermark */
    .watermark {
      position: absolute;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%) rotate(-45deg);
      font-size: 120px;
      font-weight: 800;
      color: rgba(0,0,0,0.03);
      pointer-events: none;
      white-space: nowrap;
      font-family: 'Outfit', sans-serif;
    }

    .header { 
      margin-bottom: 50px; 
      padding-bottom: 30px;
      border-bottom: 2px solid #f1f5f9;
      display: flex; 
      justify-content: space-between; 
      align-items: flex-end; 
      position: relative;
      z-index: 1;
    }
    
    .brand h1 { 
      font-family: 'Outfit', sans-serif;
      font-size: 36px; 
      font-weight: 800; 
      color: var(--secondary);
      letter-spacing: -1px;
      line-height: 1;
      margin-bottom: 8px;
    }
    
    .brand h1 span { color: var(--primary); }
    
    .brand-subtitle {
      font-size: 13px;
      color: var(--text-muted);
      font-weight: 500;
      letter-spacing: 1px;
      text-transform: uppercase;
    }
    
    .meta { 
      font-size: 11px; 
      color: var(--text-muted); 
      text-align: right; 
      font-weight: 600; 
      line-height: 1.8;
      background: #f8fafc;
      padding: 12px 20px;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
    }

    /* Result Section */
    .result-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      margin-bottom: 48px;
      position: relative;
      z-index: 1;
    }

    .card {
      background: #ffffff;
      padding: 32px;
      border-radius: 20px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
      text-align: center;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
    }

    .score-val { 
      font-family: 'Outfit', sans-serif;
      font-size: 64px; 
      font-weight: 800; 
      color: var(--secondary);
      line-height: 1; 
      letter-spacing: -2px;
      margin-bottom: 8px;
    }
    
    .score-label { 
      font-size: 11px; 
      text-transform: uppercase; 
      letter-spacing: 2px; 
      color: var(--text-muted); 
      font-weight: 700; 
    }

    .severity-badge {
      display: inline-block;
      padding: 12px 24px;
      border-radius: 100px;
      font-weight: 700;
      font-size: 16px;
      background: #f1f5f9;
      color: var(--secondary);
      margin-bottom: 8px;
    }

    /* Dynamic Severity Colors */
    .sev-low { background: #ecfdf5; color: #047857; }
    .sev-mild { background: #fefce8; color: #a16207; }
    .sev-mod { background: #fff7ed; color: #c2410c; }
    /* User request: Teal/Dark Teal for Severe - High Contrast */
    .sev-high { background: #0f766e; color: #ccfbf1; }

    h2 { 
      font-family: 'Outfit', sans-serif;
      font-size: 18px; 
      margin: 0 0 20px 0; 
      font-weight: 700; 
      color: var(--secondary);
      display: flex; 
      align-items: center; 
      gap: 12px;
    }
    
    h2::before {
      content: '';
      width: 6px;
      height: 24px;
      background: var(--primary);
      border-radius: 4px;
      display: inline-block;
    }

    .summary-box { 
      background: #f8fafc;
      padding: 24px 32px; 
      border-radius: 16px;
      color: var(--text-main); 
      font-size: 15px; 
      margin-bottom: 48px; 
      border: 1px solid #e2e8f0;
      line-height: 1.8;
      position: relative;
      z-index: 1;
    }

    ul { 
      margin: 0 0 48px 0; 
      padding: 0; 
      list-style: none; 
      display: grid; 
      gap: 12px; 
      position: relative;
      z-index: 1;
    }
    
    li { 
      background: #ffffff;
      padding: 16px 24px; 
      border-radius: 12px; 
      border: 1px solid #e2e8f0;
      font-family: 'Outfit', sans-serif; /* User request: Different font */
      font-weight: 500; /* User request: A little bit bold */
      font-size: 14px; 
      color: var(--text-main); 
      display: flex; 
      gap: 16px; 
      align-items: flex-start;
      box-shadow: 0 2px 4px rgba(0,0,0,0.02);
    }
    
    li::before { 
      content: "•"; 
      color: var(--primary); 
      font-size: 24px; 
      line-height: 0.8;
      font-weight: bold;
    }

    .footer { 
      margin-top: auto;
      padding-top: 32px; 
      border-top: 1px solid #f1f5f9; 
      text-align: center; 
      color: var(--text-muted); 
      font-size: 11px;
      font-weight: 500;
    }

    @media print { 
      body { background: #fff; padding: 0; }
      .page { 
        box-shadow: none; 
        max-width: none;
        width: 100%;
        padding: 40px;
        border-radius: 0;
      }
      .page::before { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
      .watermark { display: none; }
      .card, .summary-box, li, .meta, .severity-badge, .sev-low, .sev-mild, .sev-mod, .sev-high {
        print-color-adjust: exact; 
        -webkit-print-color-adjust: exact;
      }
    }
    </style></head><body>
    <div class="page">
      <div class="watermark">ACMA2</div>
      
      <div class="header">
        <div class="brand">
          <h1>ACMA2<span>.AI</span></h1>
          <div class="brand-subtitle">Clinical Assessment Report</div>
        </div>
        <div class="meta">
          ID: ${escapeHtml(sid)}<br/>
          DATE: ${new Date().toLocaleDateString()}<br/>
          TIME: ${new Date().toLocaleTimeString()}
        </div>
      </div>
      
      <div class="result-grid">
        <div class="card">
          <div class="score-val">${escapeHtml(scoreDisplay)}</div>
          <div class="score-label">PHQ-9 Score</div>
        </div>
        <div class="card">
          <div class="severity-badge ${reportLabel.includes('Severe') ? 'sev-high' :
                        reportLabel.includes('Moderate') ? 'sev-mod' :
                          reportLabel.includes('Mild') ? 'sev-mild' : 'sev-low'
                      }">
            ${escapeHtml(reportLabel)}
          </div>
          <div class="score-label">Severity Level</div>
        </div>
      </div>

      <h2>Analysis Summary</h2>
      <div class="summary-box">
        ${escapeHtml(summary)}
      </div>

      <h2>Recommended Actions</h2>
      <ul>${suggestionsHtml}</ul>

      <div class="footer">
        CONFIDENTIAL REPORT • GENERATED BY ACMA2 AI<br/>
        Not a medical diagnosis. If in crisis, seek professional help immediately.
      </div>
    </div>
    </body></html>`;
                    const w = window.open('', '_blank');
                    if (!w) { alert('Popup blocked — allow popups.'); return; }
                    w.document.write(html); w.document.close();
                    setTimeout(() => { try { w.focus(); w.print(); } catch (e) { } }, 600);
                  } catch (e) { alert('Failed to prepare report: ' + (e.message || e)); }
                }} className="w-full btn-primary py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-primary/25 hover:scale-[1.02] active:scale-[0.98] transition-all">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                  Download Report
                </button>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-muted/20 border border-black/10 dark:border-white/5 text-xs text-muted-foreground leading-snug">
              ⚠️ <strong>Disclaimer:</strong> This is informational, not a medical diagnosis. If in crisis, contact emergency services immediately.
            </div>
          </div>

          {/* Right Column: Summary & Suggestions */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-background/40 rounded-2xl p-6 border border-black/10 dark:border-white/10 shadow-sm">
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                Clinical Summary
              </h3>
              <p className="text-foreground leading-relaxed text-sm md:text-base">
                {summary}
              </p>
            </div>

            <div className="bg-background/40 rounded-2xl p-6 border border-black/10 dark:border-white/10 shadow-sm">
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">
                <svg className="w-4 h-4 text-amber-500 dark:text-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.6)] animate-pulse" fill="currentColor" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                Recommended Actions
              </h3>
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {suggestionsArray.map((s, i) => {
                  // Check for critical/immediate action
                  const isCritical = /IMMEDIATE|Crisis|Emergency|Danger|Unsafe/i.test(s) || s.includes('🚨');

                  // Simple markdown parser for **bold**
                  const renderText = (text) => {
                    const parts = text.split(/(\*\*.*?\*\*)/g);
                    return parts.map((part, index) => {
                      if (part.startsWith('**') && part.endsWith('**')) {
                        // Use text-inherit so it follows the parent color (dark in light mode, light in dark mode)
                        return <strong key={index} className="font-bold text-inherit drop-shadow-sm">{part.slice(2, -2)}</strong>;
                      }
                      return part;
                    });
                  };

                  return (
                    <div key={i} className={`flex gap-3 p-4 rounded-xl border transition-all duration-300 group
                      ${isCritical
                        ? 'bg-red-500/5 border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.1)] hover:shadow-[0_0_15px_rgba(239,68,68,0.2)]'
                        : 'bg-card/40 border-black/10 dark:border-white/10 shadow-[0_0_10px_rgba(139,92,246,0.05)] hover:bg-card/60 hover:border-black/15 dark:hover:border-white/20 hover:shadow-[0_0_20px_rgba(139,92,246,0.15)]'
                      }
                    `}>
                      <span className={`mt-0.5 flex-shrink-0 text-lg ${isCritical ? 'text-red-600 dark:text-red-400 animate-pulse' : 'text-secondary group-hover:text-primary transition-colors'}`}>
                        {isCritical ? '!' : '•'}
                      </span>
                      <span className={`text-sm leading-relaxed ${isCritical ? 'text-red-900 dark:text-red-100 font-medium' : 'text-foreground/90'}`}>
                        {renderText(s)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // fallback to MCQ-based summary
  const mcq = JSON.parse(localStorage.getItem('depresso_mcq') || '[]').map(v => Number(v) || 0);
  const total = mcq.reduce((s, n) => s + n, 0);
  let label = 'Not depressed';
  let advice = 'You appear not to show significant depressive symptoms. Maintain self-care and check in regularly.';
  if (total >= 5 && total <= 9) { label = 'Mildly depressed'; advice = 'You have some symptoms. Consider talking to someone you trust and monitoring symptoms.'; }
  if (total >= 10 && total <= 14) { label = 'Moderately depressed'; advice = 'Consider reaching out to a mental health professional for support and coping strategies.'; }
  if (total >= 15) { label = 'Severely depressed'; advice = 'Symptoms are significant. Please seek professional help and contact emergency services if you are at risk.'; }

  return (
    <div className="max-w-3xl mx-auto p-8 rounded-3xl bg-card/60 backdrop-blur-xl border border-white/10 shadow-2xl relative overflow-hidden text-center">
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-primary via-purple-500 to-secondary opacity-50" />

      <h2 className="text-3xl font-bold font-heading mb-4 text-foreground">Assessment Complete</h2>
      <div className="text-xl font-medium mb-6 text-foreground/80">Result: <span className="text-primary">{label}</span></div>

      <div className="bg-background/40 rounded-2xl p-6 border border-white/5 mb-8">
        <p className="text-lg text-muted-foreground leading-relaxed">
          "{advice}"
        </p>
      </div>

      <div className="inline-block px-4 py-2 rounded-lg bg-muted/30 text-xs text-muted-foreground border border-white/5">
        Score: {total} (Informational only)
      </div>
    </div>
  );
}

/* ---------------- Sign In / Sign Up ---------------- */

/* ---------------- History Page --------------ok-- */

function HistoryPage({ darkMode }) {
  const API_BASE = 'http://localhost:8000';
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      try {
        // Fetch all sessions (backend will return both legacy and user-nested sessions)
        const r = await fetch(`${API_BASE}/sessions`);
        if (r.ok) {
          const j = await r.json();
          if (mounted) setSessions(j.sessions || []);
        } else {
          if (mounted) setSessions([]);
        }
      } catch (e) {
        if (mounted) setSessions([]);
      } finally { if (mounted) setLoading(false); }
    }
    load();
    return () => { mounted = false; };
  }, []);

  // show only sessions belonging to current user (best-effort) or finalized locally
  const current = (() => { try { return JSON.parse(localStorage.getItem('depresso_user') || 'null'); } catch { return null; } })();
  const email = current && current.email;
  const filtered = sessions.filter(s => {
    try {
      // Match by stored user_email in session metadata (new sessions)
      if (email && s.metadata && (s.metadata.user_email === email || s.metadata.email === email)) return true;
      // Match by localStorage finalized flag (set during the assessment flow)
      if (localStorage.getItem(`depresso_finalized_${s.session_id}`)) return true;
      // Show any completed session (has inference result) — covers old sessions without email
      if (s.final_files && s.final_files.includes('inference_response.json')) return true;
      return false;
    } catch (e) { return false; }
  });
  // default: show only filtered (user) sessions; allow toggling to show all
  const [showAll, setShowAll] = useState(false);
  const displayed = showAll ? sessions : filtered;

  const [summaries, setSummaries] = useState({});

  useEffect(() => {
    let mounted = true;
    async function fetchSummaries() {
      const map = {};
      await Promise.all(displayed.map(async s => {
        try {
          if (s.final_files && s.final_files.includes('inference_response.json')) {
            const r = await fetch(`http://localhost:8000/session/${s.session_id}/finalized/inference_response.json`);
            if (r.ok) {
              const j = await r.json();
              const phq = j.results && j.results.phq_model;
              const sev = j.results && (j.results.severity_model || j.results.fused);
              let label = null;
              if (sev && sev.severity) label = String(sev.severity);
              else if (phq) {
                const v = (phq.score || phq.phq_score || phq.value || phq.prediction || phq.predicted_score);
                if (v != null) label = `PHQ ${Math.round(Number(v) || 0)}`;
              }
              if (!label && j.fused_severity) label = j.fused_severity;
              map[s.session_id] = label || 'Result available';
            }
          }
        } catch (e) { }
      }));
      if (mounted) setSummaries(map);
    }
    fetchSummaries();
    return () => { mounted = false; };
  }, [sessions]);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-3xl font-bold font-heading tracking-tight">Session History</h3>
        <div className="flex items-center gap-3 bg-card/40 px-4 py-2 rounded-full border border-white/5">
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mr-2">Show all</label>
          <div
            onClick={() => setShowAll(s => !s)}
            className={`w-10 h-5 rounded-full relative cursor-pointer transition-colors ${showAll ? 'bg-primary' : 'bg-muted'}`}
          >
            <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all shadow-sm ${showAll ? 'left-6' : 'left-1'}`} />
          </div>
        </div>
      </div>

      {displayed.length === 0 && (
        <div className="text-center py-20 bg-card/30 rounded-3xl border border-white/5 border-dashed">
          <div className="text-muted-foreground text-sm font-medium">No sessions found</div>
          <p className="text-xs text-muted-foreground/60 mt-1">Start a new assessment to see it here.</p>
        </div>
      )}

      <div className="grid gap-4">
        {displayed.map(s => (
          <div key={s.session_id} className="group relative bg-card/40 hover:bg-card/60 backdrop-blur-md p-6 rounded-2xl border border-white/5 transition-all hover:shadow-xl hover:-translate-y-1 overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-50">
              <svg className="w-24 h-24 text-primary/5 absolute -top-8 -right-8 rounded-full" fill="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /></svg>
            </div>

            <div className="flex flex-col md:flex-row md:items-start gap-6 relative z-10">
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10 text-primary">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Session ID</div>
                    <div className="flex items-center gap-2">
                      <div className="font-mono text-xs font-medium break-all flex-1">{s.session_id}</div>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(s.session_id).then(() => {
                            setCopiedId(s.session_id);
                            setTimeout(() => setCopiedId(null), 2000);
                          }).catch(() => {
                            alert('Failed to copy session ID');
                          });
                        }}
                        className="p-1.5 rounded-lg hover:bg-primary/10 transition-colors shrink-0"
                        title="Copy Session ID"
                      >
                        {copiedId === s.session_id ? (
                          <svg className="w-4 h-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4 text-muted-foreground hover:text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">Date</div>
                    <div className="text-sm font-medium">{s.metadata && (s.metadata.started_at || s.metadata.created_at) ? new Date(s.metadata.started_at || s.metadata.created_at).toLocaleDateString() : '-'}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">Result</div>
                    <div className={`text-sm font-bold ${summaries[s.session_id] ? 'text-primary' : 'text-muted-foreground'}`}>
                      {summaries[s.session_id] || (s.final_files && s.final_files.includes('inference_response.json') ? 'Processing...' : 'N/A')}
                    </div>
                  </div>
                </div>
              </div>

              <div className="w-full md:w-72 space-y-3 bg-background/30 p-4 rounded-xl border border-white/5">
                {s.final_files && s.final_files.includes('speech_audio.wav') && (
                  <audio controls src={`http://localhost:8000/session/${s.session_id}/finalized/speech_audio.wav`} className="w-full h-8 opacity-80 hover:opacity-100 transition-opacity" />
                )}

                <div className="flex gap-2">
                  {s.final_files && s.final_files.includes('speech_transcript.txt') && (
                    <a
                      href={`http://localhost:8000/session/${s.session_id}/finalized/speech_transcript.txt`}
                      target="_blank" rel="noopener noreferrer"
                      className="flex-1 py-2 px-3 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 text-xs font-bold text-center transition-colors flex items-center justify-center gap-2"
                    >
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                      Transcript
                    </a>
                  )}

                  {s.final_files && s.final_files.includes('inference_response.json') && (
                    <button onClick={async function downloadPdf() {
                      try {
                        const sid = s.session_id;
                        const [tRes, iRes] = await Promise.all([
                          fetch(`http://localhost:8000/session/${sid}/finalized/speech_transcript.txt`),
                          fetch(`http://localhost:8000/session/${sid}/finalized/inference_response.json`)
                        ]);
                        const transcript = tRes.ok ? await tRes.text() : '[Transcript not available]';
                        const inf = iRes.ok ? await iRes.json() : null;

                        const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Depresso Clinical Report - ${sid}</title>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #0f1016;
      --card-bg: rgba(255, 255, 255, 0.03);
      --card-border: rgba(255, 255, 255, 0.08);
      --text: #e2e8f0;
      --text-muted: #94a3b8;
      --primary: #6366f1; /* Indigo 500 */
      --secondary: #8b5cf6; /* Violet 500 */
      --accent: #d946ef; /* Fuchsia 500 */
      --success: #10b981;
      --warning: #f59e0b;
      --danger: #ef4444;
    }

    * { box-sizing: border-box; }
    
    body {
      font-family: 'Outfit', sans-serif;
      background-color: var(--bg);
      color: var(--text);
      margin: 0;
      padding: 40px;
      line-height: 1.6;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      min-height: 100vh;
      background-image: 
        radial-gradient(circle at 0% 0%, rgba(99, 102, 241, 0.15), transparent 40%),
        radial-gradient(circle at 100% 100%, rgba(139, 92, 246, 0.15), transparent 40%);
    }

    .report-container {
      max-width: 900px;
      margin: 0 auto;
    }

    /* Header */
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 40px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--card-border);
    }
    
    .logo {
      font-size: 28px;
      font-weight: 800;
      background: linear-gradient(135deg, #fff 0%, #a5b4fc 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      letter-spacing: -1px;
    }

    .report-meta {
      text-align: right;
      font-size: 13px;
      color: var(--text-muted);
    }

    /* Cards */
    .card {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: 16px;
      padding: 30px;
      margin-bottom: 24px;
      backdrop-filter: blur(10px);
      box-shadow: 0 4px 20px rgba(0,0,0,0.2);
    }
    
    .card-title {
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      font-weight: 700;
      color: var(--text-muted);
      margin-top: 0;
      margin-bottom: 20px;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .card-title::before {
      content: '';
      display: block;
      width: 4px;
      height: 16px;
      background: var(--primary);
      border-radius: 2px;
    }

    /* Stats Grid */
    .stats-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-bottom: 24px;
    }

    .stat-box {
      background: linear-gradient(145deg, rgba(255,255,255,0.05), rgba(255,255,255,0.01));
      border: 1px solid var(--card-border);
      border-radius: 12px;
      padding: 20px;
      text-align: center;
    }

    .stat-label { font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: var(--text-muted); margin-bottom: 8px; }
    .stat-value { font-size: 32px; font-weight: 800; color: #fff; }
    
    .sev-Severe { color: var(--danger); text-shadow: 0 0 20px rgba(239, 68, 68, 0.4); }
    .sev-Moderate { color: var(--warning); text-shadow: 0 0 20px rgba(245, 158, 11, 0.4); }
    .sev-Mild { color: var(--primary); }
    .sev-None-Minimal { color: var(--success); }

    /* Summary Text */
    .summary-text {
      font-size: 16px;
      line-height: 1.8;
      color: #e2e8f0;
    }

    /* JSON & Code */
    pre {
      background: rgba(0,0,0,0.3);
      padding: 20px;
      border-radius: 8px;
      overflow-x: auto;
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      color: #a5b4fc;
      border: 1px solid var(--card-border);
    }

    /* Footer */
    .footer {
      margin-top: 60px;
      text-align: center;
      font-size: 12px;
      color: var(--text-muted);
      border-top: 1px solid var(--card-border);
      padding-top: 20px;
    }

    @media print {
      body { background-color: #0f1016 !important; -webkit-print-color-adjust: exact; }
      .card { break-inside: avoid; border: 1px solid #333; }
    }
  </style>
</head>
<body>
  <div class="report-container">
    <header class="header">
      <div class="logo">Depresso</div>
      <div class="report-meta">
        SESSION ID: ${sid}<br/>
        DATE: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
      </div>
    </header>

    <div class="stats-grid">
      <div class="stat-box">
        <div class="stat-label">Severity Level</div>
        <div class="stat-value sev-${inf ? inf.severity : 'Unknown'}">${inf ? inf.severity : 'N/A'}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">PHQ-9 Score</div>
        <div class="stat-value">${inf && inf.phq_score !== undefined ? inf.phq_score : '--'}</div>
      </div>
    </div>

    <div class="card">
      <h3 class="card-title">Clinical Summary</h3>
      <div class="summary-text">
        ${inf && inf.summary ? inf.summary.replace(/\\n/g, '<br/>') : 'No summary available for this session.'}
      </div>
    </div>

    <div class="card">
      <h3 class="card-title">Transcript Record</h3>
      <div class="summary-text" style="font-size: 14px; color: var(--text-muted);">
        ${(transcript || 'No transcript available.').replace(/</g, '&lt;').replace(/\\n/g, '<br/>')}
      </div>
    </div>

    <div class="card">
      <h3 class="card-title">Detailed Analysis Tags</h3>
      <pre>${inf ? JSON.stringify({
                          confidence: inf.confidence,
                          logic: inf.logic,
                          classifier: inf.detailed_breakdown?.classifier?.prediction,
                          probabilities: inf.detailed_breakdown?.classifier?.probabilities
                        }, null, 2) : 'No data'}</pre>
    </div>

    <footer class="footer">
      <p>CONFIDENTIAL - GENERATED BY DEPRESSO AI<br/>This report is not a medical diagnosis. Please consult a professional.</p>
    </footer>
  </div>
</body>
</html>`;

                        const w = window.open('', '_blank');
                        if (!w) {
                          // Popup blocked fallback
                          const blob = new Blob([html], { type: 'text/html' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.target = '_blank';
                          a.click();
                          setTimeout(() => URL.revokeObjectURL(url), 1000);
                          return;
                        }
                        w.document.write(html);
                        w.document.close();
                        setTimeout(() => { try { w.focus(); w.print(); } catch (e) { } }, 600);
                      } catch (e) { alert('Failed to prepare PDF report: ' + (e.message || e)); }
                    }} className="flex-1 py-2 px-3 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 text-xs font-bold text-center transition-colors flex items-center justify-center gap-2">

                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                      Report
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SettingsPage({ darkMode, setDarkMode }) {
  // Mock User
  const user = JSON.parse(localStorage.getItem('depresso_user') || '{}');
  const [notifications, setNotifications] = useState(true);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20 animate-in fade-in slide-in-from-bottom-5">
      <h2 className="text-3xl font-bold font-heading mb-6 tracking-tight">Settings</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Card */}
        <div className="bg-card/60 backdrop-blur-xl p-6 rounded-3xl border border-white/10 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 transition-opacity opacity-50 group-hover:opacity-100" />

          <div className="flex items-center gap-5 mb-6 relative z-10">
            <div className={`w-16 h-16 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-2xl font-bold text-white shadow-xl ring-4 ring-background`}>
              {(user.name || 'U')[0]?.toUpperCase()}
            </div>
            <div>
              <h3 className="text-xl font-bold">{user.name || 'User'}</h3>
              <p className="text-sm text-muted-foreground">{user.email || 'No email connected'}</p>
            </div>
          </div>
          <button onClick={() => alert('Please use the dashboard profile menu to edit details.')} className="w-full py-3 rounded-xl bg-muted/50 text-sm font-semibold hover:bg-muted transition-colors border border-transparent hover:border-border">
            Manage Account
          </button>
        </div>

        {/* Appearance Card */}
        <div className="bg-card/60 backdrop-blur-xl p-6 rounded-3xl border border-white/10 shadow-lg relative overflow-hidden">
          <h3 className="text-lg font-bold mb-5 flex items-center gap-2">
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-500">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" /></svg>
            </div>
            Appearance
          </h3>
          <div className="flex items-center justify-between bg-muted/30 p-4 rounded-xl mb-3 border border-transparent hover:border-border transition-colors">
            <span className="text-sm font-semibold">Dark Mode</span>
            <button onClick={() => setDarkMode(!darkMode)} className={`w-12 h-6 rounded-full p-1 transition-colors ${darkMode ? 'bg-primary' : 'bg-muted-foreground/30'}`}>
              <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${darkMode ? 'translate-x-6' : ''}`} />
            </button>
          </div>
          <div className="flex items-center justify-between bg-muted/30 p-4 rounded-xl border border-transparent hover:border-border transition-colors">
            <span className="text-sm font-semibold">Animations</span>
            <div className="text-xs font-bold text-muted-foreground bg-background/50 px-2 py-1 rounded-md">Always On</div>
          </div>
        </div>

        {/* Notifications Card */}
        <div className="bg-card/60 backdrop-blur-xl p-6 rounded-3xl border border-white/10 shadow-lg">
          <h3 className="text-lg font-bold mb-5 flex items-center gap-2">
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-500">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
            </div>
            Notifications
          </h3>
          <div className="space-y-3">
            <label className="flex items-center justify-between cursor-pointer p-2 rounded-lg hover:bg-muted/30 transition-colors">
              <span className="text-sm font-medium">Daily Check-ins</span>
              <input type="checkbox" checked={notifications} onChange={e => setNotifications(e.target.checked)} className="accent-primary w-5 h-5 rounded-md" />
            </label>
            <label className="flex items-center justify-between cursor-pointer p-2 rounded-lg hover:bg-muted/30 transition-colors">
              <span className="text-sm font-medium">Weekly Reports</span>
              <input type="checkbox" defaultChecked className="accent-primary w-5 h-5 rounded-md" />
            </label>
          </div>
        </div>

        {/* Data & Privacy */}
        <div className="bg-card/60 backdrop-blur-xl p-6 rounded-3xl border border-white/10 shadow-lg md:col-span-2 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-destructive/50"></div>
          <h3 className="text-lg font-bold mb-5 flex items-center gap-2 text-destructive">
            <div className="p-2 rounded-lg bg-destructive/10">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            </div>
            Data & Privacy
          </h3>
          <div className="flex flex-col md:flex-row gap-6 items-center justify-between bg-destructive/5 p-5 rounded-2xl border border-destructive/10">
            <div className="text-sm">
              <p className="font-bold text-foreground mb-1">Delete Account Data</p>
              <p className="text-muted-foreground leading-relaxed max-w-md">Permanently remove all session history, transcripts, and local storage data. This action cannot be undone.</p>
            </div>
            <button onClick={() => { if (confirm('Are you sure? This cannot be undone.')) { localStorage.clear(); window.location.reload(); } }} className="px-6 py-2.5 bg-destructive text-destructive-foreground rounded-xl font-bold text-sm hover:bg-destructive/90 transition-all shadow-lg shadow-destructive/20 whitespace-nowrap">
              Delete All Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}



/* ---------------- Sign In ---------------- */

function SignIn({ onSuccess, onNavigate, darkMode, setDarkMode, bgVariant, setBgVariant }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!email || !password) return setError("Please fill all fields.");

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (res.ok && data.user) {
        // Login success
        const current = { ...data.user, password }; // password kept locally for session persistence if needed
        localStorage.setItem('depresso_user', JSON.stringify(current));
        return onSuccess && onSuccess(current);
      } else {
        return setError(data.detail || 'Invalid email or password.');
      }
    } catch (e) {
      console.error(e);
      return setError('Failed to connect to server. Ensure backend is running.');
    }
  }

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-500
      ${darkMode ? "bg-background" : "bg-background"}`}>

      {/* Background Elements */}
      <div className={`absolute inset-0 -z-10 ${darkMode ? 'opacity-30' : 'opacity-60'}`}>
        <div className={`absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full blur-[120px] animate-float ${darkMode ? 'bg-primary/10' : 'bg-primary/5'}`} />
        <div className={`absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full blur-[120px] animate-float ${darkMode ? 'bg-secondary/10' : 'bg-secondary/5'}`} style={{ animationDelay: '3s' }} />
      </div>

      <div className="w-full max-w-sm animate-fade-in-up">
        {/* Card */}
        <div className="bg-card/60 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/10 relative overflow-hidden">

          {/* Decorative top gradient line */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-secondary to-primary opacity-70" />

          <div className="absolute top-4 right-4 z-20">
            <button onClick={() => setDarkMode && setDarkMode(!darkMode)} className="p-2 rounded-full hover:bg-muted/50 transition-colors">
              {darkMode ? (
                <svg className="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              ) : (
                <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
              )}
            </button>
          </div>

          <div className="text-center mb-8">
            <h3 className="text-2xl font-bold font-heading mb-2">Welcome Back</h3>
            <p className="text-muted-foreground text-sm">Sign in to continue your journey</p>
          </div>

          <form onSubmit={submit} className="space-y-5">
            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm text-center font-medium animate-pulse">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Email</label>
              <input
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-muted/50 border-2 border-transparent focus:border-primary/50 focus:bg-background transition-all outline-none text-foreground placeholder-muted-foreground/70"
                type="email"
                placeholder="Email"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Password</label>
              <div className="relative">
                <input
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-muted/50 border-2 border-transparent focus:border-primary/50 focus:bg-background transition-all outline-none text-foreground placeholder-muted-foreground/70 pr-12"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-5 0-9.27-3.11-11-7 1.02-1.98 2.6-3.66 4.57-4.78M6.6 6.6L17.4 17.4M3 3l18 18" /></svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary w-full py-3.5 text-lg shadow-lg shadow-primary/20 hover:shadow-primary/40 mt-2"
            >
              Sign In
            </button>
          </form>

          <div className="mt-8 text-center space-y-4">
            <p className="text-sm text-muted-foreground">
              Don't have an account? <button type="button" onClick={() => onNavigate && onNavigate('signup')} className="text-primary hover:text-primary/80 font-bold hover:underline transition-all">Create one</button>
            </p>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('landing')}
              className="text-xs font-medium text-muted-foreground/60 hover:text-foreground transition-colors flex items-center justify-center gap-1 mx-auto"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              Back to Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Sign Up ---------------- */

function SignUp({ onSuccess, onNavigate, darkMode, setDarkMode, bgVariant, setBgVariant }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [age, setAge] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // Ensure form is blank on mount
    setName(''); setEmail(''); setPassword(''); setConfirm(''); setAge(''); setAccepted(false); setError('');
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!name || !email || !password || !age) return setError("Please complete all fields.");
    if (!email.includes('@')) return setError('Please provide a valid email address.');
    const ageNum = Number(age);
    if (Number.isNaN(ageNum) || ageNum < 15) return setError("You must be 15 years or older to sign up.");
    if (password !== confirm) return setError("Passwords do not match.");
    if (!accepted) return setError("You must accept the terms and conditions.");

    try {
      const res = await fetch(`${API_BASE}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, age: ageNum })
      });

      const data = await res.json();

      if (res.ok && data.user) {
        // Signup success
        const user = { ...data.user, password };
        localStorage.setItem('depresso_user', JSON.stringify(user));
        return onSuccess && onSuccess(user);
      } else {
        return setError(data.detail || 'Failed to create account.');
      }
    } catch (e) {
      console.error(e);
      return setError('Failed to connect to server.');
    }
  }

  return (
    <div className={`min-h-screen flex items-center justify-center p-6 relative overflow-hidden transition-colors duration-500
      ${darkMode ? "bg-background" : "bg-background"}`}>

      {/* Background Elements */}
      <div className={`absolute inset-0 -z-10 ${darkMode ? 'opacity-30' : 'opacity-60'}`}>
        <div className={`absolute top-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full blur-[120px] animate-float ${darkMode ? 'bg-secondary/10' : 'bg-secondary/5'}`} />
        <div className={`absolute bottom-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full blur-[120px] animate-float ${darkMode ? 'bg-primary/10' : 'bg-primary/5'}`} style={{ animationDelay: '3s' }} />
      </div>

      <div className="w-full max-w-md animate-fade-in-up">
        {/* Card */}
        <div className="bg-card/60 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/10 relative overflow-hidden">

          {/* Decorative top gradient line */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-secondary via-primary to-secondary opacity-70" />

          <div className="absolute top-4 right-4 z-20">
            <button onClick={() => setDarkMode && setDarkMode(!darkMode)} className="p-2 rounded-full hover:bg-muted/50 transition-colors">
              {darkMode ? (
                <svg className="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              ) : (
                <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
              )}
            </button>
          </div>

          <div className="text-center mb-6">
            <h3 className="text-3xl font-bold font-heading mb-2">Create Account</h3>
            <p className="text-muted-foreground text-sm">Join us to start your reflection journey</p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm text-center font-medium animate-pulse">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Name</label>
                <input value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-muted/50 border-2 border-transparent focus:border-primary/50 focus:bg-background transition-all outline-none text-foreground placeholder-muted-foreground/70" placeholder="Name" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Age</label>
                <input value={age} onChange={e => setAge(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-muted/50 border-2 border-transparent focus:border-primary/50 focus:bg-background transition-all outline-none text-foreground placeholder-muted-foreground/70" type="number" min="0" placeholder="Age" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Email</label>
              <input value={email} onChange={e => setEmail(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-muted/50 border-2 border-transparent focus:border-primary/50 focus:bg-background transition-all outline-none text-foreground placeholder-muted-foreground/70" type="email" placeholder="Email" />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Password</label>
              <div className="relative">
                <input value={password} onChange={e => setPassword(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-muted/50 border-2 border-transparent focus:border-primary/50 focus:bg-background transition-all outline-none text-foreground placeholder-muted-foreground/70 pr-10" type={showPassword ? 'text' : 'password'} placeholder="Password" />
                <button type="button" onClick={() => setShowPassword(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1">
                  {showPassword ? <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-5 0-9.27-3.11-11-7 1.02-1.98 2.6-3.66 4.57-4.78M6.6 6.6L17.4 17.4M3 3l18 18" /></svg> : <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">Confirm</label>
              <div className="relative">
                <input value={confirm} onChange={e => setConfirm(e.target.value)} className="w-full px-4 py-2.5 rounded-xl bg-muted/50 border-2 border-transparent focus:border-primary/50 focus:bg-background transition-all outline-none text-foreground placeholder-muted-foreground/70 pr-10" type={showConfirm ? 'text' : 'password'} placeholder="Confirm Password" />
                <button type="button" onClick={() => setShowConfirm(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1">
                  {showConfirm ? <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-5 0-9.27-3.11-11-7 1.02-1.98 2.6-3.66 4.57-4.78M6.6 6.6L17.4 17.4M3 3l18 18" /></svg> : <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>}
                </button>
              </div>
            </div>

            <div className="flex items-start gap-3 mt-4 p-3 rounded-lg bg-muted/30">
              <input id="tc" type="checkbox" checked={accepted} onChange={e => setAccepted(e.target.checked)} className="w-5 h-5 accent-primary rounded cursor-pointer mt-0.5" />
              <label htmlFor="tc" className="text-xs text-muted-foreground leading-snug cursor-pointer">
                I accept the <button type="button" onClick={() => setShowTerms(true)} className="text-primary hover:underline font-semibold">terms and conditions</button> and confirm I am 15+ years old.
              </label>
            </div>

            {showTerms && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
                <div className="bg-card text-card-foreground p-6 rounded-2xl shadow-2xl max-w-lg w-full text-left border border-border animate-scale-in">
                  <h4 className="text-xl font-bold mb-4 font-heading">Terms and Conditions</h4>
                  <div className="space-y-4 text-xs text-muted-foreground max-h-64 overflow-y-auto pr-2">
                    <div>
                      <strong className="text-foreground block mb-1">1. Acceptance of Terms</strong>
                      <p>By using Depresso, you agree to these terms. If you disagree, please do not use the app.</p>
                    </div>
                    <div>
                      <strong className="text-foreground block mb-1">2. Medical Disclaimer</strong>
                      <p>Depresso is not a medical device. Consult a professional for medical advice.</p>
                    </div>
                    <div>
                      <strong className="text-foreground block mb-1">3. Privacy</strong>
                      <p>Data is processed locally. We value your privacy and do not sell your data.</p>
                    </div>
                    <div>
                      <strong className="text-foreground block mb-1">4. User Responsibilities</strong>
                      <p>You agree to provide accurate information and keep your account secure.</p>
                    </div>
                    <div>
                      <strong className="text-foreground block mb-1">5. Availability</strong>
                      <p>We strive for uptime but do not guarantee it. Service may change without notice.</p>
                    </div>
                    <div>
                      <strong className="text-foreground block mb-1">6. Intellectual Property</strong>
                      <p>All rights reserved. Content is protected by copyright laws.</p>
                    </div>
                    <div>
                      <strong className="text-foreground block mb-1">7. Liability</strong>
                      <p>We are not liable for damages arising from use. Use at your own risk.</p>
                    </div>
                  </div>
                  <div className="mt-6 text-right">
                    <button onClick={() => setShowTerms(false)} className="btn-primary px-6 py-2 text-sm">Close</button>
                  </div>
                </div>
              </div>
            )}

            <button type="submit" className="btn-primary w-full py-3.5 text-lg shadow-lg shadow-primary/20 hover:shadow-primary/40 mt-4">
              Create Account
            </button>
          </form>

          <div className="mt-8 text-center space-y-4">
            <p className="text-sm text-muted-foreground">
              Already have an account? <button type="button" onClick={() => onNavigate && onNavigate('signin')} className="text-primary hover:text-primary/80 font-bold hover:underline transition-all">Sign In</button>
            </p>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('landing')}
              className="text-xs font-medium text-muted-foreground/60 hover:text-foreground transition-colors flex items-center justify-center gap-1 mx-auto"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              Back to Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Dashboard ---------------- */

function Dashboard({ darkMode, setDarkMode, onSignOut, bgVariant, setBgVariant }) {
  const [collapsed, setCollapsed] = useState(false);
  const [page, setPage] = useState("home");
  const [stage, setStage] = useState("speech");
  const [showProfile, setShowProfile] = useState(false);
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('depresso_user')) || null; } catch { return null; }
  });
  const avatarRef = useRef(null);
  const profileRef = useRef(null);
  const menuRef = useRef(null);
  const menuContainerRef = useRef(null);
  // Profile edit state for dropdown
  const [editingNameProfile, setEditingNameProfile] = useState(false);
  const [profileNameInput, setProfileNameInput] = useState(() => (user && user.name) ? user.name : '');
  const profileEditKey = (() => { try { return `depresso_profile_edits:${(user && user.email) ? user.email : 'anon'}`; } catch { return 'depresso_profile_edits:anon'; } })();
  const [profileEdits, setProfileEdits] = useState(() => { try { return parseInt(localStorage.getItem(profileEditKey) || '0', 10); } catch { return 0; } });
  const [showStartModal, setShowStartModal] = useState(false);
  const [previewSessionId, setPreviewSessionId] = useState('');
  const [quote, setQuote] = useState('Take small steps — each one matters.');

  const bgOptions = ['neon'];

  const [showTopBar, setShowTopBar] = useState(true);
  const lastScrollY = useRef(0);
  const handleMainScroll = (e) => {
    const now = e.currentTarget.scrollTop;
    if (now > 50 && now > lastScrollY.current) setShowTopBar(false);
    else if (now < lastScrollY.current || now < 50) setShowTopBar(true);
    lastScrollY.current = now;
  };

  useEffect(() => {
    const s = JSON.parse(localStorage.getItem('depresso_user') || 'null');
    setUser(s);
  }, []);

  useEffect(() => {
    // keep profile name input in sync when user changes
    setProfileNameInput((user && user.name) ? user.name : '');
  }, [user]);

  // allow navigation shortcuts: if some code sets page to 'mcq', show assessment page and open MCQ stage
  useEffect(() => {
    if (page === 'mcq') {
      setPage('assessment');
      setStage('mcq');
    }
  }, [page]);

  // Check for resume session flag on mount
  useEffect(() => {
    try {
      const assessmentPage = localStorage.getItem('depresso_assessment_page');
      if (assessmentPage === 'mcq') {
        setPage('assessment');
        setStage('mcq');
        localStorage.removeItem('depresso_assessment_page');
      }
    } catch (e) { }
  }, []);

  // if a session id exists from a previous run, resume assessment automatically
  // NOTE: only auto-resume when an explicit in-memory flag is present. This
  // prevents unexpected auto-resume when opening the app fresh (e.g. from
  // VSCode/preview) while preserving resume-after-start behavior.
  useEffect(() => {
    try {
      const sid = localStorage.getItem('depresso_session_id');
      const autoResume = (() => { try { return sessionStorage.getItem('depresso_auto_resume'); } catch (e) { return null; } })();
      if (sid && autoResume === '1') {
        // Only auto-resume if the session has NOT been finalized. If the session
        // was finalized, leave the user on the dashboard/welcome area so reloads
        // after finishing do not jump back into the assessment flow.
        const finalized = localStorage.getItem(`depresso_finalized_${sid}`);
        if (!finalized) {
          setPage('assessment');
          setStage('speech');
        }
      }
    } catch (e) { }
  }, []);

  // rotating inspirational / reflective quotes
  useEffect(() => {
    const quotes = [
      // --- Spider-Man (Resilience & Responsibility) ---
      'With great power comes great responsibility. — Spider-Man',
      'No matter how hard it gets, you always get back up. — Spider-Man',
      'You’re not weak for struggling. You’re human. — Spider-Man',
      'Doing your best still matters, even when it feels small. — Spider-Man',
      'It’s a leap of faith. That’s all it is, Miles. A leap of faith. — Peter B. Parker',
      'You help someone, you help everyone. — Spider-Man',

      // --- Naruto Uzumaki (Never Give Up) ---
      'If you don’t give up, you still have a chance. — Naruto Uzumaki',
      'People become strong because they have something to protect. — Naruto Uzumaki',
      'It’s okay to lean on others sometimes. — Naruto Uzumaki',
      'I’m not gonna run away, I never go back on my word! — Naruto Uzumaki',
      'Failing doesn’t give you a reason to give up, as long as you believe. — Naruto Uzumaki',
      'Hard work is worthless for those that don’t believe in themselves. — Naruto Uzumaki',

      // --- Itachi Uchiha (Insight & Self-Acceptance) ---
      'He who forgives and acknowledges himself... that is what it truly means to be strong. — Itachi Uchiha',
      'Growth occurs when one goes beyond one’s limits. — Itachi Uchiha',
      'No matter what you do, never forget the people who love you. — Itachi Uchiha',
      'You simply have to figure out what you can’t do, and then do what you can. — Itachi Uchiha',
      'It is not wise to judge others based on your own preconceptions. — Itachi Uchiha',

      // --- Sasuke Uchiha (Determination & Path) ---
      'I will carve my own path. — Sasuke Uchiha',
      'I am not the same person I was then. — Sasuke Uchiha',
      'My dream is not in the future. It lies in the past. But I will keep moving. — Sasuke Uchiha',
      'Only I can destroy the darkness within me. — Sasuke Uchiha',

      // --- Gojo Satoru (Confidence & Strength) ---
      'Don’t worry, I’m the strongest. — Gojo Satoru',
      'It’ll be fine. I’m the strongest there is. — Gojo Satoru',
      'Dying to win and risking death to win... are completely different. — Gojo Satoru',
      'Searching for someone to blame is just a pain. — Gojo Satoru',
      'Throughout heaven and earth, I alone am the honored one. — Gojo Satoru',

      // --- Monkey D. Luffy (Freedom & Hope) ---
      'No matter how hard it is, don’t stop believing in yourself. — Monkey D. Luffy',
      'You don’t have to be perfect to keep going. — Monkey D. Luffy',
      'As long as you’re alive, something good can still happen. — Monkey D. Luffy',
      'I don’t want to conquer anything. I just want to be free. — Monkey D. Luffy',
      'If you don’t take risks, you can’t create a future. — Monkey D. Luffy',

      // --- Roronoa Zoro (Discipline & Resolve) ---
      'I endure so I can move forward tomorrow. — Roronoa Zoro',
      'Pain passes. Resolve stays. — Roronoa Zoro',
      'When I decided to follow my dream, I had already discarded my hesitation. — Roronoa Zoro',
      'A wound that’d make an ordinary man fall... I won’t lose to it. — Roronoa Zoro',

      // --- Tanjiro Kamado (Resilience & Kindness) ---
      'Drive your heart burning! Grit your teeth and move forward! — Tanjiro Kamado',
      'No matter how many people you may lose, you have no choice but to go on living. — Tanjiro Kamado',
      'I can do it. I know I can do it. I’m the guy who gets it done. — Tanjiro Kamado',
      'Life can be painful, but we must protect those who matter. — Tanjiro Kamado',

      // --- All Might (Hope & Reassurance) ---
      'It is fine now. Why? Because I am here! — All Might',
      'Whether you win or lose, looking back and learning from your experience is part of life. — All Might',
      'You can become a hero. — All Might',
      'Go beyond! Plus Ultra! — All Might',

      // --- Ayanokoji Kiyotaka (Self-Reflection) ---
      'People grow stronger when they understand themselves. — Ayanokoji Kiyotaka',
      'Staying calm is sometimes the strongest move. — Ayanokoji Kiyotaka',
      'I will win. That is all that matters. — Ayanokoji Kiyotaka',
      'To win, you must be willing to do whatever it takes. — Ayanokoji Kiyotaka'
    ];
    setQuote(quotes[Math.floor(Math.random() * quotes.length)]);
    const t = setInterval(() => setQuote(quotes[Math.floor(Math.random() * quotes.length)]), 5000);
    return () => clearInterval(t);
  }, []);

  const API_BASE = 'http://localhost:8000';

  async function beginAssessment() {
    // clear previous client state, create a fresh session on the server
    try {
      try { localStorage.removeItem('depresso_speech'); } catch (e) { }
      try { localStorage.removeItem('depresso_speech_audioFlags'); } catch (e) { }
      try { localStorage.removeItem('depresso_mcq'); } catch (e) { }
      try { localStorage.removeItem('depresso_inference'); } catch (e) { }
      // remove any old session id first
      try { localStorage.removeItem('depresso_session_id'); } catch (e) { }

      const res = await fetch(`${API_BASE}/session/start`, { method: 'POST', body: new URLSearchParams({ user_email: (() => { try { return JSON.parse(localStorage.getItem('depresso_user') || '{}').email || ''; } catch { return ''; } })() }) });
      if (res.ok) {
        const j = await res.json();
        const sid = j.session_id;
        localStorage.setItem('depresso_session_id', sid);
        try { sessionStorage.setItem('depresso_auto_resume', '1'); } catch (e) { }
        setShowStartModal(false);
        setPage('assessment');
        setStage('speech');
      } else {
        // fallback: still navigate but keep existing session (if any)
        setShowStartModal(false);
        setPage('assessment');
        setStage('speech');
      }
    } catch (e) {
      setShowStartModal(false);
      setPage('assessment');
      setStage('speech');
    }
  }

  // robust outside-click for profile dropdown and menu
  useEffect(() => {
    function handler(e) {
      const t = e.target;
      if (avatarRef.current && avatarRef.current.contains(t)) return; // clicked avatar
      if (profileRef.current && profileRef.current.contains(t)) return; // clicked inside profile
      if (menuRef.current && menuRef.current.contains(t)) return; // clicked menu button
      if (menuContainerRef.current && menuContainerRef.current.contains(t)) return; // clicked inside menu dropdown
      setShowProfile(false);
      setMenuOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchSessionId, setSearchSessionId] = useState('');
  const [loadSessionOpen, setLoadSessionOpen] = useState(false);
  const [resumeMcqOpen, setResumeMcqOpen] = useState(false);
  const [resumeSessionId, setResumeSessionId] = useState('');

  return (
    <div className={`flex h-screen overflow-hidden text-foreground bg-background transition-colors duration-300`}>
      <div className="flex-1 flex flex-col relative">
        <TopBar onAvatarClick={() => setShowProfile(s => !s)} darkMode={darkMode} setDarkMode={setDarkMode} avatarRef={avatarRef} onMenuToggle={() => setMenuOpen(o => !o)} menuRef={menuRef} user={user} show={showTopBar} />

        {showProfile && (
          <div ref={profileRef} className="fixed top-20 right-6 z-50 w-80 animate-in fade-in slide-in-from-top-5">
            <div className="bg-card/90 backdrop-blur-xl p-5 rounded-3xl shadow-2xl border border-white/10 text-card-foreground">
              <div className="flex items-center gap-4 mb-5 pb-5 border-b border-border">
                {/* Random Avatar Gradient based on name */}
                <div className="relative w-12 h-12 rounded-full shadow-lg overflow-hidden shrink-0 border border-white/10">
                  {user?.avatar ? (
                    <img src={user.avatar} className="w-full h-full object-cover" alt="Profile" />
                  ) : (
                    <div className={`w-full h-full flex items-center justify-center text-lg font-bold text-white bg-gradient-to-br
                      ${(() => {
                        const n = user?.name || 'U';
                        const c = n.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
                        const g = [
                          'from-red-500 to-orange-500', 'from-orange-500 to-amber-500', 'from-amber-500 to-yellow-500',
                          'from-lime-500 to-green-500', 'from-emerald-500 to-teal-500', 'from-teal-500 to-cyan-500',
                          'from-cyan-500 to-sky-500', 'from-sky-500 to-blue-500', 'from-blue-500 to-indigo-500',
                          'from-indigo-500 to-violet-500'
                        ];
                        return g[c % g.length];
                      })()}`}>
                      {(user?.name || 'U')[0].toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  {editingNameProfile ? (
                    <div className="space-y-2">
                      <input value={profileNameInput} onChange={e => setProfileNameInput(e.target.value)} className="w-full text-sm bg-muted/50 p-2 rounded-lg border border-transparent focus:border-primary/50 outline-none" placeholder="Enter new name" />
                      <div className="flex gap-2 text-xs font-semibold">
                        <button onClick={() => {
                          if (!profileNameInput.trim()) return;
                          if (profileEdits >= 2) { alert("You have reached the maximum number of name changes."); return; }

                          const updated = { ...(user || {}), name: profileNameInput.trim() };
                          try { localStorage.setItem('depresso_user', JSON.stringify(updated)); } catch (e) { }

                          // Update global user list if exists
                          try {
                            const users = JSON.parse(localStorage.getItem('depresso_users') || '[]');
                            const idx = users.findIndex(x => (x.email || '').toLowerCase() === (updated.email || '').toLowerCase());
                            if (idx !== -1) { users[idx] = updated; localStorage.setItem('depresso_users', JSON.stringify(users)); }
                          } catch (e) { }

                          setUser(updated);
                          const newEdits = profileEdits + 1;
                          setProfileEdits(newEdits);
                          try { localStorage.setItem(profileEditKey, String(newEdits)); } catch (e) { }
                          setEditingNameProfile(false);
                        }} className="text-primary hover:underline">Save</button>
                        <button onClick={() => setEditingNameProfile(false)} className="text-muted-foreground hover:text-foreground">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="font-bold text-lg truncate leading-tight">{user?.name || 'Guest'}</div>
                      <div className="text-xs text-muted-foreground truncate">{user?.email || 'No email'}</div>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-1 mb-5">
                <button
                  onClick={() => {
                    if (profileEdits >= 2) { alert("Name change limit reached (2 changes max)."); return; }
                    setEditingNameProfile(true);
                  }}
                  disabled={profileEdits >= 2}
                  className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium transition-colors flex items-center gap-3
                    ${profileEdits >= 2 ? 'opacity-50 cursor-not-allowed text-muted-foreground' : 'hover:bg-muted/50 text-foreground'}`}
                >
                  <svg className="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  Edit Name {profileEdits >= 2 && <span className="text-xs text-destructive ml-auto">(Limit reached)</span>}
                </button>

                <label className="w-full text-left px-3 py-2 rounded-xl text-sm font-medium hover:bg-muted/50 transition-colors flex items-center gap-3 text-foreground cursor-pointer group">
                  <input type="file" accept="image/*" className="hidden" onChange={e => {
                    const f = e.target.files[0];
                    if (!f) return;
                    if (f.size > 2000000) return alert("Image too large (max 2MB)");
                    const r = new FileReader();
                    r.onload = ev => {
                      const updated = { ...(user || {}), avatar: ev.target.result };
                      setUser(updated);
                      try { localStorage.setItem('depresso_user', JSON.stringify(updated)); } catch (e) { }
                      try {
                        const users = JSON.parse(localStorage.getItem('depresso_users') || '[]');
                        const idx = users.findIndex(x => (x.email || '').toLowerCase() === (updated.email || '').toLowerCase());
                        if (idx !== -1) { users[idx] = updated; localStorage.setItem('depresso_users', JSON.stringify(users)); }
                      } catch (e) { }
                    };
                    r.readAsDataURL(f);
                  }} />
                  <svg className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  Update Profile Picture
                </label>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border mt-2">
                <button onClick={() => { onSignOut && onSignOut(); setShowProfile(false); }} className="px-5 py-2 rounded-full bg-destructive/10 text-destructive text-sm font-semibold hover:bg-destructive/20 transition-colors w-full flex items-center justify-center gap-2">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Dropdown Menu */}
        {menuOpen && (
          <div ref={menuContainerRef} className="fixed top-20 left-6 z-40 w-72 animate-in fade-in slide-in-from-top-5">
            <div className="bg-card/90 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/10 overflow-hidden py-2" >
              <div className="px-5 py-3 text-xs font-bold text-muted-foreground uppercase tracking-wider">Navigation</div>

              <div className="px-2 space-y-1">
                <button onClick={() => { setPage('home'); setMenuOpen(false); }} className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-white/5 transition-all text-left group">
                  <div className="p-2 rounded-lg bg-orange-500/10 text-orange-500 group-hover:bg-orange-500/20">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
                  </div>
                  <div>
                    <div className="font-semibold text-sm">Dashboard</div>
                  </div>
                </button>

                <button onClick={() => { setPage('history'); setMenuOpen(false); }} className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-white/5 transition-all text-left group">
                  <div className="p-2 rounded-lg bg-rose-500/10 text-rose-500 group-hover:bg-rose-500/20">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                  <div className="font-semibold text-sm">History</div>
                </button>

                <button onClick={() => { setPage('settings'); setMenuOpen(false); }} className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-white/5 transition-all text-left group">
                  <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500 group-hover:bg-emerald-500/20">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  </div>
                  <div className="font-semibold text-sm">Settings</div>
                </button>
              </div>

              <div className="border-t border-white/5 my-2 mx-4" />
              <div className="px-5 py-2">
                <button onClick={() => setLoadSessionOpen(!loadSessionOpen)} className="text-xs font-bold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors mb-2 w-full text-left flex justify-between">
                  <span>Load Session</span> <span>{loadSessionOpen ? '−' : '+'}</span>
                </button>
                {loadSessionOpen && (
                  <div className="flex gap-2 animate-in slide-in-from-top-2">
                    <input value={searchSessionId} onChange={e => setSearchSessionId(e.target.value)} placeholder="Session ID" className="flex-1 text-xs bg-muted/50 p-2 rounded-lg border border-transparent focus:border-primary/50 outline-none" />
                    <button onClick={async () => {
                      const sid = searchSessionId.trim();
                      if (!sid) return alert('Please enter a session ID');

                      try {
                        // Check if session exists by trying to fetch its state
                        // utilizing the text/next endpoint which is more reliable than checking for static files directly
                        const checkRes = await fetch(`http://localhost:8000/text/next/${sid}`);
                        if (checkRes.status === 404) {
                          // Fallback: try checking if finalized transcript exists
                          const finalCheck = await fetch(`http://localhost:8000/session/${sid}/finalized/speech_transcript.txt`);
                          if (!finalCheck.ok) throw new Error('Session not found on server.');
                        } else if (!checkRes.ok) {
                          throw new Error('Server error checking session.');
                        }

                        // Load session data
                        localStorage.setItem('depresso_session_id', sid);
                        localStorage.setItem(`depresso_finalized_${sid}`, '1');

                        // Try to load existing inference results
                        try {
                          const infRes = await fetch(`http://localhost:8000/session/${sid}/finalized/inference_response.json`);
                          if (infRes.ok) {
                            const infData = await infRes.json();
                            localStorage.setItem(`depresso_inference_${sid}`, JSON.stringify(infData));
                          } else {
                            // If finalized but no inference, maybe it's just raw speech/text.
                            // We can try to run inference or just load what we have.
                          }
                        } catch (e) { console.log("Inference load skipped", e); }

                        // Navigate to assessment page
                        setMenuOpen(false);
                        setPage('assessment');
                        // if we loaded a finalized session, go to results
                        setStage('results');
                      } catch (e) {
                        alert('Error loading session: ' + e.message);
                      }
                    }} className="px-3 py-1 bg-primary text-primary-foreground rounded-lg text-xs font-bold">Load</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div onScroll={handleMainScroll} className={`flex-1 p-8 pt-24 transition-colors relative overflow-auto scroll-smooth`}>
          <AnimeBackground darkMode={darkMode} variant={bgVariant} />

          {/* Home Content */}
          {page === "home" && (
            <div className="flex flex-col items-center justify-center min-h-[80%] animate-fade-in-up">
              <div className="bg-card/40 backdrop-blur-xl border border-white/10 p-10 rounded-3xl shadow-2xl max-w-2xl w-full text-center relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-primary/5 to-violet-500/5 dark:from-primary/5 dark:via-primary/5 dark:to-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                <h2 className="text-4xl font-black font-heading tracking-tight mb-4">
                  Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-indigo-500 to-violet-500 dark:from-primary dark:via-primary dark:to-secondary">{user?.name || 'Friend'}</span>
                </h2>
                <p className="text-lg text-muted-foreground mb-10 max-w-md mx-auto leading-relaxed">
                  Your safe space for reflection is ready. Take a moment for yourself today.
                </p>

                <button
                  onClick={() => {
                    setPreviewSessionId('SES-' + Math.random().toString(36).substr(2, 6).toUpperCase());
                    setShowStartModal(true);
                  }}
                  className="btn-primary px-10 py-4 text-lg shadow-xl shadow-primary/20 hover:shadow-primary/40 relative z-10"
                >
                  Start New Session
                </button>

                {/* Decorative blobs */}
                <div className="absolute -top-12 -left-12 w-32 h-32 bg-primary/20 rounded-full blur-3xl animate-pulse" />
                <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-secondary/20 rounded-full blur-3xl animate-pulse delay-700" />
              </div>

              {/* Stats / Quick Cards could go here later */}
            </div>
          )}

          {page === "assessment" && (
            <div className="animate-in fade-in zoom-in-95 duration-300">
              {stage === 'speech' && <SpeechAssessment darkMode={darkMode} onComplete={() => setStage('mcq')} />}
              {stage === 'mcq' && <MCQAssessment darkMode={darkMode} onFinish={() => setStage('processing')} />}
              {stage === 'processing' && <ProcessingScreen darkMode={darkMode} onDone={() => setStage('results')} />}
              {stage === 'results' && <ResultsScreen />}
            </div>
          )}
          {page === "history" && (
            <div className="animate-in fade-in slide-in-from-bottom-5">
              <HistoryPage darkMode={darkMode} />
            </div>
          )}
          {page === "settings" && (
            <div className="animate-in fade-in slide-in-from-bottom-5">
              <SettingsPage darkMode={darkMode} setDarkMode={setDarkMode} />
            </div>
          )}
        </div>

        {/* Start Assessment Modal */}
        {showStartModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
            <div className="bg-card dark:bg-card text-card-foreground p-8 rounded-3xl shadow-2xl max-w-md w-full border border-white/10 relative overflow-hidden text-center">

              <h3 className="text-2xl font-bold mb-2 font-heading">Ready to begin?</h3>

              {/* Session ID hidden per user request */}

              <p className="text-muted-foreground mb-8 text-sm leading-relaxed">
                This session includes a few spoken prompts followed by a short questionnaire. All data is processed locally on your device.
              </p>

              <div className="space-y-3">
                <button onClick={() => beginAssessment()} className="btn-primary w-full py-3.5 shadow-lg flex items-center justify-center gap-2 text-lg font-bold hover:scale-105 transition-transform">
                  <span>Begin Session</span>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                </button>
                <button onClick={() => setShowStartModal(false)} className="px-6 py-2 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                  Not now
                </button>
              </div>
            </div>
          </div>
        )}


        {/* Floating Quote */}
        {/* Floating Quote - Only show in overview/home */}
        {page === 'home' && (
          <div className="fixed left-6 bottom-6 z-40 pointer-events-none">
            <div className="bg-card/90 backdrop-blur-md text-foreground text-xs font-medium rounded-2xl px-5 py-3 shadow-xl border border-white/10 flex items-center gap-3 animate-fade-in-up">
              <span>"{quote}"</span>
            </div>
          </div>
        )}
      </div >
    </div >
  );
}

/* ---------------- App Root ---------------- */

export default function App() {
  const [route, setRoute] = useState(() => localStorage.getItem('depresso_route') || 'landing');
  const [darkMode, setDarkMode] = useState(() => {
    const v = localStorage.getItem('depresso_dark');
    return v ? JSON.parse(v) : false;
  });

  const [bgVariant, setBgVariant] = useState(() => localStorage.getItem('depresso_bg_variant') || 'neon');

  // Link browser history (Back/Forward buttons) to App route
  useEffect(() => {
    // Handle "Back" button
    const handlePopState = (event) => {
      if (event.state?.route) {
        // Check if user is logged in
        const loggedInUser = (() => {
          try {
            return JSON.parse(localStorage.getItem('depresso_user'));
          } catch {
            return null;
          }
        })();

        // If user is logged in and trying to navigate to landing/signin/signup,
        // prevent navigation and keep them on dashboard
        if (loggedInUser && ['landing', 'signin', 'signup'].includes(event.state.route)) {
          // Push the dashboard route back to prevent navigation away
          window.history.pushState({ route: 'dashboard' }, '', '#dashboard');
          setRoute('dashboard');
          return;
        }

        setRoute(event.state.route);
      }
    };
    window.addEventListener('popstate', handlePopState);

    // Set initial state
    if (!window.history.state) {
      window.history.replaceState({ route }, '', `#${route}`);
    }

    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Push new route to history when it changes (unless it came from history pop)
  // Also enforce authentication: logged-in users cannot navigate to landing/signin/signup
  useEffect(() => {
    // Check if user is logged in
    const loggedInUser = (() => {
      try {
        return JSON.parse(localStorage.getItem('depresso_user'));
      } catch {
        return null;
      }
    })();

    // If user is logged in and route is being changed to landing/signin/signup,
    // prevent the change and force them back to dashboard
    if (loggedInUser && ['landing', 'signin', 'signup'].includes(route)) {
      setRoute('dashboard');
      window.history.replaceState({ route: 'dashboard' }, '', '#dashboard');
      return;
    }

    if (window.history.state?.route !== route) {
      window.history.pushState({ route }, '', `#${route}`);
    }
  }, [route]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('depresso_dark', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('depresso_dark', 'false');
    }
  }, [darkMode]);


  // End session on unload / exit and ensure reload starts a fresh session.
  useEffect(() => {
    const API_BASE = 'http://localhost:8000';

    function endSessionBeacon(sid) {
      try {
        if (!sid) return;
        const url = `${API_BASE}/session/${sid}/end`;
        // sendBeacon is best-effort and synchronous for unload
        if (navigator.sendBeacon) {
          try { navigator.sendBeacon(url); return; } catch (e) { }
        }
        // fallback: synchronous XHR (only as last resort)
        try {
          const xhr = new XMLHttpRequest();
          xhr.open('POST', url, false);
          xhr.send(null);
        } catch (e) { }
      } catch (e) { }
    }

    // on page unload/close, end the active session only if it was finalized.
    // This avoids ending an in-progress session when the user reloads.
    function handleBeforeUnload() {
      try {
        const sid = localStorage.getItem('depresso_session_id');
        if (!sid) return;
        const finalized = localStorage.getItem(`depresso_finalized_${sid}`);
        if (finalized) endSessionBeacon(sid);
      } catch (e) { }
    }

    // on pagehide (mobile/visibility) also try to end session if finalized
    function handlePageHide(e) {
      try {
        const sid = localStorage.getItem('depresso_session_id');
        if (!sid) return;
        const finalized = localStorage.getItem(`depresso_finalized_${sid}`);
        if (finalized) endSessionBeacon(sid);
      } catch (e) { }
    }

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handlePageHide);

    // On initial mount, if this navigation is a reload, end any previous session
    try {
      let isReload = false;
      try {
        const navEntries = (performance.getEntriesByType && performance.getEntriesByType('navigation')) || [];
        const navType = navEntries[0] && navEntries[0].type;
        isReload = navType === 'reload' || (performance && performance.navigation && performance.navigation.type === 1);
      } catch (e) { isReload = false; }

      if (isReload) {
        const sid = localStorage.getItem('depresso_session_id');
        if (sid) {
          // Only end/clear the session on reload if it was finalized. If the
          // session is still in-progress, keep it so the user can continue where
          // they left off after a refresh. The explicit "End Session" button
          // is the correct way to terminate a session.
          const finalized = localStorage.getItem(`depresso_finalized_${sid}`);
          if (finalized) {
            endSessionBeacon(sid);
            try {
              localStorage.removeItem(`depresso_inference_${sid}`);
              localStorage.removeItem(`depresso_finalized_${sid}`);
            } catch (e) { }
            try { localStorage.removeItem('depresso_session_id'); } catch (e) { }
            // navigate to dashboard/start so user begins a new session
            try { setRoute('dashboard'); } catch (e) { localStorage.setItem('depresso_route', 'dashboard'); }
          } else {
            // session not finalized — preserve session and remain on the same route
          }
        }
      }
    } catch (e) { }

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('depresso_dark', JSON.stringify(darkMode));
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('depresso_route', route);
  }, [route]);

  useEffect(() => {
    localStorage.setItem('depresso_bg_variant', bgVariant);
  }, [bgVariant]);

  return (
    <>
      {route === "landing" && (
        <LandingPage onNavigate={setRoute} darkMode={darkMode} setDarkMode={setDarkMode} bgVariant={bgVariant} setBgVariant={setBgVariant} />
      )}
      {route === "signin" && (
        <SignIn onSuccess={(user) => { setRoute('dashboard'); localStorage.setItem('depresso_user', JSON.stringify(user)); }} onNavigate={setRoute} darkMode={darkMode} setDarkMode={setDarkMode} bgVariant={bgVariant} setBgVariant={setBgVariant} />
      )}
      {route === "signup" && (
        <SignUp onSuccess={(user) => { setRoute('dashboard'); localStorage.setItem('depresso_user', JSON.stringify(user)); }} onNavigate={setRoute} darkMode={darkMode} setDarkMode={setDarkMode} bgVariant={bgVariant} setBgVariant={setBgVariant} />
      )}
      {route === "dashboard" && <Dashboard darkMode={darkMode} setDarkMode={setDarkMode} onSignOut={() => {
        try {
          // Clear user and session-related state on sign out so landing page
          // does not show a stale session id or cached inference.
          const sid = localStorage.getItem('depresso_session_id');
          try { localStorage.removeItem('depresso_user'); } catch (e) { }
          try { localStorage.removeItem('depresso_speech'); } catch (e) { }
          try { localStorage.removeItem('depresso_speech_audioFlags'); } catch (e) { }
          try { localStorage.removeItem('depresso_mcq'); } catch (e) { }
          try { localStorage.removeItem('depresso_route'); } catch (e) { }
          if (sid) {
            try { localStorage.removeItem(`depresso_inference_${sid}`); } catch (e) { }
            try { localStorage.removeItem(`depresso_finalized_${sid}`); } catch (e) { }
            try { localStorage.removeItem(`depresso_session_id`); } catch (e) { }
          } else {
            try { localStorage.removeItem('depresso_session_id'); } catch (e) { }
          }
          try { sessionStorage.removeItem('depresso_auto_resume'); } catch (e) { }
        } catch (e) { }
        try { setRoute('landing'); } catch (e) { localStorage.setItem('depresso_route', 'landing'); }
      }} bgVariant={bgVariant} setBgVariant={setBgVariant} />}
    </>
  );
}
