// src/pages/StudentFeedback.jsx
import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import PublicNavigation from '../components/PublicNavigation';
import { 
  getAllEvents, 
  submitFeedbackResponse, 
  checkUSNSubmission,
  subscribeToFeedbackConfigMeta
} from '../firebase/realtime.service';
import { 
  fetchFeedbackConfigWithCache, 
  getFeedbackCache 
} from '../utils/feedbackCache';
import StarRating from '../components/StarRating';
import toast from 'react-hot-toast';
import { 
  MessageSquare, 
  Sparkles, 
  CheckCircle2, 
  User, 
  Users, 
  Mail, 
  GraduationCap, 
  Building2, 
  Send, 
  Calendar, 
  MapPin, 
  Trophy, 
  ArrowLeft,
  Lock,
  ThumbsUp,
  HeartHandshake,
  Zap,
  Clock
} from 'lucide-react';

const DEFAULT_DEPARTMENTS = ['CSE', 'ISE', 'AIML', 'ECE', 'MECH', 'CIVIL', 'MBA', 'MCA'];
const DEFAULT_SEMESTERS = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6', 'Sem 7', 'Sem 8'];
const DEFAULT_SECTIONS = ['A', 'B', 'C', 'D', 'E'];

const DEFAULT_QUESTIONS = [
  { id: 'q_1', title: 'How would you rate the overall event organization and coordination?', type: 'rating', required: true },
  { id: 'q_2', title: 'How satisfied were you with the venue, audio/visual, and technical arrangements?', type: 'rating', required: true },
  { id: 'q_3', title: 'How fair, transparent, and prompt was the judging / evaluation process?', type: 'rating', required: true },
  { id: 'q_4', title: 'How engaging and challenging were the event rounds and activities?', type: 'rating', required: true },
  { id: 'q_5', title: 'What did you like the most about this event?', type: 'text', required: false },
  { id: 'q_6', title: 'Any specific suggestions or areas of improvement for upcoming fests?', type: 'text', required: false },
];

const StudentFeedback = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const eventParam = searchParams.get('event');

  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isCached, setIsCached] = useState(false);

  // Form config
  const [isOpen, setIsOpen] = useState(true);
  const [departments, setDepartments] = useState(DEFAULT_DEPARTMENTS);
  const [semesters, setSemesters] = useState(DEFAULT_SEMESTERS);
  const [sections, setSections] = useState(DEFAULT_SECTIONS);
  const [questions, setQuestions] = useState(DEFAULT_QUESTIONS);

  // Student inputs
  const [studentName, setStudentName] = useState('');
  const [usn, setUsn] = useState('');
  const [email, setEmail] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [answers, setAnswers] = useState({});

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      loadEventConfig(selectedEventId);
    }
  }, [selectedEventId]);

  // Real-time listener: When admin makes changes in matrix questions, fetch latest data immediately
  useEffect(() => {
    if (!selectedEventId) return;

    const unsubscribe = subscribeToFeedbackConfigMeta(selectedEventId, (remoteUpdatedAt) => {
      if (!remoteUpdatedAt) return;
      const cached = getFeedbackCache(selectedEventId);

      // If remote timestamp differs from what's currently in local cache, admin changed questions!
      if (cached && cached.updatedAt && cached.updatedAt !== remoteUpdatedAt) {
        fetchFeedbackConfigWithCache(selectedEventId, { forceRefresh: true }).then((res) => {
          if (res.success && res.config) {
            applyConfig(res.config);
            setIsCached(true);
            toast.success('Matrix questions refreshed with latest updates', { id: 'fb-remote-sync' });
          }
        });
      }
    });

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [selectedEventId]);

  const fetchEvents = async () => {
    setLoading(true);
    const result = await getAllEvents();
    if (result.success && result.events.length > 0) {
      setEvents(result.events);
      const targetId = eventParam && result.events.some(e => e.id === eventParam) 
        ? eventParam 
        : result.events[0].id;
      setSelectedEventId(targetId);
    } else {
      setEvents([]);
      setLoading(false);
    }
  };

  const applyConfig = (cfg) => {
    if (!cfg) {
      setIsOpen(true);
      setDepartments(DEFAULT_DEPARTMENTS);
      setSemesters(DEFAULT_SEMESTERS);
      setSections(DEFAULT_SECTIONS);
      setQuestions(DEFAULT_QUESTIONS);
      setSelectedDepartment(prev => prev || DEFAULT_DEPARTMENTS[0]);
      setSelectedSemester(prev => prev || DEFAULT_SEMESTERS[0]);
      setSelectedSection(prev => prev || DEFAULT_SECTIONS[0]);
      return;
    }

    setIsOpen(cfg.isOpen ?? true);
    const depts = cfg.departments?.length ? cfg.departments : DEFAULT_DEPARTMENTS;
    const sems = cfg.semesters?.length ? cfg.semesters : DEFAULT_SEMESTERS;
    const secs = cfg.sections?.length ? cfg.sections : DEFAULT_SECTIONS;
    const qList = cfg.questions?.length ? cfg.questions : DEFAULT_QUESTIONS;
    setDepartments(depts);
    setSemesters(sems);
    setSections(secs);
    setQuestions(qList);
    setSelectedDepartment(prev => depts.includes(prev) ? prev : (depts[0] || ''));
    setSelectedSemester(prev => sems.includes(prev) ? prev : (sems[0] || ''));
    setSelectedSection(prev => secs.includes(prev) ? prev : (secs[0] || ''));
  };

  const loadEventConfig = async (eventId, force = false) => {
    // 1. Instant 24h Cache Hydration: If valid cache exists, load immediately without waiting
    if (!force) {
      const cached = getFeedbackCache(eventId);
      if (cached && !cached.isExpired && cached.data) {
        applyConfig(cached.data);
        setIsCached(true);
        setLoading(false);

        // Check in background if admin made changes
        fetchFeedbackConfigWithCache(eventId, {
          onBackgroundUpdate: (freshConfig) => {
            applyConfig(freshConfig);
            setIsCached(true);
          }
        });
        return;
      }
    }

    // 2. Cache expired (> 24 hours) or missing: Fetch from network
    setLoading(true);
    const result = await fetchFeedbackConfigWithCache(eventId, {
      forceRefresh: force,
      onBackgroundUpdate: (freshConfig) => {
        applyConfig(freshConfig);
        setIsCached(true);
      }
    });

    if (result.success && result.config) {
      applyConfig(result.config);
      setIsCached(true);
    } else {
      applyConfig(null);
      setIsCached(false);
    }

    setAnswers({});
    setSubmitted(false);
    setLoading(false);
  };

  const handleEventChange = (newId) => {
    setSelectedEventId(newId);
    setSearchParams({ event: newId });
  };

  const handleAnswerChange = (questionId, value) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedEventId) {
      toast.error('Please select an event');
      return;
    }

    if (!studentName.trim()) {
      toast.error('Please enter your full name');
      return;
    }

    if (!usn.trim()) {
      toast.error('Please enter your USN / College Roll Number');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error('Please enter a valid email address');
      return;
    }

    if (!selectedDepartment) {
      toast.error('Please select your department');
      return;
    }

    if (!selectedSemester) {
      toast.error('Please select your semester');
      return;
    }

    if (!selectedSection) {
      toast.error('Please select your section');
      return;
    }

    // Validate required questions
    for (const q of questions) {
      if (q.required) {
        const ans = answers[q.id];
        if (ans === undefined || ans === '' || (q.type === 'rating' && ans === 0)) {
          toast.error(`Please answer: "${q.title}"`);
          return;
        }
      }
    }

    // Check duplicate USN
    setSubmitting(true);
    const duplicateCheck = await checkUSNSubmission(selectedEventId, usn);
    if (duplicateCheck.submitted) {
      setSubmitting(false);
      toast.error(`A feedback response from USN "${usn.toUpperCase()}" has already been submitted for this event.`);
      return;
    }

    const responsePayload = {
      studentName: studentName.trim(),
      usn: usn.trim().toUpperCase(),
      email: email.trim().toLowerCase(),
      department: selectedDepartment,
      semester: selectedSemester,
      section: selectedSection,
      answers,
      submittedAt: new Date().toISOString()
    };

    const result = await submitFeedbackResponse(selectedEventId, responsePayload);
    setSubmitting(false);

    if (result.success) {
      localStorage.setItem(`feedback_submitted_${selectedEventId}`, 'true');
      setSubmitted(true);
      toast.success('Your feedback was successfully submitted! Thank you!');
    } else {
      toast.error(result.error || 'Failed to submit feedback. Please try again.');
    }
  };

  const currentEvent = events.find(e => e.id === selectedEventId);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ebf3fe] via-[#f7faff] to-[#dce9fd] text-slate-800 relative overflow-hidden font-sans pb-28 lg:pb-16">
      {/* Public Navigation: Bottom Bar on Mobile & Slider Sidebar on Laptops */}
      <PublicNavigation />

      {/* Floating luminous blurred orbs matching Leaderboard.jsx */}
      <div className="absolute -top-20 -left-20 w-[550px] h-[550px] bg-blue-300/30 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute top-1/3 -right-20 w-[600px] h-[600px] bg-indigo-300/25 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-20 left-1/3 w-[550px] h-[550px] bg-sky-300/35 rounded-full blur-[130px] pointer-events-none" />

      {/* Main Container */}
      <div className="relative lg:ml-64 transition-all duration-300 container mx-auto px-4 md:px-6 pt-6 max-w-4xl">
        {/* Top Back Link */}
        <div className="flex items-center justify-between mb-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/80 hover:bg-white text-blue-700 font-bold text-xs shadow-md shadow-blue-500/10 border border-white hover:scale-105 transition-all backdrop-blur-md"
          >
            <ArrowLeft size={14} className="text-blue-600" />
            <span>Back to Live Leaderboard</span>
          </Link>

          <div className="flex items-center gap-2">
            <img
              src="/MyEventsLogo.png"
              alt="MyEvents"
              className="w-7 h-7 object-contain rounded-lg drop-shadow-xs"
            />
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-100/70 border border-blue-200/80 text-blue-800 text-xs font-bold shadow-2xs">
              <Sparkles size={13} className="text-blue-600" />
              Student Voice Portal
            </span>
            {isCached && (
              <span 
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold shadow-2xs" 
                title="Questions loaded from 24-hour fast cache. Auto-syncs whenever organizer modifies matrix questions."
              >
                <Zap size={11} className="fill-emerald-600 text-emerald-600" />
                24h Cached
              </span>
            )}
          </div>
        </div>

        {/* Hero Card in Leaderboard White & Blue Glassmorphism Style */}
        <div className="bg-white/70 backdrop-blur-xl border border-white/90 rounded-3xl p-6 sm:p-8 shadow-[0_12px_36px_rgba(37,99,235,0.08)] mb-8 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-600/10 text-blue-700 border border-blue-600/20 text-xs font-extrabold uppercase tracking-wider mb-2">
                <MessageSquare size={13} />
                Verified Student Feedback
              </div>
              <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-tight bg-gradient-to-r from-blue-950 via-blue-800 to-indigo-900 bg-clip-text text-transparent">
                Event Experience Feedback
              </h1>
              <p className="text-blue-900/70 text-xs sm:text-sm font-semibold mt-1 max-w-xl">
                Your genuine ratings and suggestions help organizers continuously enhance rounds, logistics, and future fest editions.
              </p>
            </div>

            {/* Event Dropdown Picker */}
            <div className="w-full sm:w-72 shrink-0">
              <label className="text-xs font-bold text-blue-950 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
                <Calendar size={13} className="text-blue-600" /> Choose Fest Event
              </label>
              <select
                value={selectedEventId}
                onChange={(e) => handleEventChange(e.target.value)}
                className="w-full bg-white/90 backdrop-blur-md border border-blue-200/80 text-slate-800 font-semibold rounded-2xl px-4 py-2.5 text-sm shadow-inner focus:outline-none focus:border-blue-500 focus:bg-white transition"
              >
                {events.map((evt) => (
                  <option key={evt.id} value={evt.id}>
                    {evt.title} ({evt.date || 'Active'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {currentEvent && (
            <div className="mt-5 pt-4 border-t border-blue-100 flex flex-wrap items-center gap-4 sm:gap-8 text-xs font-bold text-blue-900/70">
              <div className="flex items-center gap-2">
                <Calendar size={14} className="text-blue-600" />
                <span>{currentEvent.date || 'Fest Day'}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin size={14} className="text-blue-600" />
                <span>{currentEvent.venue || 'Campus Auditorium'}</span>
              </div>
              {currentEvent.prize && (
                <div className="flex items-center gap-2">
                  <Trophy size={14} className="text-amber-500" />
                  <span>Prize: ₹{currentEvent.prize}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* CLOSED BANNER (White & Blue Glassmorphism with Rose Accent) */}
        {!isOpen && !loading && (
          <div className="bg-white/75 backdrop-blur-xl border border-rose-200 rounded-3xl p-8 sm:p-12 text-center shadow-[0_12px_36px_rgba(244,63,94,0.08)] mb-8">
            <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto mb-4 shadow-sm">
              <Lock size={32} />
            </div>
            <h2 className="text-2xl font-black text-blue-950 mb-2">
              Feedback Submissions Closed
            </h2>
            <p className="text-slate-600 text-sm max-w-md mx-auto mb-6">
              The organizers have concluded or paused feedback collection for{' '}
              <span className="font-bold text-blue-900">{currentEvent?.title}</span>.
              Please check back later or explore the live leaderboard rankings.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold text-sm shadow-xl shadow-blue-500/25 hover:scale-105 transition-all"
            >
              <Trophy size={16} /> View Fest Leaderboard
            </Link>
          </div>
        )}

        {/* SUBMITTED CELEBRATION SCREEN (Leaderboard Glassmorphism Style) */}
        {submitted && (
          <div className="bg-white/80 backdrop-blur-xl border border-white/90 rounded-3xl p-8 sm:p-12 text-center shadow-[0_16px_40px_rgba(16,185,129,0.12)] mb-8 animate-fade-in">
            <div className="w-20 h-20 rounded-3xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto mb-5 shadow-lg shadow-emerald-500/10">
              <CheckCircle2 size={44} />
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-blue-950 mb-2">
              Thank You, {studentName}!
            </h2>
            <p className="text-emerald-700 font-bold text-sm mb-6">
              Your feedback for {currentEvent?.title} has been recorded successfully.
            </p>
            <div className="max-w-md mx-auto p-5 rounded-2xl bg-white border border-blue-100 text-xs text-slate-700 mb-8 space-y-2 text-left shadow-sm">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">USN:</span>
                <span className="font-mono font-bold text-blue-950">{usn.toUpperCase()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Email:</span>
                <span className="font-bold text-blue-950 break-all">{email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Department:</span>
                <span className="font-bold text-blue-950">{selectedDepartment}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Semester:</span>
                <span className="font-bold text-blue-950">{selectedSemester}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Section:</span>
                <span className="font-bold text-blue-950">{selectedSection}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Timestamp:</span>
                <span className="text-blue-950">{new Date().toLocaleTimeString()}</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 flex-wrap">
              <Link
                to="/"
                className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold text-sm shadow-xl shadow-blue-500/25 hover:scale-105 transition-all"
              >
                Go to Leaderboard
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setStudentName('');
                  setUsn('');
                  setEmail('');
                  setAnswers({});
                }}
                className="px-6 py-3.5 rounded-2xl bg-white hover:bg-gray-50 text-slate-700 font-bold text-sm border border-gray-300 transition-all shadow-xs"
              >
                Submit for Another Event
              </button>
            </div>
          </div>
        )}

        {/* ACTIVE FEEDBACK FORM (White & Blue Glassmorphism Theme) */}
        {isOpen && !submitted && !loading && (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Step 1: Student Identification Card */}
            <div className="bg-white/70 backdrop-blur-xl border border-white/90 rounded-3xl p-6 sm:p-8 shadow-[0_12px_36px_rgba(37,99,235,0.08)]">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-blue-100">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-sm shadow-sm">
                  1
                </div>
                <div>
                  <h2 className="font-black text-blue-950 text-lg uppercase tracking-tight">Student Academic Details</h2>
                  <p className="text-xs text-blue-900/60 font-semibold">Enter your credentials to verify your participation</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
                {/* Full Name */}
                <div>
                  <label className="text-xs font-bold text-blue-950 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
                    <User size={13} className="text-blue-600" /> Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className="w-full bg-white/90 backdrop-blur-md border border-blue-200/80 text-slate-800 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-inner focus:outline-none focus:border-blue-500 focus:bg-white transition placeholder-slate-400"
                  />
                </div>

                {/* USN / Roll No */}
                <div>
                  <label className="text-xs font-bold text-blue-950 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
                    <GraduationCap size={13} className="text-indigo-600" /> College USN / Roll No <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 1MS21CS042"
                    value={usn}
                    onChange={(e) => setUsn(e.target.value.toUpperCase())}
                    className="w-full bg-white/90 backdrop-blur-md border border-blue-200/80 text-slate-800 font-mono font-bold rounded-xl px-4 py-2.5 text-sm shadow-inner focus:outline-none focus:border-blue-500 focus:bg-white transition placeholder-slate-400 uppercase"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="mb-5">
                <label className="text-xs font-bold text-blue-950 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
                  <Mail size={13} className="text-blue-600" /> Email <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. rahul.sharma@college.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white/90 backdrop-blur-md border border-blue-200/80 text-slate-800 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-inner focus:outline-none focus:border-blue-500 focus:bg-white transition placeholder-slate-400"
                />
              </div>

              {/* Department Selection (Single Select Chips) */}
              <div className="mb-5">
                <label className="text-xs font-bold text-blue-950 uppercase tracking-wider block mb-2 flex items-center gap-1.5">
                  <Building2 size={13} className="text-blue-600" /> Department (Choose One) <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {departments.map((dept) => {
                    const isSelected = selectedDepartment === dept;
                    return (
                      <button
                        key={dept}
                        type="button"
                        onClick={() => setSelectedDepartment(dept)}
                        className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
                          isSelected
                            ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25 scale-105 border border-blue-400'
                            : 'bg-white/80 text-blue-950 hover:bg-white border border-blue-200/80 shadow-2xs'
                        }`}
                      >
                        {dept}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Semester Selection (Single Select Chips) */}
              <div className="mb-5">
                <label className="text-xs font-bold text-blue-950 uppercase tracking-wider block mb-2 flex items-center gap-1.5">
                  <GraduationCap size={13} className="text-indigo-600" /> Current Semester (Choose One) <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {semesters.map((sem) => {
                    const isSelected = selectedSemester === sem;
                    return (
                      <button
                        key={sem}
                        type="button"
                        onClick={() => setSelectedSemester(sem)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                          isSelected
                            ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-md shadow-indigo-500/25 scale-105 border border-indigo-400'
                            : 'bg-white/80 text-blue-950 hover:bg-white border border-blue-200/80 shadow-2xs'
                        }`}
                      >
                        {sem}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section Selection (Single Select Chips) */}
              <div>
                <label className="text-xs font-bold text-blue-950 uppercase tracking-wider block mb-2 flex items-center gap-1.5">
                  <Users size={13} className="text-emerald-600" /> Section (Choose One) <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {sections.map((section) => {
                    const isSelected = selectedSection === section;
                    return (
                      <button
                        key={section}
                        type="button"
                        onClick={() => setSelectedSection(section)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                          isSelected
                            ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/25 scale-105 border border-emerald-400'
                            : 'bg-white/80 text-blue-950 hover:bg-white border border-blue-200/80 shadow-2xs'
                        }`}
                      >
                        {section}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Step 2: Feedback Questions Card */}
            <div className="bg-white/70 backdrop-blur-xl border border-white/90 rounded-3xl p-6 sm:p-8 shadow-[0_12px_36px_rgba(37,99,235,0.08)]">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-blue-100">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-sm shadow-sm">
                  2
                </div>
                <div>
                  <h2 className="font-black text-blue-950 text-lg uppercase tracking-tight">Event Ratings & Feedback</h2>
                  <p className="text-xs text-blue-900/60 font-semibold">Share your genuine evaluation and suggestions</p>
                </div>
              </div>

              <div className="space-y-6">
                {questions.map((q, idx) => (
                  <div
                    key={q.id || idx}
                    className="p-5 rounded-2xl bg-white/80 border border-blue-100/90 shadow-2xs hover:border-blue-400 transition"
                  >
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <span className="text-sm font-bold text-blue-950 leading-relaxed">
                        <span className="text-blue-600 font-black mr-2">Q{idx + 1}.</span>
                        {q.title}
                        {q.required && <span className="text-rose-500 ml-1 font-bold">*</span>}
                      </span>
                    </div>

                    {q.type === 'rating' ? (
                      <div className="pt-1">
                        <StarRating
                          value={answers[q.id] || 0}
                          onChange={(val) => handleAnswerChange(q.id, val)}
                          size={34}
                        />
                      </div>
                    ) : (
                      <textarea
                        rows={3}
                        placeholder="Write your feedback, highlights, or suggestions here..."
                        value={answers[q.id] || ''}
                        onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                        className="w-full bg-white/90 border border-blue-200/80 rounded-2xl p-3.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition shadow-inner resize-y"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Submit Banner */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-6 rounded-3xl bg-white/80 backdrop-blur-xl border border-white/90 shadow-[0_12px_36px_rgba(37,99,235,0.08)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100 shadow-2xs">
                  <ThumbsUp size={20} />
                </div>
                <div>
                  <h4 className="font-extrabold text-blue-950 text-sm">Ready to Submit?</h4>
                  <p className="text-xs font-semibold text-blue-900/70">
                    Your response is verified, confidential, and helps improve upcoming fest events.
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-sm shadow-xl shadow-blue-500/25 hover:scale-105 transition-all disabled:opacity-50"
              >
                <Send size={16} />
                {submitting ? 'Submitting...' : 'Submit Feedback'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default StudentFeedback;
