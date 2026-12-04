// src/pages/FeedbackAnalytics.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import PieChart from '../components/PieChart';
import StarRating from '../components/StarRating';
import { 
  getAllEvents, 
  getFeedbackConfig, 
  getFeedbackResponses, 
  listenFeedbackResponses 
} from '../firebase/realtime.service';
import toast from 'react-hot-toast';
import { 
  BarChart3, 
  PieChart as PieIcon, 
  TrendingUp, 
  Users, 
  Award, 
  Download, 
  Filter, 
  MessageSquare, 
  Calendar, 
  Building2, 
  GraduationCap, 
  Star, 
  ExternalLink, 
  Search,
  Quote,
  Sparkles
} from 'lucide-react';

const STAR_COLORS = {
  5: '#2563eb', // Blue
  4: '#059669', // Emerald
  3: '#d97706', // Amber
  2: '#ea580c', // Orange
  1: '#dc2626'  // Red
};

const FeedbackAnalytics = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const eventParam = searchParams.get('event');
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [config, setConfig] = useState(null);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('ALL');
  const [selectedSemFilter, setSelectedSemFilter] = useState('ALL');
  const [selectedSectionFilter, setSelectedSectionFilter] = useState('ALL');
  const [textSearch, setTextSearch] = useState('');

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      loadEventData(selectedEventId);
      // Realtime listener for live incoming student submissions
      const unsubscribe = listenFeedbackResponses(selectedEventId, (liveResponses) => {
        setResponses(liveResponses);
      });
      return () => {
        if (typeof unsubscribe === 'function') unsubscribe();
      };
    }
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

  const loadEventData = async (eventId) => {
    setLoading(true);
    const [cfgRes, respRes] = await Promise.all([
      getFeedbackConfig(eventId),
      getFeedbackResponses(eventId)
    ]);

    if (cfgRes.success) setConfig(cfgRes.config);
    if (respRes.success) setResponses(respRes.responses || []);
    setLoading(false);
  };

  const handleEventChange = (newId) => {
    setSelectedEventId(newId);
    setSearchParams({ event: newId });
    setSelectedDeptFilter('ALL');
    setSelectedSemFilter('ALL');
    setSelectedSectionFilter('ALL');
  };

  // Filtered responses based on department and semester
  const filteredResponses = useMemo(() => {
    return responses.filter(r => {
      const matchDept = selectedDeptFilter === 'ALL' || r.department === selectedDeptFilter;
      const matchSem = selectedSemFilter === 'ALL' || r.semester === selectedSemFilter;
      const matchSection = selectedSectionFilter === 'ALL' || r.section === selectedSectionFilter;
      return matchDept && matchSem && matchSection;
    });
  }, [responses, selectedDeptFilter, selectedSemFilter, selectedSectionFilter]);

  // Extract questions
  const questions = config?.questions || [];
  const ratingQuestions = questions.filter(q => q.type === 'rating');
  const textQuestions = questions.filter(q => q.type === 'text');

  // Overall Statistics Calculation
  const stats = useMemo(() => {
    const totalResponses = filteredResponses.length;
    if (totalResponses === 0) {
      return {
        totalResponses: 0,
        averageRating: 0,
        qualityIndex: 0,
        totalVotes: 0,
        overallDistribution: [
          { label: '5 Stars', value: 0, color: STAR_COLORS[5] },
          { label: '4 Stars', value: 0, color: STAR_COLORS[4] },
          { label: '3 Stars', value: 0, color: STAR_COLORS[3] },
          { label: '2 Stars', value: 0, color: STAR_COLORS[2] },
          { label: '1 Star', value: 0, color: STAR_COLORS[1] },
        ],
        questionStats: {}
      };
    }

    const starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let totalScoreSum = 0;
    let totalScoreCount = 0;

    const questionStats = {};
    ratingQuestions.forEach(q => {
      questionStats[q.id] = {
        title: q.title,
        stars: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
        sum: 0,
        count: 0
      };
    });

    filteredResponses.forEach(r => {
      const answers = r.answers || {};
      ratingQuestions.forEach(q => {
        const rating = Number(answers[q.id]);
        if (rating >= 1 && rating <= 5) {
          starCounts[rating] = (starCounts[rating] || 0) + 1;
          totalScoreSum += rating;
          totalScoreCount += 1;

          if (questionStats[q.id]) {
            questionStats[q.id].stars[rating] = (questionStats[q.id].stars[rating] || 0) + 1;
            questionStats[q.id].sum += rating;
            questionStats[q.id].count += 1;
          }
        }
      });
    });

    const averageRating = totalScoreCount > 0 ? (totalScoreSum / totalScoreCount) : 0;
    const qualityIndex = totalScoreCount > 0 ? ((averageRating / 5) * 100) : 0;

    const overallDistribution = [
      { label: '5 Stars', value: starCounts[5], color: STAR_COLORS[5] },
      { label: '4 Stars', value: starCounts[4], color: STAR_COLORS[4] },
      { label: '3 Stars', value: starCounts[3], color: STAR_COLORS[3] },
      { label: '2 Stars', value: starCounts[2], color: STAR_COLORS[2] },
      { label: '1 Star', value: starCounts[1], color: STAR_COLORS[1] },
    ];

    return {
      totalResponses,
      averageRating: Number(averageRating.toFixed(2)),
      qualityIndex: Number(qualityIndex.toFixed(1)),
      totalVotes: totalScoreCount,
      overallDistribution,
      questionStats
    };
  }, [filteredResponses, ratingQuestions]);

  // Export responses to CSV
  const handleExportCSV = () => {
    if (responses.length === 0) {
      toast.error('No responses to export');
      return;
    }

    const headers = ['Student Name', 'USN', 'Email', 'Department', 'Semester', 'Section', 'Submitted At'];
    questions.forEach(q => {
      headers.push(`"${q.title.replace(/"/g, '""')}"`);
    });

    const rows = responses.map(r => {
      const row = [
        `"${(r.studentName || '').replace(/"/g, '""')}"`,
        `"${(r.usn || '').replace(/"/g, '""')}"`,
        `"${(r.email || '').replace(/"/g, '""')}"`,
        `"${r.department || ''}"`,
        `"${r.semester || ''}"`,
        `"${(r.section || '').replace(/"/g, '""')}"`,
        `"${new Date(r.submittedAt).toLocaleString()}"`
      ];
      questions.forEach(q => {
        const val = r.answers ? r.answers[q.id] : '';
        row.push(`"${(val !== undefined && val !== null ? String(val) : '').replace(/"/g, '""')}"`);
      });
      return row.join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `feedback_${selectedEventId}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Feedback data exported to CSV!');
  };

  const currentEvent = events.find(e => e.id === selectedEventId);
  const availableDepts = config?.departments || ['CSE', 'ISE', 'AIML', 'ECE'];
  const availableSems = config?.semesters || ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'];

  const availableSections = config?.sections || ['A', 'B', 'C', 'D', 'E'];

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        {/* Page Header (Matching Events.jsx / Dashboard.jsx style) */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-800 mb-2">Feedback Analytics</h1>
            <p className="text-gray-600">Question-wise ratings breakdown, satisfaction indices, and visual distribution</p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              Live Feed: {responses.length} Verified
            </span>

            <button
              onClick={() => navigate(`/admin/feedback-manager?event=${selectedEventId}`)}
              className="bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2.5 rounded-xl transition shadow-xs text-xs font-bold flex items-center gap-2"
            >
              <ExternalLink size={15} /> Form Setup
            </button>

            <button
              onClick={handleExportCSV}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-5 py-2.5 rounded-xl hover:shadow-lg transition text-xs font-bold flex items-center gap-2 shadow-sm"
            >
              <Download size={15} /> Export CSV
            </button>
          </div>
        </div>

        {/* Event Selector & Filter Bar (Light Theme) */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-4 mb-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <Calendar size={18} className="text-blue-600 shrink-0" />
            <select
              value={selectedEventId}
              onChange={(e) => handleEventChange(e.target.value)}
              className="bg-gray-50 border border-gray-300 text-gray-800 rounded-xl px-4 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[220px]"
            >
              {events.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.title} ({evt.date || 'Active'})
                </option>
              ))}
            </select>
          </div>

          {/* Department and Semester Filters */}
          <div className="flex items-center gap-3 w-full md:w-auto flex-wrap justify-end">
            <div className="flex items-center gap-2">
              <Building2 size={15} className="text-gray-500" />
              <select
                value={selectedDeptFilter}
                onChange={(e) => setSelectedDeptFilter(e.target.value)}
                className="bg-gray-50 border border-gray-300 text-gray-800 rounded-xl px-3 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Depts</option>
                {availableDepts.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <GraduationCap size={15} className="text-gray-500" />
              <select
                value={selectedSemFilter}
                onChange={(e) => setSelectedSemFilter(e.target.value)}
                className="bg-gray-50 border border-gray-300 text-gray-800 rounded-xl px-3 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Semesters</option>
                {availableSems.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <Users size={15} className="text-gray-500" />
              <select
                value={selectedSectionFilter}
                onChange={(e) => setSelectedSectionFilter(e.target.value)}
                className="bg-gray-50 border border-gray-300 text-gray-800 rounded-xl px-3 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">All Sections</option>
                {availableSections.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {(selectedDeptFilter !== 'ALL' || selectedSemFilter !== 'ALL' || selectedSectionFilter !== 'ALL') && (
              <button
                onClick={() => {
                  setSelectedDeptFilter('ALL');
                  setSelectedSemFilter('ALL');
                  setSelectedSectionFilter('ALL');
                }}
                className="text-xs text-blue-600 hover:text-blue-800 underline font-semibold ml-2"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Event Performance Hero Banner (Matching the Reference Image Layout!) */}
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl mb-8 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider">
                  {currentEvent?.title || 'EVENT'} PERFORMANCE
                </h2>
                <span className="px-3 py-0.5 rounded-full bg-white/20 text-white text-xs font-bold backdrop-blur-md">
                  {selectedDeptFilter === 'ALL' ? 'All Depts Combined' : selectedDeptFilter}
                </span>
              </div>
              <p className="text-blue-100 text-xs mt-1">
                Aggregated student perception and satisfaction analytics
              </p>
            </div>

            <span className="text-xs font-semibold bg-white/10 px-3 py-1 rounded-xl self-start sm:self-auto border border-white/20">
              Auto-Aggregated Realtime
            </span>
          </div>

          {/* 4 Metric Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {/* Average Rating */}
            <div className="bg-white/15 backdrop-blur-md rounded-2xl p-4 border border-white/20">
              <span className="text-xs text-blue-100 block font-medium">Average Rating</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-3xl font-extrabold">{stats.averageRating}</span>
                <span className="text-blue-100 text-sm font-semibold">/ 5.0</span>
              </div>
            </div>

            {/* Quality Index */}
            <div className="bg-white/15 backdrop-blur-md rounded-2xl p-4 border border-white/20">
              <span className="text-xs text-blue-100 block font-medium">Quality Index</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-3xl font-extrabold">{stats.qualityIndex}%</span>
              </div>
            </div>

            {/* Questions Audited */}
            <div className="bg-white/15 backdrop-blur-md rounded-2xl p-4 border border-white/20">
              <span className="text-xs text-blue-100 block font-medium">Questions Audited</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-3xl font-extrabold">{questions.length}</span>
                <span className="text-blue-100 text-xs font-semibold">({ratingQuestions.length} Ratings)</span>
              </div>
            </div>

            {/* Verified Turnout */}
            <div className="bg-white/15 backdrop-blur-md rounded-2xl p-4 border border-white/20">
              <span className="text-xs text-blue-100 block font-medium">Verified Turnout</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-3xl font-extrabold">{stats.totalResponses}</span>
                <span className="text-blue-100 text-xs font-semibold">Submissions</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid: Question Breakdown (2 cols) & Rating Distribution (1 col) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Left 2 Cols: Question-wise Breakdown */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 md:p-8">
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-gray-100">
                <div>
                  <h3 className="font-bold text-gray-800 text-xl">Question-wise Breakdown</h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Individual question score, star counts, and micro-distributions
                  </p>
                </div>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  {ratingQuestions.length} Rating Metrics
                </span>
              </div>

              {ratingQuestions.length === 0 ? (
                <div className="py-8 text-center text-gray-500 text-sm">
                  No rating questions configured. Configure them in Form Setup.
                </div>
              ) : (
                <div className="space-y-6">
                  {ratingQuestions.map((q, idx) => {
                    const qStat = stats.questionStats[q.id] || { count: 0, sum: 0, stars: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
                    const qAvg = qStat.count > 0 ? (qStat.sum / qStat.count) : 0;
                    const qPercent = qStat.count > 0 ? ((qAvg / 5) * 100) : 0;

                    const individualPieData = [
                      { label: '5 Stars', value: qStat.stars[5] || 0, color: STAR_COLORS[5] },
                      { label: '4 Stars', value: qStat.stars[4] || 0, color: STAR_COLORS[4] },
                      { label: '3 Stars', value: qStat.stars[3] || 0, color: STAR_COLORS[3] },
                      { label: '2 Stars', value: qStat.stars[2] || 0, color: STAR_COLORS[2] },
                      { label: '1 Star', value: qStat.stars[1] || 0, color: STAR_COLORS[1] }
                    ];

                    return (
                      <div
                        key={q.id}
                        className="p-5 rounded-2xl bg-gray-50 border border-gray-200 hover:border-blue-400 transition shadow-2xs"
                      >
                        {/* Question Title & Score Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                          <h4 className="text-sm font-bold text-gray-800 leading-snug flex-1">
                            <span className="text-blue-600 font-extrabold mr-1.5">Q{idx + 1}.</span>
                            {q.title}
                          </h4>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-extrabold text-xs border border-emerald-200">
                              {qPercent.toFixed(0)}%
                            </span>
                            <span className="text-sm font-extrabold text-gray-800">
                              {qAvg.toFixed(2)} <span className="text-gray-500 text-xs">/ 5</span>
                            </span>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-gray-200 rounded-full h-2.5 mb-5 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-600 h-2.5 rounded-full transition-all duration-500"
                            style={{ width: `${qPercent}%` }}
                          />
                        </div>

                        {/* Star Breakdown Grid & Individual Pie Chart */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center pt-3 border-t border-gray-200">
                          {/* Star counts 5 to 1 (takes 3 cols) */}
                          <div className="md:col-span-3 grid grid-cols-5 gap-2 text-center">
                            {[5, 4, 3, 2, 1].map((s) => {
                              const starCount = qStat.stars[s] || 0;
                              const starRatio = qStat.count > 0 ? ((starCount / qStat.count) * 100).toFixed(0) : 0;
                              return (
                                <div key={s} className="p-2.5 rounded-xl bg-white border border-gray-200 shadow-2xs">
                                  <div className="flex items-center justify-center gap-0.5 text-amber-500 mb-1">
                                    {Array.from({ length: s }).map((_, i) => (
                                      <Star key={i} size={10} className="fill-amber-400 text-amber-500" />
                                    ))}
                                  </div>
                                  <div className="text-sm font-extrabold text-gray-800">
                                    {starCount}
                                  </div>
                                  <div className="text-[10px] text-gray-500 font-medium">
                                    {starRatio}%
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {/* Individual Question Pie Chart */}
                          <div className="md:col-span-1 flex flex-col items-center justify-center border-t md:border-t-0 md:border-l border-gray-200 pt-3 md:pt-0 md:pl-2">
                            <PieChart
                              data={individualPieData}
                              size={90}
                              strokeWidth={18}
                              showLegend={false}
                              emptyMessage="No votes"
                            />
                            <span className="text-[10px] font-semibold text-gray-500 mt-1">
                              Micro Ratio
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 text-right">
                          <span className="text-[11px] text-gray-400">
                            Total responses: {qStat.count} students
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right 1 Col: Overall Rating Distribution Breakdown (Light Theme) */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 sticky top-24">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-gray-100">
                <h3 className="font-bold text-gray-800 text-base">Rating Distribution Breakdown</h3>
                <span className="text-xs text-gray-500 font-semibold">
                  {stats.totalVotes} Total Votes
                </span>
              </div>

              {/* Pie Chart Component */}
              <div className="py-2">
                <PieChart
                  data={stats.overallDistribution}
                  size={210}
                  strokeWidth={40}
                  showLegend={true}
                  legendLayout="vertical"
                  centerText={String(stats.averageRating)}
                  centerSubtext="Avg Score"
                />
              </div>

              {/* Department representation list */}
              <div className="mt-6 pt-5 border-t border-gray-100">
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
                  Submissions by Department
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {availableDepts.map(dept => {
                    const deptCount = responses.filter(r => r.department === dept).length;
                    const deptPercent = responses.length > 0 ? ((deptCount / responses.length) * 100).toFixed(0) : 0;
                    return (
                      <div key={dept} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-gray-50 border border-gray-200">
                        <span className="font-semibold text-gray-700">{dept}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-800">{deptCount}</span>
                          <span className="text-gray-500 text-[10px]">({deptPercent}%)</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Qualitative Text Feedback Section (Light Theme) */}
        {textQuestions.length > 0 && (
          <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 md:p-8 mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-6 border-b border-gray-100">
              <div>
                <h3 className="font-bold text-gray-800 text-xl flex items-center gap-2">
                  <Quote size={20} className="text-blue-600" />
                  Student Qualitative Feedback
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Direct student thoughts, highlights, and suggestions for future iterations
                </p>
              </div>

              {/* Search text filter */}
              <div className="relative w-full sm:w-64">
                <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search comments or USN..."
                  value={textSearch}
                  onChange={(e) => setTextSearch(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl pl-9 pr-3 py-1.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {textQuestions.map((tq) => {
              const studentComments = filteredResponses
                .map(r => ({
                  name: r.studentName,
                  usn: r.usn,
                  department: r.department,
                  semester: r.semester,
                  section: r.section,
                  email: r.email,
                  date: r.submittedAt,
                  text: r.answers ? r.answers[tq.id] : ''
                }))
                .filter(c => c.text && c.text.trim().length > 0)
                .filter(c => {
                  if (!textSearch) return true;
                  const query = textSearch.toLowerCase();
                  return (
                    c.text.toLowerCase().includes(query) ||
                    (c.usn && c.usn.toLowerCase().includes(query)) ||
                    (c.name && c.name.toLowerCase().includes(query)) ||
                    (c.email && c.email.toLowerCase().includes(query))
                  );
                });

              return (
                <div key={tq.id} className="mb-6 last:mb-0">
                  <h4 className="text-sm font-bold text-blue-700 mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-600" />
                    {tq.title} ({studentComments.length} comments)
                  </h4>

                  {studentComments.length === 0 ? (
                    <p className="text-xs text-gray-400 italic p-4 bg-gray-50 rounded-xl border border-gray-200">
                      No written feedback submitted for this question yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {studentComments.map((comment, cIdx) => (
                        <div
                          key={cIdx}
                          className="p-4 rounded-2xl bg-gray-50 border border-gray-200 hover:border-blue-400 transition flex flex-col justify-between shadow-2xs"
                        >
                          <p className="text-xs text-gray-700 italic mb-4 leading-relaxed">
                            "{comment.text}"
                          </p>

                          <div className="pt-3 border-t border-gray-200 flex items-center justify-between text-[11px] text-gray-500">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-gray-800">{comment.name}</span>
                              <span className="font-mono text-gray-500">({comment.usn})</span>
                              {comment.email && <span className="text-gray-500 break-all">{comment.email}</span>}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
                                {comment.department}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 font-semibold">
                                {comment.semester}
                              </span>
                              {comment.section && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                                  Sec {comment.section}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default FeedbackAnalytics;
