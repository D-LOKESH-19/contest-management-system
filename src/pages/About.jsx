// src/pages/About.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import PublicNavigation from '../components/PublicNavigation';
import AdminLayout from '../components/AdminLayout';
import { 
  Trophy, 
  MessageSquarePlus, 
  Zap, 
  ShieldCheck, 
  Sparkles, 
  Users, 
  Target, 
  BarChart3, 
  Layers, 
  Smartphone, 
  HeartHandshake, 
  ArrowRight,
  GraduationCap,
  Building2,
  Calendar,
  CheckCircle2,
  Star
} from 'lucide-react';

const FEATURES = [
  {
    icon: Trophy,
    title: 'Real-Time Multi-Round Leaderboard',
    description: 'Instant score aggregation across customizable rounds (1 to 10 rounds). Watch team ranks and live podiums shift dynamically as judges enter scores.',
    badge: 'Real-time Streaming',
    color: 'from-blue-600 to-indigo-600'
  },
  {
    icon: MessageSquarePlus,
    title: 'Verified Student Feedback Portal',
    description: 'Direct student voice channel with 5-star rating scales and qualitative feedback. Filtered by department and semester with duplicate submission guards.',
    badge: 'Confidential & Direct',
    color: 'from-indigo-600 to-sky-600'
  },
  {
    icon: ShieldCheck,
    title: 'Fair & Transparent Evaluation',
    description: "Every team's points across individual rounds are computed and verified automatically, ensuring complete fairness and zero manual calculation delays.",
    badge: '100% Transparent',
    color: 'from-sky-600 to-blue-600'
  },
  {
    icon: Smartphone,
    title: 'Mobile-First Glassmorphism UX',
    description: 'Ergonomically crafted with a docked bottom navigation bar for mobile smartphones and a collapsible slider sidebar for laptops and large displays.',
    badge: 'Dual Navigation',
    color: 'from-blue-700 to-cyan-600'
  }
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Event & Custom Rounds Creation',
    desc: 'Event heads set up events, define round titles (e.g. MCQ Prelims, Coding Round, Grand Finale), and allocate venues & prize pools.'
  },
  {
    step: '02',
    title: 'Team Registration & Lead Assignment',
    desc: 'Student teams register with team leaders, member rosters, and assigned departments across campus.'
  },
  {
    step: '03',
    title: 'Live Evaluation & Automatic Tally',
    desc: 'Judges enter scores for each configured round; total marks auto-calculate and live rankings reflect immediately without page reloads.'
  },
  {
    step: '04',
    title: 'Student Voice & Experience Feedback',
    desc: 'Students and attendees share ratings and suggestions for each round to help make future campus events even more exciting.'
  }
];

const ROLES = [
  {
    title: 'For Participants & Students',
    desc: 'Track team ranks live on big displays or phones, inspect round-by-round points, and share genuine reviews to make the fest better.',
    icon: Users,
    gradient: 'from-blue-500/15 to-indigo-500/15'
  },
  {
    title: 'For Event Leads & Judges',
    desc: 'Enter scores seamlessly on mobile or laptop. No complicated spreadsheets, zero calculation errors, and instant auto-ranking.',
    icon: Target,
    gradient: 'from-indigo-500/15 to-sky-500/15'
  },
  {
    title: 'For Campus & College Community',
    desc: 'Fosters inter-department collaboration, celebrates top student talent on the podium, and brings the entire campus together.',
    icon: GraduationCap,
    gradient: 'from-sky-500/15 to-blue-500/15'
  }
];

const About = ({ inPortal = false }) => {
  const renderAboutContent = () => (
    <main className={inPortal ? "max-w-6xl mx-auto" : "relative lg:ml-64 transition-all duration-300 px-4 md:px-8 pt-8 max-w-6xl mx-auto"}>
      {/* Top Header Badge */}
      <div className="flex items-center justify-start mb-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 backdrop-blur-md border border-white/90 text-blue-700 text-xs font-bold shadow-sm">
          <Sparkles size={14} className="text-blue-600" />
          <span>{inPortal ? 'Coordinator View • Platform Overview' : 'Campus Fest Management & Experience Platform'}</span>
        </div>
      </div>

      {/* Hero Section Banner */}
      <section className="bg-white/70 backdrop-blur-2xl rounded-3xl p-6 sm:p-10 border border-white/90 shadow-[0_16px_40px_rgba(37,99,235,0.08)] mb-10 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="max-w-2xl">
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-blue-950 uppercase leading-tight mb-4">
            Empowering Next-Gen Campus Fests & Live Battles
          </h1>
          <p className="text-slate-600 text-base sm:text-lg leading-relaxed mb-8">
            <strong className="text-blue-900">MyEvents</strong> is an interactive real-time management system designed for inter-collegiate fests, technical symposia, and cultural competitions. It connects participants, judges, and student audiences with instant live scoring, round tracking, and verified student feedback.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              to={inPortal ? "/coordinator/leaderboard" : "/"}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-sm shadow-xl shadow-blue-500/25 hover:scale-105 transition-all"
            >
              <Trophy size={16} /> View Live Leaderboard
            </Link>
            <Link
              to="/feedback"
              target={inPortal ? "_blank" : undefined}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white/90 hover:bg-white text-blue-700 font-bold text-sm border border-blue-200/80 shadow-md hover:scale-105 transition-all"
            >
              <MessageSquarePlus size={16} /> Submit Event Feedback
            </Link>
          </div>
        </div>

          <div className="shrink-0 p-5 rounded-3xl bg-white/80 backdrop-blur-md border border-white/90 shadow-xl flex items-center justify-center">
            <img
              src="/MyEventsLogo.png"
              alt="MyEvents Brand"
              className="w-28 h-28 sm:w-36 sm:h-36 object-contain rounded-2xl drop-shadow-md"
            />
          </div>
        </section>

        {/* Core Pillars / Features Grid */}
        <section className="mb-12">
          <div className="text-center max-w-xl mx-auto mb-8">
            <h2 className="text-2xl sm:text-3xl font-black text-blue-950 uppercase tracking-wider">
              Core Capabilities
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm mt-1">
              Engineered for seamless campus execution, speed, and complete scoring transparency.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div
                  key={idx}
                  className="bg-white/70 backdrop-blur-xl p-6 rounded-3xl border border-white/90 shadow-[0_10px_30px_rgba(37,99,235,0.06)] hover:shadow-[0_16px_40px_rgba(37,99,235,0.12)] transition-all group"
                >
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${feat.color} text-white flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-110 transition-transform`}>
                      <Icon size={24} />
                    </div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-blue-100/70 text-blue-800 border border-blue-200/60">
                      {feat.badge}
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-blue-950 mb-2">
                    {feat.title}
                  </h3>
                  <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
                    {feat.desc || feat.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How It Works Workflow */}
        <section className="bg-white/60 backdrop-blur-xl rounded-3xl p-6 sm:p-10 border border-white/90 shadow-[0_16px_40px_rgba(37,99,235,0.06)] mb-12">
          <div className="max-w-xl mb-8">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-widest block mb-1">
              End-to-End Journey
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-blue-950 uppercase tracking-wider">
              How MyEvents Operates
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WORKFLOW_STEPS.map((step, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-white/80 border border-blue-100 shadow-sm relative flex flex-col justify-between"
              >
                <div>
                  <span className="text-3xl font-black bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent block mb-2 font-mono">
                    {step.step}
                  </span>
                  <h4 className="font-extrabold text-blue-950 text-sm mb-1.5">
                    {step.title}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Designed For Campus Roles */}
        <section className="mb-12">
          <div className="text-center max-w-xl mx-auto mb-8">
            <h2 className="text-2xl sm:text-3xl font-black text-blue-950 uppercase tracking-wider">
              Designed For Every Role
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm mt-1">
              Built to make life easier for students, event organizers, and faculty coordinators.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ROLES.map((role, idx) => {
              const Icon = role.icon;
              return (
                <div
                  key={idx}
                  className="bg-white/70 backdrop-blur-xl p-6 rounded-3xl border border-white/90 shadow-[0_10px_30px_rgba(37,99,235,0.06)] flex flex-col justify-between"
                >
                  <div>
                    <div className="w-12 h-12 rounded-2xl bg-blue-600/10 text-blue-700 flex items-center justify-center mb-4">
                      <Icon size={24} />
                    </div>
                    <h3 className="font-extrabold text-blue-950 text-base mb-2">
                      {role.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {role.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Technology & Platform Specifications */}
        <section className="bg-gradient-to-r from-blue-900 via-indigo-900 to-blue-950 text-white rounded-3xl p-6 sm:p-10 shadow-2xl mb-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <span className="px-3 py-1 rounded-full bg-white/20 text-blue-200 text-xs font-bold uppercase tracking-wider inline-block mb-3">
                Modern Stack
              </span>
              <h3 className="text-2xl font-black">
                Blazing Fast & Millisecond Synchronization
              </h3>
              <p className="text-blue-200 text-xs sm:text-sm mt-1 max-w-xl">
                Powered by React 19, Tailwind CSS v4, and Firebase Realtime Database. Real-time subscriptions push score revisions and rankings to every audience screen without polling or delay.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0 flex-wrap">
              <Link
                to={inPortal ? "/coordinator/leaderboard" : "/"}
                className="px-6 py-3 rounded-2xl bg-white text-blue-900 font-extrabold text-xs shadow-lg hover:bg-blue-50 transition-all hover:scale-105"
              >
                Go to Leaderboard
              </Link>
              <Link
                to="/feedback"
                target={inPortal ? "_blank" : undefined}
                className="px-6 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-all"
              >
                Share Feedback
              </Link>
            </div>
          </div>
        </section>
      </main>
    );

    if (inPortal) {
      return (
        <AdminLayout>
          {renderAboutContent()}
        </AdminLayout>
      );
    }

    return (
      <div className="min-h-screen bg-gradient-to-br from-[#ebf3fe] via-[#f7faff] to-[#dce9fd] text-slate-800 relative overflow-hidden font-sans pb-28 lg:pb-16">
        {/* Navigation (Sidebar for laptop / Bottom bar for mobile) */}
        <PublicNavigation />

        {/* Floating luminous blurred orbs for White & Blue Glassmorphism */}
        <div className="absolute -top-24 -left-24 w-[550px] h-[550px] bg-blue-300/30 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute top-1/3 -right-24 w-[600px] h-[600px] bg-indigo-300/25 rounded-full blur-[150px] pointer-events-none" />
        <div className="absolute -bottom-24 left-1/3 w-[550px] h-[550px] bg-sky-300/35 rounded-full blur-[140px] pointer-events-none" />

        {renderAboutContent()}
      </div>
    );
};

export default About;
