// src/pages/Attendance.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import { useAuth } from '../contexts/AuthContext';
import {
  getAllEvents,
  getTeamsByEvent,
  getEventAttendance,
  subscribeToEventAttendance,
  saveTeamAttendance,
  saveParticipantAttendance,
  markAllTeamParticipants
} from '../firebase/realtime.service';
import toast from 'react-hot-toast';
import {
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Download,
  Printer,
  Calendar,
  Sparkles,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  Filter,
  ShieldCheck,
  AlertCircle,
  FileSpreadsheet,
  UserCheck,
  UserX,
  RefreshCw
} from 'lucide-react';

const Attendance = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const eventParam = searchParams.get('event');

  const { currentUser, userProfile, isCoordinator } = useAuth();
  const markedByName = isCoordinator
    ? (userProfile?.name || 'Coordinator')
    : 'Admin';

  const formatMarkedBy = (nameOrEmail) => {
    if (!nameOrEmail) return 'Admin';
    const lower = nameOrEmail.toLowerCase();
    if (lower.includes('admin') || lower === 'admin@fest.com') return 'Admin';
    if (nameOrEmail.includes('@')) return nameOrEmail.split('@')[0];
    return nameOrEmail;
  };

  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [teams, setTeams] = useState([]);
  const [attendance, setAttendance] = useState({}); // { [teamId]: { teamPresent, participants: { [name]: { present, ... } } } }
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'PRESENT' | 'ABSENT' | 'PENDING'
  const [expandedTeams, setExpandedTeams] = useState({}); // { [teamId]: boolean }

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      loadEventTeamsAndAttendance(selectedEventId);

      // Subscribe to real-time attendance changes
      const unsubscribe = subscribeToEventAttendance(selectedEventId, (realtimeData) => {
        setAttendance(realtimeData || {});
      });

      return () => {
        if (typeof unsubscribe === 'function') {
          unsubscribe();
        }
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

  const loadEventTeamsAndAttendance = async (eventId) => {
    setLoading(true);
    const [teamsRes, attRes] = await Promise.all([
      getTeamsByEvent(eventId),
      getEventAttendance(eventId)
    ]);

    if (teamsRes.success) {
      setTeams(teamsRes.teams || []);
      // Auto-expand all teams initially for quick viewing
      const initialExpanded = {};
      (teamsRes.teams || []).forEach(t => {
        initialExpanded[t.id] = true;
      });
      setExpandedTeams(initialExpanded);
    } else {
      toast.error('Failed to load teams: ' + (teamsRes.error || ''));
    }

    if (attRes.success) {
      setAttendance(attRes.attendance || {});
    }

    setLoading(false);
  };

  const handleManualRefresh = async () => {
    if (!selectedEventId) return;
    setRefreshing(true);
    await loadEventTeamsAndAttendance(selectedEventId);
    setRefreshing(false);
    toast.success('Attendance data refreshed');
  };

  const handleEventChange = (eventId) => {
    setSelectedEventId(eventId);
    setSearchParams({ event: eventId });
  };

  // Helper to get all participant names for a team (Leader + Members)
  const getTeamParticipantsList = (team) => {
    const participants = [];
    if (team.teamLeader && team.teamLeader.trim()) {
      participants.push({ name: team.teamLeader.trim(), isLeader: true });
    }
    if (Array.isArray(team.members)) {
      team.members.forEach((m) => {
        const trimmed = (m || '').trim();
        if (trimmed && !participants.some(p => p.name.toLowerCase() === trimmed.toLowerCase())) {
          participants.push({ name: trimmed, isLeader: false });
        }
      });
    }
    return participants;
  };

  // Level 1: Mark Team Attendance (Present or Absent)
  const handleMarkTeamStatus = async (team, isPresent) => {
    const participantsList = getTeamParticipantsList(team);
    const participantsObj = {};

    participantsList.forEach((p) => {
      // If marking team present, default existing participants or set to true
      const existing = attendance[team.id]?.participants?.[p.name];
      participantsObj[p.name] = {
        name: p.name,
        isLeader: p.isLeader,
        present: isPresent ? (existing?.present ?? true) : false,
        markedAt: new Date().toISOString()
      };
    });

    const dataToSave = {
      teamId: team.id,
      teamName: team.teamName,
      teamPresent: isPresent,
      markedBy: markedByName,
      participants: participantsObj
    };

    // Optimistic local update
    setAttendance(prev => ({
      ...prev,
      [team.id]: {
        ...(prev[team.id] || {}),
        ...dataToSave
      }
    }));

    const res = await saveTeamAttendance(selectedEventId, team.id, dataToSave);
    if (res.success) {
      toast.success(`Team "${team.teamName}" marked ${isPresent ? 'PRESENT' : 'ABSENT'}`);
    } else {
      toast.error('Failed to update team attendance');
    }
  };

  // Level 2: Mark Individual Participant Attendance
  const handleToggleParticipant = async (team, participant) => {
    const teamAtt = attendance[team.id];
    if (!teamAtt || !teamAtt.teamPresent) {
      toast.error('Mark team as PRESENT first before marking participant attendance');
      return;
    }

    const currentPresent = teamAtt?.participants?.[participant.name]?.present ?? false;
    const nextPresent = !currentPresent;

    // Optimistic update
    setAttendance(prev => ({
      ...prev,
      [team.id]: {
        ...(prev[team.id] || {}),
        participants: {
          ...(prev[team.id]?.participants || {}),
          [participant.name]: {
            name: participant.name,
            isLeader: participant.isLeader,
            present: nextPresent,
            markedAt: new Date().toISOString()
          }
        }
      }
    }));

    await saveParticipantAttendance(
      selectedEventId,
      team.id,
      participant.name,
      nextPresent,
      markedByName
    );
  };

  // Shortcut: Mark All Team Members Present
  const handleMarkAllMembers = async (team, isPresent) => {
    const participantsList = getTeamParticipantsList(team);
    const participantsObj = {};
    participantsList.forEach(p => {
      participantsObj[p.name] = {
        name: p.name,
        isLeader: p.isLeader,
        present: isPresent
      };
    });

    // Optimistic update
    setAttendance(prev => ({
      ...prev,
      [team.id]: {
        ...(prev[team.id] || {}),
        teamPresent: isPresent,
        participants: participantsObj
      }
    }));

    const res = await markAllTeamParticipants(
      selectedEventId,
      team.id,
      participantsObj,
      isPresent,
      markedByName
    );

    if (res.success) {
      toast.success(`All members of "${team.teamName}" marked ${isPresent ? 'PRESENT' : 'ABSENT'}`);
    } else {
      toast.error('Failed to update members');
    }
  };

  const toggleTeamExpand = (teamId) => {
    setExpandedTeams(prev => ({
      ...prev,
      [teamId]: !prev[teamId]
    }));
  };

  // Real-time Statistics Calculations
  const stats = useMemo(() => {
    let totalTeams = teams.length;
    let presentTeams = 0;
    let absentTeams = 0;
    let pendingTeams = 0;

    let totalParticipants = 0;
    let presentParticipants = 0;
    let absentParticipants = 0;

    teams.forEach((team) => {
      const teamAtt = attendance[team.id];
      const participantsList = getTeamParticipantsList(team);
      totalParticipants += participantsList.length;

      if (!teamAtt || teamAtt.teamPresent === undefined) {
        pendingTeams++;
        absentParticipants += participantsList.length;
      } else if (teamAtt.teamPresent === true) {
        presentTeams++;
        participantsList.forEach((p) => {
          const isP = teamAtt?.participants?.[p.name]?.present;
          if (isP) {
            presentParticipants++;
          } else {
            absentParticipants++;
          }
        });
      } else {
        absentTeams++;
        absentParticipants += participantsList.length;
      }
    });

    const teamRate = totalTeams > 0 ? Math.round((presentTeams / totalTeams) * 100) : 0;
    const participantRate = totalParticipants > 0 ? Math.round((presentParticipants / totalParticipants) * 100) : 0;

    return {
      totalTeams,
      presentTeams,
      absentTeams,
      pendingTeams,
      totalParticipants,
      presentParticipants,
      absentParticipants,
      teamRate,
      participantRate
    };
  }, [teams, attendance]);

  // Filtered Teams List
  const filteredTeams = useMemo(() => {
    return teams.filter((team) => {
      const teamAtt = attendance[team.id];
      const isPresent = teamAtt?.teamPresent === true;
      const isAbsent = teamAtt?.teamPresent === false;
      const isPending = !teamAtt || teamAtt.teamPresent === undefined;

      // Status Filter
      if (statusFilter === 'PRESENT' && !isPresent) return false;
      if (statusFilter === 'ABSENT' && !isAbsent) return false;
      if (statusFilter === 'PENDING' && !isPending) return false;

      // Search Filter
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchesTeam = (team.teamName || '').toLowerCase().includes(query);
        const matchesLeader = (team.teamLeader || '').toLowerCase().includes(query);
        const matchesMember = Array.isArray(team.members) && team.members.some(m => (m || '').toLowerCase().includes(query));
        return matchesTeam || matchesLeader || matchesMember;
      }

      return true;
    });
  }, [teams, attendance, statusFilter, searchTerm]);

  // Current Event Info
  const currentEvent = events.find(e => e.id === selectedEventId);

  // ============ REPORT GENERATION ============

  // 1. CSV Download
  const handleDownloadCSV = () => {
    if (!currentEvent || teams.length === 0) {
      toast.error('No attendance data available to download');
      return;
    }

    const eventTitle = currentEvent.title || 'Event';
    const eventDate = currentEvent.date || 'N/A';
    const generatedAt = new Date().toLocaleString();

    let csvContent = '\uFEFF'; // UTF-8 BOM for Excel compatibility

    // Header Meta
    csvContent += `MYEVENTS - ATTENDANCE REPORT\n`;
    csvContent += `Event:,"${eventTitle.replace(/"/g, '""')}"\n`;
    csvContent += `Date:,"${eventDate}"\n`;
    csvContent += `Generated At:,"${generatedAt}"\n`;
    csvContent += `Generated By:,"${markedByName}"\n\n`;

    // Summary Statistics
    csvContent += `SUMMARY METRICS\n`;
    csvContent += `Total Teams,${stats.totalTeams},Teams Present,${stats.presentTeams},Teams Absent,${stats.absentTeams},Team Turnout Rate,${stats.teamRate}%\n`;
    csvContent += `Total Participants,${stats.totalParticipants},Participants Present,${stats.presentParticipants},Participants Absent,${stats.absentParticipants},Participant Turnout Rate,${stats.participantRate}%\n\n`;

    // Detailed Attendance Table
    csvContent += `DETAILED ROSTER\n`;
    csvContent += `Team Name,Team Status,Participant Name,Role,Participant Status,Marked At,Marked By\n`;

    teams.forEach((team) => {
      const teamAtt = attendance[team.id];
      const teamStatusStr = teamAtt?.teamPresent === true 
        ? 'PRESENT' 
        : (teamAtt?.teamPresent === false ? 'ABSENT' : 'PENDING');
      const markedAtStr = teamAtt?.updatedAt ? new Date(teamAtt.updatedAt).toLocaleTimeString() : 'N/A';
      const markedByStr = teamAtt?.markedBy || 'N/A';

      const participantsList = getTeamParticipantsList(team);

      participantsList.forEach((p) => {
        const pAtt = teamAtt?.participants?.[p.name];
        const pStatusStr = (teamAtt?.teamPresent === true && pAtt?.present) ? 'PRESENT' : 'ABSENT';

        csvContent += `"${team.teamName.replace(/"/g, '""')}",`;
        csvContent += `"${teamStatusStr}",`;
        csvContent += `"${p.name.replace(/"/g, '""')}",`;
        csvContent += `"${p.isLeader ? 'Leader' : 'Member'}",`;
        csvContent += `"${pStatusStr}",`;
        csvContent += `"${markedAtStr}",`;
        csvContent += `"${markedByStr}"\n`;
      });
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const cleanFileName = `Attendance_${eventTitle.replace(/[^a-zA-Z0-9_-]/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.setAttribute('download', cleanFileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success('Attendance CSV downloaded successfully!');
  };

  // 2. Print / PDF
  const handlePrint = () => {
    window.print();
  };

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto print:max-w-none print:p-0">
        {/* ========================================================= */}
        {/* TOP CONTROLS & HEADER                                     */}
        {/* ========================================================= */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 print:hidden">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold shadow-2xs">
                <UserCheck size={13} className="text-blue-600" />
                Live Attendance Module
              </span>
              {isCoordinator && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold shadow-2xs">
                  <ShieldCheck size={12} className="text-emerald-600" />
                  Coordinator Mode
                </span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
              Event Attendance
            </h1>
            <p className="text-sm text-gray-500">
              Mark team presence & verify individual member check-ins in real time.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap w-full md:w-auto">
            <button
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="p-2.5 rounded-xl bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition shadow-2xs"
              title="Refresh attendance data"
            >
              <RefreshCw size={17} className={refreshing ? 'animate-spin text-blue-600' : ''} />
            </button>

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-gray-700 font-bold text-xs hover:bg-gray-50 transition shadow-2xs"
            >
              <Printer size={15} className="text-gray-500" />
              <span>Print Sheet</span>
            </button>

            <button
              onClick={handleDownloadCSV}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md shadow-blue-500/25 transition hover:scale-105 active:scale-95"
            >
              <Download size={15} />
              <span>Download Report (CSV)</span>
            </button>
          </div>
        </div>

        {/* Printable Header (Visible only when printing) */}
        <div className="hidden print:block mb-6 border-b border-gray-300 pb-4">
          <h1 className="text-2xl font-black text-gray-900">
            {currentEvent?.title || 'Event Attendance Sheet'}
          </h1>
          <p className="text-xs text-gray-600 mt-1">
            Date: {currentEvent?.date || 'N/A'} • Generated by: {markedByName} • {new Date().toLocaleString()}
          </p>
          <div className="mt-3 flex gap-6 text-xs font-semibold">
            <span>Total Teams: {stats.totalTeams}</span>
            <span>Teams Present: {stats.presentTeams} ({stats.teamRate}%)</span>
            <span>Participants Present: {stats.presentParticipants} / {stats.totalParticipants} ({stats.participantRate}%)</span>
          </div>
        </div>

        {/* ========================================================= */}
        {/* EVENT SELECTOR ROW                                        */}
        {/* ========================================================= */}
        <div className="bg-white rounded-2xl border border-gray-200/80 p-4 mb-6 shadow-2xs print:hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar size={18} className="text-blue-600 shrink-0" />
              <label htmlFor="eventSelect" className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Select Active Event:
              </label>
            </div>
            <select
              id="eventSelect"
              value={selectedEventId}
              onChange={(e) => handleEventChange(e.target.value)}
              className="w-full sm:w-80 bg-slate-50 border border-gray-300 rounded-xl px-3.5 py-2 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            >
              {events.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.title} {evt.date ? `(${evt.date})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ========================================================= */}
        {/* TURNOUT STATS DASHBOARD                                   */}
        {/* ========================================================= */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
          {/* Total Teams Card */}
          <div className="bg-white rounded-2xl border border-gray-200/80 p-4 shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Total Teams</span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                <Users size={16} />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
              {stats.totalTeams}
            </div>
            <p className="text-[11px] text-gray-500 mt-1">
              Registered for {currentEvent?.title || 'event'}
            </p>
          </div>

          {/* Teams Present Card */}
          <div className="bg-white rounded-2xl border border-emerald-200/80 p-4 shadow-2xs bg-gradient-to-br from-emerald-50/40 to-transparent">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">Teams Present</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <CheckCircle2 size={16} />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-700 tracking-tight flex items-baseline gap-2">
              <span>{stats.presentTeams}</span>
              <span className="text-xs font-bold text-emerald-600">({stats.teamRate}%)</span>
            </div>
            <p className="text-[11px] text-emerald-700/80 mt-1">
              {stats.absentTeams} absent • {stats.pendingTeams} pending
            </p>
          </div>

          {/* Total Participants Card */}
          <div className="bg-white rounded-2xl border border-gray-200/80 p-4 shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Total Participants</span>
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <Users size={16} />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
              {stats.totalParticipants}
            </div>
            <p className="text-[11px] text-gray-500 mt-1">
              Across all competing teams
            </p>
          </div>

          {/* Participants Present Card */}
          <div className="bg-white rounded-2xl border border-teal-200/80 p-4 shadow-2xs bg-gradient-to-br from-teal-50/40 to-transparent">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-teal-800 uppercase tracking-wider">Members Present</span>
              <div className="w-8 h-8 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
                <UserCheck size={16} />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-teal-700 tracking-tight flex items-baseline gap-2">
              <span>{stats.presentParticipants}</span>
              <span className="text-xs font-bold text-teal-600">({stats.participantRate}%)</span>
            </div>
            <p className="text-[11px] text-teal-700/80 mt-1">
              {stats.absentParticipants} individual absentees
            </p>
          </div>
        </div>

        {/* ========================================================= */}
        {/* SEARCH & FILTER CONTROLS                                  */}
        {/* ========================================================= */}
        <div className="bg-white rounded-2xl border border-gray-200/80 p-4 mb-6 shadow-2xs print:hidden flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400" size={17} />
            <input
              type="text"
              placeholder="Search team or member..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-gray-300 rounded-xl pl-10 pr-4 py-2 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-full sm:w-auto overflow-x-auto">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                statusFilter === 'ALL'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              All ({teams.length})
            </button>

            <button
              onClick={() => setStatusFilter('PRESENT')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                statusFilter === 'PRESENT'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-gray-600 hover:text-emerald-700'
              }`}
            >
              Present ({stats.presentTeams})
            </button>

            <button
              onClick={() => setStatusFilter('ABSENT')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                statusFilter === 'ABSENT'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-gray-600 hover:text-rose-700'
              }`}
            >
              Absent ({stats.absentTeams})
            </button>

            <button
              onClick={() => setStatusFilter('PENDING')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                statusFilter === 'PENDING'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-gray-600 hover:text-amber-700'
              }`}
            >
              Pending ({stats.pendingTeams})
            </button>
          </div>
        </div>

        {/* ========================================================= */}
        {/* TEAM & PARTICIPANT ATTENDANCE CARDS                       */}
        {/* ========================================================= */}
        {loading ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-gray-200">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-3" />
            <p className="text-sm font-semibold text-gray-500">Loading team rosters & attendance logs...</p>
          </div>
        ) : filteredTeams.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-gray-200">
            <Users size={48} className="text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-700">No teams match your filter</h3>
            <p className="text-xs text-gray-400 mt-1">Try resetting the status filter or search query.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTeams.map((team, idx) => {
              const teamAtt = attendance[team.id];
              const isPresent = teamAtt?.teamPresent === true;
              const isAbsent = teamAtt?.teamPresent === false;
              const isPending = !teamAtt || teamAtt.teamPresent === undefined;
              const isExpanded = !!expandedTeams[team.id];

              const participantsList = getTeamParticipantsList(team);
              const presentCount = participantsList.filter(p => teamAtt?.participants?.[p.name]?.present).length;

              return (
                <div
                  key={team.id}
                  className={`bg-white rounded-2xl border transition-all duration-200 ${
                    isPresent
                      ? 'border-emerald-200 shadow-sm'
                      : isAbsent
                      ? 'border-rose-200 bg-rose-50/20'
                      : 'border-gray-200'
                  }`}
                >
                  {/* Team Card Header: Level 1 Team Attendance Controls */}
                  <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <span className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {String(idx + 1).padStart(2, '0')}
                      </span>

                      <div>
                        {/* Team Name & Status Badge */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-extrabold text-gray-900 text-base">
                            {team.teamName}
                          </h3>
                          {/* Status Badge */}
                          {isPresent && (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                              <CheckCircle2 size={12} />
                              TEAM PRESENT
                            </span>
                          )}
                          {isAbsent && (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-100 text-rose-800 border border-rose-200 flex items-center gap-1">
                              <XCircle size={12} />
                              TEAM ABSENT
                            </span>
                          )}
                          {isPending && (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1">
                              <Clock size={12} />
                              PENDING
                            </span>
                          )}
                        </div>

                        {/* Leader & Member count */}
                        <p className="text-xs text-gray-500 mt-1 flex items-center gap-2 flex-wrap">
                          <span>Leader: <strong className="text-gray-700">{team.teamLeader || 'Not assigned'}</strong></span>
                          <span>•</span>
                          <span>Members: <strong className="text-gray-700">{participantsList.length}</strong></span>
                          {isPresent && (
                            <>
                              <span>•</span>
                              <span className="text-emerald-700 font-bold">
                                {presentCount} / {participantsList.length} Checked In
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Team Presence Buttons */}
                    <div className="flex items-center gap-2 shrink-0 self-end md:self-center print:hidden">
                      <button
                        onClick={() => handleMarkTeamStatus(team, true)}
                        className={`px-4 py-2 rounded-xl font-bold text-xs transition flex items-center gap-1.5 ${
                          isPresent
                            ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/25 ring-2 ring-emerald-500/30'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                        }`}
                      >
                        <Check size={14} />
                        <span>Present</span>
                      </button>

                      <button
                        onClick={() => handleMarkTeamStatus(team, false)}
                        className={`px-4 py-2 rounded-xl font-bold text-xs transition flex items-center gap-1.5 ${
                          isAbsent
                            ? 'bg-rose-600 text-white shadow-md shadow-rose-500/25 ring-2 ring-rose-500/30'
                            : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                        }`}
                      >
                        <X size={14} />
                        <span>Absent</span>
                      </button>

                      <button
                        onClick={() => toggleTeamExpand(team.id)}
                        className="p-2 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-500 transition"
                        title={isExpanded ? 'Collapse members' : 'Expand members'}
                      >
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    </div>
                  </div>

                  {/* Level 2: Participant Roster & Check-ins (Visible when expanded) */}
                  {isExpanded && (
                    <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-3 border-t border-gray-100">
                      {!isPresent ? (
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-center text-xs text-gray-500 flex flex-col items-center justify-center gap-2">
                          <div className="flex items-center gap-2">
                            <AlertCircle size={14} className="text-amber-500 shrink-0" />
                            <span>
                              {isAbsent 
                                ? 'This team is marked ABSENT. Individual participant check-ins are disabled.' 
                                : 'Mark team as PRESENT above to unlock individual member check-ins.'}
                            </span>
                          </div>
                          {teamAtt?.updatedAt && (
                            <p className="text-[11px] text-gray-400 font-medium flex items-center gap-1.5 mt-0.5">
                              <Clock size={12} className="text-gray-400 shrink-0" />
                              <span>
                                Last updated: <strong className="text-gray-600 font-semibold">{new Date(teamAtt.updatedAt).toLocaleTimeString()}</strong> by <strong className="text-gray-700 font-bold">{formatMarkedBy(teamAtt.markedBy)}</strong>
                              </span>
                            </p>
                          )}
                        </div>
                      ) : (
                        <div>
                          <div className="mb-2.5">
                            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                              Member Check-in Status
                            </span>
                          </div>

                          {/* Member Pills Grid */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                            {participantsList.map((p) => {
                              const isMemberPresent = teamAtt?.participants?.[p.name]?.present ?? false;

                              return (
                                <div
                                  key={p.name}
                                  onClick={() => handleToggleParticipant(team, p)}
                                  className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition select-none ${
                                    isMemberPresent
                                      ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                                      : 'bg-slate-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <div
                                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                        isMemberPresent
                                          ? 'bg-emerald-600 text-white'
                                          : 'bg-gray-200 text-gray-500'
                                      }`}
                                    >
                                      {isMemberPresent ? <Check size={14} /> : <X size={14} />}
                                    </div>
                                    <div className="truncate">
                                      <p className="text-xs font-bold truncate">{p.name}</p>
                                      <p className="text-[10px] text-gray-500">
                                        {p.isLeader ? 'Team Leader' : 'Participant'}
                                      </p>
                                    </div>
                                  </div>

                                  <span
                                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                                      isMemberPresent
                                        ? 'bg-emerald-200/80 text-emerald-800'
                                        : 'bg-gray-200 text-gray-600'
                                    }`}
                                  >
                                    {isMemberPresent ? 'PRESENT' : 'ABSENT'}
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                          {/* Controls & Timestamp shown AFTER team member list */}
                          <div className="mt-4 pt-3.5 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-2 print:hidden">
                              <button
                                onClick={() => handleMarkAllMembers(team, true)}
                                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-1.5 rounded-xl border border-emerald-200/80 transition flex items-center gap-1.5 shadow-2xs active:scale-95"
                              >
                                <Check size={13} />
                                <span>Mark All Present</span>
                              </button>
                              <button
                                onClick={() => handleMarkAllMembers(team, false)}
                                className="text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 px-3.5 py-1.5 rounded-xl border border-rose-200/80 transition flex items-center gap-1.5 shadow-2xs active:scale-95"
                              >
                                <X size={13} />
                                <span>Mark All Absent</span>
                              </button>
                            </div>

                            {teamAtt?.updatedAt && (
                              <p className="text-[11px] text-gray-400 font-medium flex items-center gap-1.5">
                                <Clock size={12} className="text-gray-400 shrink-0" />
                                <span>
                                  Last updated: <strong className="text-gray-600 font-semibold">{new Date(teamAtt.updatedAt).toLocaleTimeString()}</strong> by <strong className="text-gray-700 font-bold">{formatMarkedBy(teamAtt.markedBy)}</strong>
                                </span>
                              </p>
                            )}
                          </div>
                        </div>
                      )}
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

export default Attendance;
