// src/pages/Scores.jsx
import React, { useEffect, useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import AdminLayout from '../components/AdminLayout';
import ConfirmModal from '../components/ConfirmModal';
import { ScoreCardSkeleton, TopStandingsSkeleton } from '../components/Skeletons';
import { 
  getAllEvents, 
  getTeamsByEvent, 
  getScoresByEvent, 
  addOrUpdateScore 
} from '../firebase/realtime.service';
import { 
  Target, 
  Trophy, 
  Users, 
  Calendar, 
  MapPin, 
  Save, 
  TrendingUp, 
  Crown, 
  Medal, 
  Check, 
  Layers, 
  Search, 
  ArrowUpDown,
  RotateCcw
} from 'lucide-react';

const Scores = () => {
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState('');
  const [teams, setTeams] = useState([]);
  const [roundScores, setRoundScores] = useState({}); // { [teamId]: { [roundIndex]: number } }
  const [scores, setScores] = useState({}); // { [teamId]: totalNumber }
  const [savedStatus, setSavedStatus] = useState({}); // { [teamId]: boolean }
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('rank'); // 'rank' | 'name' | 'default'

  // Modal State for resetting a team's scores
  const [resetModal, setResetModal] = useState({
    isOpen: false,
    teamId: null,
    teamName: ''
  });

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (selectedEvent) {
      fetchTeamsAndScores();
    }
  }, [selectedEvent]);

  const selectedEventData = useMemo(() => {
    return events.find((e) => e.id === selectedEvent);
  }, [events, selectedEvent]);

  // Extract rounds configuration from the selected event
  const rounds = useMemo(() => {
    if (selectedEventData?.rounds && Array.isArray(selectedEventData.rounds) && selectedEventData.rounds.length > 0) {
      return selectedEventData.rounds;
    }
    if (selectedEventData?.roundCount && Number(selectedEventData.roundCount) > 0) {
      return Array.from({ length: Number(selectedEventData.roundCount) }, (_, i) => `Round ${i + 1}`);
    }
    return ['Round 1'];
  }, [selectedEventData]);

  const fetchEvents = async () => {
    const result = await getAllEvents();
    if (result.success && result.events.length > 0) {
      setEvents(result.events);
      setSelectedEvent(result.events[0].id);
    } else {
      setLoading(false);
    }
  };

  const fetchTeamsAndScores = async () => {
    setLoading(true);
    const [teamsResult, scoresResult] = await Promise.all([
      getTeamsByEvent(selectedEvent),
      getScoresByEvent(selectedEvent)
    ]);

    if (teamsResult.success) {
      const fetchedTeams = teamsResult.teams || [];
      setTeams(fetchedTeams);

      const scoresData = scoresResult.success ? scoresResult.scores || [] : [];
      const newRoundScores = {};
      const newTotalScores = {};

      fetchedTeams.forEach((team) => {
        const existingScore = scoresData.find((s) => s.teamId === team.id);
        const teamRounds = {};
        let total = 0;

        if (existingScore) {
          if (existingScore.roundScores && typeof existingScore.roundScores === 'object') {
            rounds.forEach((roundName, rIdx) => {
              const val = existingScore.roundScores[rIdx] ?? 
                          existingScore.roundScores[String(rIdx)] ?? 
                          existingScore.roundScores[roundName] ?? 0;
              const numVal = Number(val) || 0;
              teamRounds[rIdx] = numVal;
              total += numVal;
            });
          } else {
            // Legacy single score fallback
            const legacyScore = Number(existingScore.score) || 0;
            teamRounds[0] = legacyScore;
            rounds.forEach((_, rIdx) => {
              if (rIdx > 0) teamRounds[rIdx] = 0;
            });
            total = legacyScore;
          }
        } else {
          rounds.forEach((_, rIdx) => {
            teamRounds[rIdx] = 0;
          });
          total = 0;
        }

        newRoundScores[team.id] = teamRounds;
        newTotalScores[team.id] = total;
      });

      setRoundScores(newRoundScores);
      setScores(newTotalScores);
    } else {
      toast.error('Failed to load teams for event');
    }
    setLoading(false);
  };

  // Update a single round score for a team, auto-calculating total
  const handleRoundScoreChange = (teamId, roundIndex, rawVal) => {
    const val = rawVal === '' ? '' : Math.max(0, parseInt(rawVal, 10) || 0);

    setRoundScores((prev) => {
      const currentTeamRounds = { ...(prev[teamId] || {}) };
      currentTeamRounds[roundIndex] = val;

      // Auto-sum all rounds
      let calculatedTotal = 0;
      rounds.forEach((_, idx) => {
        const roundVal = currentTeamRounds[idx];
        calculatedTotal += (typeof roundVal === 'number' ? roundVal : (parseInt(roundVal, 10) || 0));
      });

      setScores((prevTotals) => ({
        ...prevTotals,
        [teamId]: calculatedTotal
      }));

      return {
        ...prev,
        [teamId]: currentTeamRounds
      };
    });
  };

  // Quick increment/decrement for a specific round
  const handleQuickAdjust = (teamId, roundIndex, delta) => {
    const current = Number(roundScores[teamId]?.[roundIndex]) || 0;
    const next = Math.max(0, current + delta);
    handleRoundScoreChange(teamId, roundIndex, next);
  };

  // Open reset confirmation modal
  const openResetModal = (team) => {
    setResetModal({
      isOpen: true,
      teamId: team.id,
      teamName: team.teamName
    });
  };

  const confirmReset = () => {
    if (!resetModal.teamId) return;
    const teamId = resetModal.teamId;

    const resetRounds = {};
    rounds.forEach((_, idx) => {
      resetRounds[idx] = 0;
    });

    setRoundScores((prev) => ({
      ...prev,
      [teamId]: resetRounds
    }));
    setScores((prev) => ({
      ...prev,
      [teamId]: 0
    }));

    toast.success(`Marks reset to 0 for "${resetModal.teamName}"`);
    setResetModal({ isOpen: false, teamId: null, teamName: '' });
  };

  // Calculate live ranks across all teams
  const rankedTeams = useMemo(() => {
    const list = teams.map((team) => ({
      ...team,
      totalScore: Number(scores[team.id]) || 0
    }));

    // Sort by total score descending
    list.sort((a, b) => b.totalScore - a.totalScore);

    return list.map((team, index) => ({
      ...team,
      rank: index + 1
    }));
  }, [teams, scores]);

  const teamRankMap = useMemo(() => {
    const map = {};
    rankedTeams.forEach((t) => {
      map[t.id] = t.rank;
    });
    return map;
  }, [rankedTeams]);

  // Top 3 Leaderboard Standings
  const topTeams = useMemo(() => {
    return rankedTeams.slice(0, 3);
  }, [rankedTeams]);

  // Filter and sort display list
  const displayedTeams = useMemo(() => {
    let filtered = teams.filter((t) =>
      t.teamName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.teamLeader?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (sortBy === 'rank') {
      filtered.sort((a, b) => (teamRankMap[a.id] || 999) - (teamRankMap[b.id] || 999));
    } else if (sortBy === 'name') {
      filtered.sort((a, b) => a.teamName.localeCompare(b.teamName));
    }

    return filtered;
  }, [teams, searchTerm, sortBy, teamRankMap]);

  // Save single team score
  const handleSingleSave = async (teamId) => {
    const total = Number(scores[teamId]) || 0;
    const teamRounds = roundScores[teamId] || {};
    const roundsPayload = {};
    
    rounds.forEach((_, idx) => {
      roundsPayload[idx] = Number(teamRounds[idx]) || 0;
    });

    const result = await addOrUpdateScore(selectedEvent, teamId, total, roundsPayload);
    if (result.success) {
      const teamObj = teams.find(t => t.id === teamId);
      toast.success(`Score saved for "${teamObj?.teamName || 'Team'}"!`);
      setSavedStatus((prev) => ({ ...prev, [teamId]: true }));
      setTimeout(() => {
        setSavedStatus((prev) => ({ ...prev, [teamId]: false }));
      }, 3000);
    } else {
      toast.error('Error saving score: ' + (result.error || 'Unknown error'));
    }
  };

  // Save all teams scores
  const handleSaveAll = async () => {
    setSaving(true);
    try {
      for (const team of teams) {
        const total = Number(scores[team.id]) || 0;
        const teamRounds = roundScores[team.id] || {};
        const roundsPayload = {};
        
        rounds.forEach((_, idx) => {
          roundsPayload[idx] = Number(teamRounds[idx]) || 0;
        });

        await addOrUpdateScore(selectedEvent, team.id, total, roundsPayload);
      }
      toast.success('All team scores and round marks saved successfully!');
    } catch (error) {
      toast.error('Error saving scores: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const totalPoints = useMemo(() => {
    return Object.values(scores).reduce((sum, s) => sum + (Number(s) || 0), 0);
  }, [scores]);

  const averageScore = teams.length ? (totalPoints / teams.length).toFixed(1) : 0;

  return (
    <AdminLayout>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Manage Scores</h1>
          <p className="text-gray-600">
            Enter marks round-by-round. Scores auto-sum and live ranks update instantly.
          </p>
        </div>

        {teams.length > 0 && !loading && (
          <button
            onClick={handleSaveAll}
            disabled={saving}
            className="bg-gradient-to-r from-emerald-500 to-green-600 text-white px-7 py-3 rounded-xl hover:shadow-lg transition-all flex items-center gap-2 font-semibold disabled:opacity-50"
          >
            <Save size={20} />
            {saving ? 'Saving All...' : 'Save All Scores'}
          </button>
        )}
      </div>

      {/* Event Selector & Event Details Card */}
      <div className="bg-white rounded-2xl shadow-md p-6 mb-8 border border-gray-100">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1 max-w-xl">
            <div className="flex items-center gap-2.5 mb-2 text-gray-700 font-semibold text-base">
              <Calendar size={20} className="text-blue-600" />
              <span>Select Fest Event</span>
            </div>
            <select
              value={selectedEvent}
              onChange={(e) => setSelectedEvent(e.target.value)}
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-800 font-medium focus:outline-none focus:border-blue-500 transition"
            >
              {events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.title} {event.date ? `(${event.date})` : ''}
                </option>
              ))}
            </select>
          </div>

          {selectedEventData && (
            <div className="flex flex-wrap gap-3 items-center text-sm text-gray-600 bg-gray-50 p-4 rounded-xl border border-gray-100">
              <span className="flex items-center gap-1 font-medium">
                <Calendar size={15} className="text-blue-500" /> {selectedEventData.date}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 font-medium">
                <MapPin size={15} className="text-red-500" /> {selectedEventData.venue}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                <Target size={14} /> {rounds.length} {rounds.length === 1 ? 'Round' : 'Rounds'}
              </span>
            </div>
          )}
        </div>

        {/* Rounds pills preview */}
        {rounds.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-100 flex items-center flex-wrap gap-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1 mr-1">
              <Layers size={13} className="text-blue-500" /> Active Rounds:
            </span>
            {rounds.map((roundName, idx) => (
              <span
                key={idx}
                className="px-3 py-1 bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 border border-blue-200/80 rounded-lg text-xs font-semibold shadow-xs"
              >
                Round {idx + 1}: {roundName}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Loading Skeleton State */}
      {loading ? (
        <div className="space-y-6">
          <TopStandingsSkeleton />
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <ScoreCardSkeleton key={i} />
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* TOP RANKS LIVE STANDINGS BANNER */}
          {teams.length > 0 && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-amber-100 text-amber-700 rounded-xl">
                    <Crown size={22} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">Live Top Standings</h2>
                    <p className="text-xs text-gray-500">Auto-calculated ranks update live as you score</p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center gap-1.5 animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Live Real-time Ranks
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {topTeams.map((team) => {
                  const isFirst = team.rank === 1;
                  const isSecond = team.rank === 2;
                  const icon = isFirst ? '🥇' : isSecond ? '🥈' : '🥉';
                  const rankLabel = isFirst ? 'Champion' : isSecond ? 'Runner Up' : '2nd Runner Up';

                  return (
                    <div
                      key={team.id}
                      className="bg-white rounded-2xl p-5 shadow-md border border-gray-100 hover:shadow-lg transition-all relative overflow-hidden flex flex-col justify-between"
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="flex items-center gap-3">
                          <span className="text-3xl">{icon}</span>
                          <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                              Rank #{team.rank} • {rankLabel}
                            </span>
                            <h3 className="text-lg font-bold text-gray-900 leading-tight">
                              {team.teamName}
                            </h3>
                            <p className="text-xs text-gray-500">👑 Leader: {team.teamLeader}</p>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-3xl font-extrabold text-blue-600 leading-none">
                            {team.totalScore}
                          </div>
                          <span className="text-xs text-gray-400 font-medium">total pts</span>
                        </div>
                      </div>

                      {/* Round breakdown mini pills */}
                      <div className="pt-3 border-t border-gray-100 flex flex-wrap gap-1.5 text-xs text-gray-600">
                        {rounds.map((roundName, rIdx) => (
                          <span
                            key={rIdx}
                            className="px-2 py-0.5 bg-gray-50 rounded border border-gray-200 font-mono text-[11px]"
                          >
                            R{rIdx + 1}: <strong className="text-gray-900">{roundScores[team.id]?.[rIdx] || 0}</strong>
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stats Summary */}
          {teams.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
              <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-2xl p-5 text-white shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider opacity-90">Total Teams</p>
                  <p className="text-3xl font-bold mt-1">{teams.length}</p>
                </div>
                <Users size={32} className="opacity-80" />
              </div>

              <div className="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-2xl p-5 text-white shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider opacity-90">Total Fest Points</p>
                  <p className="text-3xl font-bold mt-1">{totalPoints}</p>
                </div>
                <Trophy size={32} className="opacity-80" />
              </div>

              <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-2xl p-5 text-white shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider opacity-90">Average Points / Team</p>
                  <p className="text-3xl font-bold mt-1">{averageScore}</p>
                </div>
                <TrendingUp size={32} className="opacity-80" />
              </div>
            </div>
          )}

          {/* Search & Sort Controls Bar */}
          {teams.length > 0 && (
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-6 flex flex-col sm:flex-row gap-4 justify-between items-center">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Search team or leader..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 transition"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <span className="text-xs font-semibold text-gray-500 flex items-center gap-1">
                  <ArrowUpDown size={14} /> Sort:
                </span>
                <button
                  onClick={() => setSortBy('rank')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    sortBy === 'rank'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Top Ranks First
                </button>
                <button
                  onClick={() => setSortBy('name')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    sortBy === 'name'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Team Name (A-Z)
                </button>
                <button
                  onClick={() => setSortBy('default')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    sortBy === 'default'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Default
                </button>
              </div>
            </div>
          )}

          {/* TEAM SCORING CARDS */}
          {teams.length > 0 ? (
            <div className="space-y-6">
              {displayedTeams.map((team) => {
                const currentRank = teamRankMap[team.id] || 0;
                const currentTotal = Number(scores[team.id]) || 0;
                const isSaved = savedStatus[team.id];

                const rankBadge = currentRank === 1 
                  ? { text: '🥇 Rank #1 (Champion)', bg: 'bg-amber-100 text-amber-800 border-amber-300' }
                  : currentRank === 2
                  ? { text: '🥈 Rank #2 (Runner Up)', bg: 'bg-slate-100 text-slate-800 border-slate-300' }
                  : currentRank === 3
                  ? { text: '🥉 Rank #3 (2nd Runner Up)', bg: 'bg-orange-100 text-orange-800 border-orange-300' }
                  : { text: `Rank #${currentRank}`, bg: 'bg-blue-50 text-blue-700 border-blue-200' };

                return (
                  <div
                    key={team.id}
                    className="bg-white rounded-2xl shadow-md overflow-hidden border border-gray-100 hover:shadow-lg transition-all"
                  >
                    {/* Team Card Header */}
                    <div className="p-6 bg-gradient-to-r from-gray-50 via-white to-gray-50 border-b border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div className="flex items-center gap-3.5">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${rankBadge.bg} shadow-xs`}>
                          {rankBadge.text}
                        </span>
                        <div>
                          <h3 className="text-2xl font-bold text-gray-900 leading-tight">
                            {team.teamName}
                          </h3>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 mt-1">
                            <span>👑 Leader: <strong>{team.teamLeader}</strong></span>
                            <span>•</span>
                            <span>👥 {team.members?.length || 0} members</span>
                          </div>
                        </div>
                      </div>

                      {/* Auto-Calculated Total Badge */}
                      <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                        <div className="text-right">
                          <div className="flex items-baseline gap-1.5 justify-end">
                            <span className="text-xs uppercase font-bold text-gray-400">Total:</span>
                            <span className="text-3xl font-extrabold text-blue-600 font-mono">
                              {currentTotal}
                            </span>
                            <span className="text-xs text-gray-500 font-medium">pts</span>
                          </div>
                          <p className="text-[11px] text-emerald-600 font-medium">
                            ✓ Auto-calculated from {rounds.length} rounds
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleSingleSave(team.id)}
                            className={`px-4 py-2.5 rounded-xl font-semibold text-xs transition flex items-center gap-1.5 shadow-sm ${
                              isSaved
                                ? 'bg-emerald-600 text-white'
                                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white'
                            }`}
                          >
                            {isSaved ? <Check size={14} /> : <Save size={14} />}
                            {isSaved ? 'Saved!' : 'Save Team'}
                          </button>

                          <button
                            onClick={() => openResetModal(team)}
                            className="p-2.5 rounded-xl border border-gray-200 text-gray-400 hover:text-red-500 hover:bg-red-50 transition"
                            title="Reset marks to 0"
                          >
                            <RotateCcw size={15} />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Team Card Body: Round-by-Round Inputs Grid */}
                    <div className="p-6">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                          <Layers size={14} className="text-indigo-600" />
                          Enter Marks for Each Round:
                        </span>
                        <span className="text-xs text-gray-400">
                          Formula:{' '}
                          <span className="font-mono text-gray-600">
                            {rounds.map((_, i) => roundScores[team.id]?.[i] || 0).join(' + ')} = {currentTotal} pts
                          </span>
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {rounds.map((roundName, rIdx) => {
                          const roundVal = roundScores[team.id]?.[rIdx] ?? 0;

                          return (
                            <div
                              key={rIdx}
                              className="bg-gray-50/70 border border-gray-200/80 rounded-xl p-3.5 hover:border-blue-300 transition"
                            >
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-xs font-bold text-gray-700 truncate" title={roundName}>
                                  {roundName}
                                </span>
                                <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-mono font-semibold">
                                  R{rIdx + 1}
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min="0"
                                  value={roundVal}
                                  onChange={(e) => handleRoundScoreChange(team.id, rIdx, e.target.value)}
                                  className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-center text-lg font-bold text-gray-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                                />
                                <div className="flex flex-col gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleQuickAdjust(team.id, rIdx, 5)}
                                    className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold px-2 py-1 rounded transition border border-emerald-200"
                                    title="Add 5 points"
                                  >
                                    +5
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickAdjust(team.id, rIdx, -5)}
                                    className="bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold px-2 py-1 rounded transition border border-red-200"
                                    title="Subtract 5 points"
                                  >
                                    -5
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Progress bar based on total score */}
                      <div className="mt-4 pt-3 border-t border-gray-100">
                        <div className="bg-gray-100 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(currentTotal, 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-20 bg-white rounded-2xl shadow-md border border-gray-100">
              <Target size={56} className="text-gray-300 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-gray-700 mb-1">No teams found for this event</h3>
              <p className="text-gray-500 text-sm">Please register teams under the Teams menu first.</p>
            </div>
          )}

          {/* Floating or Bottom Save All */}
          {teams.length > 0 && (
            <div className="mt-8 flex justify-end">
              <button
                onClick={handleSaveAll}
                disabled={saving}
                className="bg-gradient-to-r from-emerald-500 to-green-600 text-white px-8 py-3.5 rounded-xl hover:shadow-lg transition-all flex items-center gap-2 font-bold text-base shadow-md disabled:opacity-50"
              >
                <Save size={20} />
                {saving ? 'Saving Scores...' : 'Save All Team Scores'}
              </button>
            </div>
          )}
        </>
      )}

      {/* Confirmation Modal for Resetting Team Scores */}
      <ConfirmModal
        isOpen={resetModal.isOpen}
        onClose={() => setResetModal({ isOpen: false, teamId: null, teamName: '' })}
        onConfirm={confirmReset}
        title="Reset Team Scores?"
        message={
          <>
            Are you sure you want to reset all round marks to 0 for <strong className="text-gray-900 font-bold">{resetModal.teamName}</strong>?
          </>
        }
        confirmText="Yes, Reset to 0"
        cancelText="Cancel"
        type="warning"
      />
    </AdminLayout>
  );
};

export default Scores;
