// src/pages/FeedbackManager.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import ConfirmModal from '../components/ConfirmModal';
import { 
  getAllEvents, 
  getFeedbackConfig, 
  saveFeedbackConfig, 
  toggleFeedbackStatus 
} from '../firebase/realtime.service';
import { clearFeedbackCache } from '../utils/feedbackCache';
import toast from 'react-hot-toast';
import { 
  MessageSquare, 
  Star, 
  AlignLeft, 
  Plus, 
  Trash2, 
  Save, 
  CheckCircle2, 
  XCircle, 
  BarChart3, 
  Copy, 
  Sparkles,
  ArrowUp,
  ArrowDown,
  Building2,
  GraduationCap,
  Users,
  Calendar,
  AlertCircle,
  ExternalLink,
  Clock,
  RotateCw
} from 'lucide-react';

const DEFAULT_DEPARTMENTS = ['CSE', 'ISE', 'AIML', 'ECE', 'MECH', 'CIVIL', 'MBA', 'MCA'];
const DEFAULT_SEMESTERS = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6', 'Sem 7', 'Sem 8'];
const DEFAULT_SECTIONS = ['A', 'B', 'C', 'D', 'E'];

const RECOMMENDED_QUESTIONS = [
  { id: 'q_1', title: 'How would you rate the overall event organization and coordination?', type: 'rating', required: true },
  { id: 'q_2', title: 'How satisfied were you with the venue, audio/visual, and technical arrangements?', type: 'rating', required: true },
  { id: 'q_3', title: 'How fair, transparent, and prompt was the judging / evaluation process?', type: 'rating', required: true },
  { id: 'q_4', title: 'How engaging and challenging were the event rounds and activities?', type: 'rating', required: true },
  { id: 'q_5', title: 'What did you like the most about this event?', type: 'text', required: false },
  { id: 'q_6', title: 'Any specific suggestions or areas of improvement for upcoming fests?', type: 'text', required: false },
];

const FeedbackManager = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Configuration state
  const [isOpen, setIsOpen] = useState(true);
  const [departments, setDepartments] = useState(DEFAULT_DEPARTMENTS);
  const [newDeptInput, setNewDeptInput] = useState('');
  const [semesters, setSemesters] = useState(DEFAULT_SEMESTERS);
  const [newSemInput, setNewSemInput] = useState('');
  const [sections, setSections] = useState(DEFAULT_SECTIONS);
  const [newSectionInput, setNewSectionInput] = useState('');
  const [questions, setQuestions] = useState(RECOMMENDED_QUESTIONS);

  // New question form state
  const [newQuestionTitle, setNewQuestionTitle] = useState('');
  const [newQuestionType, setNewQuestionType] = useState('rating'); // 'rating' | 'text'
  const [newQuestionRequired, setNewQuestionRequired] = useState(true);

  // Delete question confirmation modal
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    questionIndex: null
  });

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      loadEventConfig(selectedEventId);
    }
  }, [selectedEventId]);

  const fetchEvents = async () => {
    setLoading(true);
    const result = await getAllEvents();
    if (result.success && result.events.length > 0) {
      setEvents(result.events);
      setSelectedEventId(result.events[0].id);
    } else {
      setEvents([]);
      setLoading(false);
    }
  };

  const loadEventConfig = async (eventId) => {
    setLoading(true);
    const result = await getFeedbackConfig(eventId);
    if (result.success && result.config) {
      const cfg = result.config;
      setIsOpen(cfg.isOpen ?? true);
      setDepartments(cfg.departments?.length ? cfg.departments : DEFAULT_DEPARTMENTS);
      setSemesters(cfg.semesters?.length ? cfg.semesters : DEFAULT_SEMESTERS);
      setSections(cfg.sections?.length ? cfg.sections : DEFAULT_SECTIONS);
      setQuestions(cfg.questions?.length ? cfg.questions : RECOMMENDED_QUESTIONS);
    } else {
      setIsOpen(true);
      setDepartments(DEFAULT_DEPARTMENTS);
      setSemesters(DEFAULT_SEMESTERS);
      setSections(DEFAULT_SECTIONS);
      setQuestions(RECOMMENDED_QUESTIONS);
    }
    setLoading(false);
  };

  // Toggle open/closed
  const handleToggleStatus = async () => {
    const nextState = !isOpen;
    setIsOpen(nextState);
    if (selectedEventId) {
      await toggleFeedbackStatus(selectedEventId, nextState);
      clearFeedbackCache(selectedEventId);
      toast.success(nextState ? 'Feedback collection is now OPEN' : 'Feedback collection is now CLOSED');
    }
  };

  // Department handling
  const handleAddDepartment = (e) => {
    e.preventDefault();
    const trimmed = newDeptInput.trim().toUpperCase();
    if (!trimmed) return;
    if (departments.includes(trimmed)) {
      toast.error('Department already added');
      return;
    }
    setDepartments([...departments, trimmed]);
    setNewDeptInput('');
  };

  const handleRemoveDepartment = (deptToRemove) => {
    if (departments.length <= 1) {
      toast.error('At least one department must be configured');
      return;
    }
    setDepartments(departments.filter(d => d !== deptToRemove));
  };

  // Semester handling
  const handleAddSemester = (e) => {
    e.preventDefault();
    const trimmed = newSemInput.trim();
    if (!trimmed) return;
    if (semesters.includes(trimmed)) {
      toast.error('Semester already added');
      return;
    }
    setSemesters([...semesters, trimmed]);
    setNewSemInput('');
  };

  const handleRemoveSemester = (semToRemove) => {
    if (semesters.length <= 1) {
      toast.error('At least one semester must be configured');
      return;
    }
    setSemesters(semesters.filter(s => s !== semToRemove));
  };

  // Section handling
  const handleAddSection = (e) => {
    e.preventDefault();
    const trimmed = newSectionInput.trim().toUpperCase();
    if (!trimmed) return;
    if (sections.includes(trimmed)) {
      toast.error('Section already added');
      return;
    }
    setSections([...sections, trimmed]);
    setNewSectionInput('');
  };

  const handleRemoveSection = (sectionToRemove) => {
    if (sections.length <= 1) {
      toast.error('At least one section must be configured');
      return;
    }
    setSections(sections.filter(s => s !== sectionToRemove));
  };

  // Questions handling
  const handleAddQuestion = (e) => {
    e.preventDefault();
    const title = newQuestionTitle.trim();
    if (!title) {
      toast.error('Please enter a question title');
      return;
    }

    const newQuestion = {
      id: `q_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      title,
      type: newQuestionType,
      required: newQuestionRequired
    };

    setQuestions([...questions, newQuestion]);
    setNewQuestionTitle('');
    setNewQuestionType('rating');
    setNewQuestionRequired(true);
    toast.success('Question added');
  };

  const handleMoveQuestion = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= questions.length) return;
    const updated = [...questions];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);
    setQuestions(updated);
  };

  const confirmDeleteQuestion = (index) => {
    setDeleteModal({
      isOpen: true,
      questionIndex: index
    });
  };

  const handleDeleteQuestion = () => {
    if (deleteModal.questionIndex === null) return;
    setQuestions(questions.filter((_, idx) => idx !== deleteModal.questionIndex));
    setDeleteModal({ isOpen: false, questionIndex: null });
    toast.success('Question removed');
  };

  const handleLoadPresets = () => {
    setQuestions(RECOMMENDED_QUESTIONS);
    toast.success('Loaded recommended fest question templates');
  };

  // Save full configuration
  const handleSaveConfig = async () => {
    if (!selectedEventId) {
      toast.error('Please select an event first');
      return;
    }

    if (questions.length === 0) {
      toast.error('Please add at least one question');
      return;
    }

    setSaving(true);
    const configData = {
      isOpen,
      departments,
      semesters,
      sections,
      questions
    };

    const res = await saveFeedbackConfig(selectedEventId, configData);
    setSaving(false);

    if (res.success) {
      clearFeedbackCache(selectedEventId);
      toast.success('Matrix questions saved & 24h cache invalidated!');
    } else {
      toast.error(res.error || 'Failed to save settings');
    }
  };

  // Copy student feedback link
  const handleCopyLink = () => {
    if (!selectedEventId) return;
    const url = `${window.location.origin}/feedback?event=${selectedEventId}`;
    navigator.clipboard.writeText(url);
    toast.success('Student feedback link copied to clipboard!');
  };

  const currentEvent = events.find(e => e.id === selectedEventId);

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        {/* Page Header (Matching Events.jsx / Dashboard.jsx style) */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-800 mb-2">Feedback Setup</h1>
            <p className="text-gray-600">Configure questions, eligible departments, semesters, sections and toggle live feedback collection</p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="hidden sm:flex items-center gap-1.5 px-3.5 py-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200/80 shadow-2xs" title="Questions are cached on student browsers for 24 hours. When you save changes, the cache is automatically invalidated and public users receive the latest questions.">
              <Clock size={14} className="text-emerald-600" />
              <span>24h Public Cache Active</span>
            </div>
            <button
              onClick={() => navigate(`/admin/feedback-analytics?event=${selectedEventId}`)}
              className="bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 px-5 py-3 rounded-xl transition shadow-sm font-medium flex items-center gap-2"
            >
              <BarChart3 size={18} className="text-blue-600" />
              <span>View Analytics</span>
            </button>
            <button
              onClick={handleSaveConfig}
              disabled={saving}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl hover:shadow-lg transition flex items-center gap-2 font-medium shadow-md disabled:opacity-50"
            >
              <Save size={18} />
              <span>{saving ? 'Saving...' : 'Save Feedback Form'}</span>
            </button>
          </div>
        </div>

        {/* Top 3 Control Cards (Light Theme) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Active Event Card */}
          <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 flex flex-col justify-between">
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-2">
                Active Event
              </label>
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full bg-gray-50 border border-gray-300 text-gray-800 rounded-xl px-4 py-2.5 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {events.map((evt) => (
                  <option key={evt.id} value={evt.id}>
                    {evt.title} ({evt.date || 'Active'})
                  </option>
                ))}
              </select>
            </div>

            {currentEvent && (
              <div className="mt-4 pt-4 border-t border-gray-100 text-xs text-gray-500 flex items-center justify-between">
                <span>Venue: {currentEvent.venue || 'N/A'}</span>
                <span>Date: {currentEvent.date || 'N/A'}</span>
              </div>
            )}
          </div>

          {/* Response Acceptance Toggle Card */}
          <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-2">
                Response Status
              </span>
              <div className="flex items-center justify-between mt-1">
                <div>
                  <h3 className="font-bold text-lg text-gray-800">
                    {isOpen ? 'Accepting Feedback' : 'Feedback Closed'}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {isOpen ? 'Form is open for public student submissions' : 'Form shows closed banner to students'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleStatus}
                  className={`w-14 h-8 flex items-center rounded-full p-1 transition-colors duration-300 ${
                    isOpen ? 'bg-emerald-500 justify-end' : 'bg-gray-300 justify-start'
                  }`}
                >
                  <span className="w-6 h-6 rounded-full bg-white shadow-md transform transition-transform" />
                </button>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-2">
              {isOpen ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 size={13} /> Active & Accepting
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                  <XCircle size={13} /> Submissions Paused
                </span>
              )}
            </div>
          </div>

          {/* Student Link Share Card */}
          <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-2">
                Public Student Portal
              </span>
              <p className="text-xs text-gray-500 mb-2">
                Share this direct URL with students to collect responses:
              </p>
              <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-200 font-mono text-xs text-blue-700 truncate">
                {window.location.origin}/feedback?event={selectedEventId}
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-2">
              <button
                onClick={handleCopyLink}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition"
              >
                <Copy size={14} /> Copy Public Link
              </button>
              <button
                onClick={() => window.open(`/feedback?event=${selectedEventId}`, '_blank')}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold transition"
              >
                <ExternalLink size={14} /> Open
              </button>
            </div>
          </div>
        </div>

        {/* Department, Semester & Section Settings (Light Theme) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Eligible Departments */}
          <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                <Building2 size={20} />
              </div>
              <h3 className="font-bold text-gray-800 text-base">Eligible Departments</h3>
            </div>
            <p className="text-xs text-gray-500 mb-4">
              Students will choose one department from these options during submission.
            </p>

            <div className="flex flex-wrap gap-2 mb-4 max-h-36 overflow-y-auto pr-1">
              {departments.map((dept) => (
                <span
                  key={dept}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold shadow-xs"
                >
                  {dept}
                  <button
                    type="button"
                    onClick={() => handleRemoveDepartment(dept)}
                    className="text-blue-500 hover:text-rose-600 transition-colors ml-1 font-extrabold text-sm"
                    title="Remove"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <form onSubmit={handleAddDepartment} className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. CYBER_SEC, ROBOTICS"
                value={newDeptInput}
                onChange={(e) => setNewDeptInput(e.target.value)}
                className="flex-1 min-w-0 bg-white border border-gray-300 rounded-xl px-3.5 py-2 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-xs"
              >
                + Add Dept
              </button>
            </form>
          </div>

          {/* Eligible Semesters */}
          <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
                <GraduationCap size={20} />
              </div>
              <h3 className="font-bold text-gray-800 text-base">Eligible Semesters</h3>
            </div>
            <p className="text-xs text-gray-500 mb-4">
              Students will choose their current semester from this configured list.
            </p>

            <div className="flex flex-wrap gap-2 mb-4 max-h-36 overflow-y-auto pr-1">
              {semesters.map((sem) => (
                <span
                  key={sem}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-800 text-xs font-bold shadow-xs"
                >
                  {sem}
                  <button
                    type="button"
                    onClick={() => handleRemoveSemester(sem)}
                    className="text-purple-500 hover:text-rose-600 transition-colors ml-1 font-extrabold text-sm"
                    title="Remove"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <form onSubmit={handleAddSemester} className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. Sem 9, Research"
                value={newSemInput}
                onChange={(e) => setNewSemInput(e.target.value)}
                className="flex-1 min-w-0 bg-white border border-gray-300 rounded-xl px-3.5 py-2 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition shadow-xs"
              >
                + Add Sem
              </button>
            </form>
          </div>

          {/* Eligible Sections */}
          <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <Users size={20} />
              </div>
              <h3 className="font-bold text-gray-800 text-base">Eligible Sections</h3>
            </div>
            <p className="text-xs text-gray-500 mb-4">
              Students will choose their section from this configured list.
            </p>

            <div className="flex flex-wrap gap-2 mb-4 max-h-36 overflow-y-auto pr-1">
              {sections.map((section) => (
                <span
                  key={section}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shadow-xs"
                >
                  {section}
                  <button
                    type="button"
                    onClick={() => handleRemoveSection(section)}
                    className="text-emerald-500 hover:text-rose-600 transition-colors ml-1 font-extrabold text-sm"
                    title="Remove"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <form onSubmit={handleAddSection} className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. F, G"
                value={newSectionInput}
                onChange={(e) => setNewSectionInput(e.target.value)}
                className="flex-1 min-w-0 bg-white border border-gray-300 rounded-xl px-3.5 py-2 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs"
              >
                + Add Section
              </button>
            </form>
          </div>
        </div>

        {/* Questions Section (Light Theme) */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 md:p-8 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-gray-800 text-xl">Feedback Questions ({questions.length})</h3>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
                  Active Form
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Configure 5-star rating metrics and descriptive qualitative text questions.
              </p>
            </div>

            <button
              type="button"
              onClick={handleLoadPresets}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition self-start sm:self-auto"
            >
              <Sparkles size={14} className="text-amber-600" />
              Reset with Recommended Templates
            </button>
          </div>

          {/* Current Question List */}
          <div className="space-y-3 mb-8">
            {questions.map((q, idx) => (
              <div
                key={q.id || idx}
                className="flex items-center justify-between gap-4 p-4 rounded-xl bg-gray-50 border border-gray-200 hover:border-blue-400 transition group"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                    Q{idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-gray-800 truncate">
                      {q.title}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      {q.type === 'rating' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                          <Star size={11} className="fill-amber-500 text-amber-500" /> 5-Star Rating (1 - 5)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                          <AlignLeft size={11} /> Text Feedback
                        </span>
                      )}
                      {q.required && (
                        <span className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">
                          Required
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Question Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleMoveQuestion(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-200 disabled:opacity-20 transition"
                    title="Move up"
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveQuestion(idx, 1)}
                    disabled={idx === questions.length - 1}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-200 disabled:opacity-20 transition"
                    title="Move down"
                  >
                    <ArrowDown size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => confirmDeleteQuestion(idx)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition ml-1"
                    title="Delete question"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add Question Card */}
          <div className="p-6 rounded-2xl bg-gray-50 border border-gray-200">
            <h4 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
              <Plus size={16} className="text-blue-600" /> Add Custom Question
            </h4>

            <form onSubmit={handleAddQuestion} className="space-y-4">
              <div>
                <label className="text-xs text-gray-600 font-semibold block mb-1.5">
                  Question Text
                </label>
                <input
                  type="text"
                  placeholder="e.g. How would you rate the mentorship and round challenges?"
                  value={newQuestionTitle}
                  onChange={(e) => setNewQuestionTitle(e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-600 font-semibold">Response Type:</span>
                  <div className="flex rounded-xl bg-white p-1 border border-gray-300">
                    <button
                      type="button"
                      onClick={() => setNewQuestionType('rating')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        newQuestionType === 'rating'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <Star size={13} className={newQuestionType === 'rating' ? 'fill-white' : ''} />
                      5-Star Rating
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewQuestionType('text')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        newQuestionType === 'text'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <AlignLeft size={13} />
                      Text Feedback
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newQuestionRequired}
                      onChange={(e) => setNewQuestionRequired(e.target.checked)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    Required field
                  </label>

                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition shadow-sm"
                  >
                    + Add to Form
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* Bottom Save Bar (Matching Events.jsx light theme) */}
        <div className="flex items-center justify-between p-5 rounded-2xl bg-white border border-gray-200 shadow-md">
          <div className="flex items-center gap-3">
            <AlertCircle size={20} className="text-blue-600 shrink-0" />
            <span className="text-xs text-gray-600">
              Save your changes to publish the latest question set and eligible departments live.
            </span>
          </div>

          <button
            onClick={handleSaveConfig}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm shadow-md transition disabled:opacity-50"
          >
            <Save size={16} />
            {saving ? 'Saving...' : 'Save Feedback Form'}
          </button>
        </div>
      </div>

      {/* Delete Question Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete Question"
        message="Are you sure you want to remove this question from the feedback form?"
        confirmText="Remove Question"
        cancelText="Cancel"
        type="danger"
        onConfirm={handleDeleteQuestion}
        onCancel={() => setDeleteModal({ isOpen: false, questionIndex: null })}
      />
    </AdminLayout>
  );
};

export default FeedbackManager;
