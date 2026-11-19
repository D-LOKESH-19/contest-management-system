// src/pages/Leaderboard.jsx
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicNavigation from '../components/PublicNavigation';
import AdminLayout from '../components/AdminLayout';
import { getAllEvents, getLeaderboardData } from '../firebase/realtime.service';
import { LeaderboardSkeleton } from '../components/Skeletons';
import { 
  Trophy, 
  Search, 
  Users, 
  Calendar, 
  MapPin, 
  Crown, 
  User, 
  Gift, 
  Target,
  Medal,
  ChevronDown,
  ChevronUp,
  MessageSquare
} from 'lucide-react';

const Leaderboard = ({ inPortal = false }) => {
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState('');
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedTeam, setExpandedTeam] = useState(null);

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (selectedEvent) {
      setLoading(true);
      const unsubscribe = getLeaderboardData(selectedEvent, (data) => {
        setLeaderboard(data);
        setLoading(false);
      });
      return () => {
        if (typeof unsubscribe === 'function') {
          unsubscribe();
        }
      };
    }
  }, [selectedEvent]);

  const fetchEvents = async () => {
    const result = await getAllEvents();
    if (result.success && result.events.length > 0) {
      setEvents(result.events);
      setSelectedEvent(result.events[0].id);
    } else {
      setLoading(false);
    }
  };

  const toggleExpand = (teamId) => {
    setExpandedTeam(expandedTeam === teamId ? null : teamId);
  };

  const filteredLeaderboard = leaderboard.filter(team =>
    team.teamName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    team.teamLeader?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedEventData = events.find(e => e.id === selectedEvent);

  const eventRounds = selectedEventData?.rounds && selectedEventData.rounds.length > 0
    ? selectedEventData.rounds
    : (selectedEventData?.roundCount ? Array.from({ length: Number(selectedEventData.roundCount) }, (_, i) => `Round ${i + 1}`) : ['Round 1']);

  const renderLeaderboardContent = () => (
    <div className={inPortal ? "max-w-5xl mx-auto" : "relative lg:ml-64 transition-all duration-300 container mx-auto px-4 md:px-6 pt-6 max-w-5xl"}>
      {/* Top Navigation Row: Brand & Feedback Action */}
      {!inPortal ? (
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <img
              src="/MyEventsLogo.png"
              alt="MyEvents"
              className="h-8 sm:h-9 w-auto object-contain drop-shadow-xs"
            />
          </div>
          <Link
            to={selectedEvent ? `/feedback?event=${selectedEvent}` : '/feedback'}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/80 hover:bg-white text-blue-700 font-bold text-xs shadow-md shadow-blue-500/10 border border-white hover:scale-105 transition-all backdrop-blur-md"
          >
            <MessageSquare size={14} className="text-blue-600" />
            <span>Give Event Feedback</span>
          </Link>
        </div>
      ) : (
        <div className="flex items-center justify-between mb-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold shadow-2xs">
            <Trophy size={14} className="text-blue-600" />
            <span>Coordinator View • Public Leaderboard</span>
          </div>
          <Link
            to={selectedEvent ? `/feedback?event=${selectedEvent}` : '/feedback'}
            target="_blank"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white hover:bg-blue-50 text-blue-700 font-bold text-xs shadow-2xs border border-blue-200 transition"
          >
            <MessageSquare size={13} className="text-blue-600" />
            <span>Student Feedback Portal ↗</span>
          </Link>
        </div>
      )}

        {/* TOP EMBLEM HEADER WITH MEDALS ON BOTH SIDES */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 md:gap-5 mb-2">
            {/* Left Gold Medal Badge */}
            <div className="w-12 h-12 md:w-16 md:h-16 flex items-center justify-center rounded-2xl bg-white/80 backdrop-blur-xl shadow-[0_8px_20px_rgba(37,99,235,0.15)] border border-white/90 text-amber-500 animate-bounce-gentle shrink-0">
              <Medal size={34} className="text-amber-500 drop-shadow-sm" />
            </div>

            {/* LEADERBOARD Title */}
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-[0.16em] uppercase bg-gradient-to-r from-blue-950 via-blue-800 to-indigo-900 bg-clip-text text-transparent font-sans drop-shadow-xs">
              LEADERBOARD
            </h1>

            {/* Right Gold Medal Badge */}
            <div className="w-12 h-12 md:w-16 md:h-16 flex items-center justify-center rounded-2xl bg-white/80 backdrop-blur-xl shadow-[0_8px_20px_rgba(37,99,235,0.15)] border border-white/90 text-amber-500 animate-bounce-gentle shrink-0">
              <Medal size={34} className="text-amber-500 drop-shadow-sm" />
            </div>
          </div>
          <p className="text-blue-900/70 text-sm md:text-base font-bold tracking-wider uppercase">
            {selectedEventData?.title ? `${selectedEventData.title} • Live Standings` : 'Real-time Event Standings'}
          </p>
        </div>

        {/* Controls: Event Selector & Search Bar in Frosted Glass Card */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 bg-white/65 backdrop-blur-xl p-5 md:p-6 rounded-3xl border border-white/90 shadow-[0_12px_36px_rgba(37,99,235,0.08)]">
          {/* Event Selector */}
          <div>
            <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Calendar size={14} className="text-blue-600" /> Select Event
            </label>
            <select
              value={selectedEvent}
              onChange={(e) => setSelectedEvent(e.target.value)}
              className="w-full bg-white/80 backdrop-blur-md border border-blue-200/80 text-slate-800 font-semibold rounded-xl px-4 py-2.5 focus:outline-none focus:border-blue-500 focus:bg-white transition shadow-inner"
            >
              {events.map((event) => (
                <option key={event.id} value={event.id} className="bg-white text-slate-800">
                  {event.title} {event.date ? `(${event.date})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Search Bar */}
          <div>
            <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Search size={14} className="text-blue-600" /> Search Team / Leader
            </label>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-500/70" size={16} />
              <input
                type="text"
                placeholder="Search by team name or leader..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white/80 backdrop-blur-md border border-blue-200/80 text-slate-800 placeholder-slate-400 rounded-xl pl-10 pr-4 py-2.5 text-sm font-medium focus:outline-none focus:border-blue-500 focus:bg-white transition shadow-inner"
              />
            </div>
          </div>
        </div>

        {/* LEADERBOARD TABLE: Horizontal Strips in White & Blue Glassmorphism */}
        {loading ? (
          <LeaderboardSkeleton />
        ) : filteredLeaderboard.length === 0 ? (
          <div className="text-center py-20 bg-white/60 backdrop-blur-xl rounded-3xl border border-white/80 shadow-[0_12px_36px_rgba(37,99,235,0.08)]">
            <Trophy size={56} className="text-blue-300 mx-auto mb-3" />
            <p className="text-slate-700 text-lg font-bold">
              {searchTerm ? 'No teams match your search' : 'No teams registered yet'}
            </p>
            <p className="text-slate-400 text-sm mt-1">
              {searchTerm ? 'Try searching another name' : 'Scores and team standings will appear here once published'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto pb-4">
            <div className="min-w-[700px]">
              {/* TABLE COLUMN HEADERS (White & Blue Glassmorphism) */}
              <div
                className="grid items-center px-6 py-3 mb-2 text-xs font-black uppercase tracking-widest text-blue-950/80 bg-blue-600/10 backdrop-blur-md rounded-2xl border border-blue-200/50"
                style={{
                  gridTemplateColumns: `80px 1.8fr repeat(${eventRounds.length}, 1fr) 1.2fr`
                }}
              >
                <div className="text-left font-mono">RANKING</div>
                <div className="text-left pl-2">TEAM</div>
                {eventRounds.map((roundName, rIdx) => (
                  <div key={rIdx} className="text-center truncate px-1" title={roundName}>
                    {roundName.toUpperCase()}
                  </div>
                ))}
                <div className="text-right pr-2 text-blue-700 font-extrabold">TOTAL POINTS</div>
              </div>

              {/* HORIZONTAL GLASS STRIPS */}
              <div className="space-y-3">
                {filteredLeaderboard.map((team) => {
                  const formattedRank = String(team.rank).padStart(2, '0');
                  const isFirst = team.rank === 1;
                  const isSecond = team.rank === 2;
                  const isThird = team.rank === 3;
                  const isExpanded = expandedTeam === team.id;

                  // Strip background colors in White & Blue Glassmorphism
                  const stripBg = isFirst
                    ? 'bg-gradient-to-r from-amber-50/80 via-white/90 to-blue-50/80 border-amber-300 shadow-[0_8px_24px_rgba(245,158,11,0.18)]'
                    : isSecond
                    ? 'bg-gradient-to-r from-slate-50/80 via-white/90 to-blue-50/80 border-slate-300 shadow-[0_8px_24px_rgba(37,99,235,0.08)]'
                    : isThird
                    ? 'bg-gradient-to-r from-orange-50/70 via-white/90 to-blue-50/80 border-amber-400/50 shadow-[0_8px_24px_rgba(37,99,235,0.08)]'
                    : 'bg-white/80 backdrop-blur-xl border-white/90 shadow-[0_8px_24px_rgba(37,99,235,0.06)]';

                  const rankColor = isFirst
                    ? 'text-amber-500 font-black'
                    : isSecond
                    ? 'text-slate-600 font-black'
                    : isThird
                    ? 'text-amber-700 font-black'
                    : 'text-blue-700 font-black';

                  return (
                    <div
                      key={team.id}
                      className="group transition-all duration-200 hover:-translate-y-0.5"
                    >
                      {/* Main Horizontal Strip */}
                      <div
                        onClick={() => team.members && team.members.length > 0 && toggleExpand(team.id)}
                        className={`grid items-center px-6 py-4 rounded-2xl border backdrop-blur-xl cursor-pointer transition-all ${stripBg} hover:shadow-[0_12px_32px_rgba(37,99,235,0.14)] hover:bg-white/95`}
                        style={{
                          gridTemplateColumns: `80px 1.8fr repeat(${eventRounds.length}, 1fr) 1.2fr`
                        }}
                      >
                        {/* RANKING: 01, 02, 03... */}
                        <div className="flex items-center gap-1.5 font-mono text-2xl md:text-3xl font-black">
                          <span className={rankColor}>{formattedRank}</span>
                          {isFirst && <Crown size={18} className="text-amber-500 fill-amber-400 -mt-1 ml-0.5 animate-pulse" />}
                        </div>

                        {/* TEAM: Team Name & Leader */}
                        <div className="text-left pl-2 pr-2">
                          <div className="flex items-center gap-2">
                            <span className="text-lg md:text-xl font-black text-slate-900 tracking-tight group-hover:text-blue-600 transition truncate">
                              {team.teamName}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                            <span className="font-semibold text-blue-600">👑 {team.teamLeader}</span>
                            {team.members && team.members.length > 0 && (
                              <>
                                <span>•</span>
                                <span className="hover:text-blue-700 underline decoration-dotted font-medium">
                                  👥 {team.members.length} members
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* DYNAMIC ROUND SCORES COLUMNS (e.g. 20, 17, 09...) */}
                        {eventRounds.map((roundName, rIdx) => {
                          const roundScore = team.roundScores?.[rIdx] ?? 
                                             team.roundScores?.[String(rIdx)] ?? 
                                             team.roundScores?.[roundName] ?? 
                                             (rIdx === 0 && !team.roundScores ? team.score : 0);

                          return (
                            <div
                              key={rIdx}
                              className="text-center font-mono text-xl md:text-2xl font-black text-slate-800 px-1"
                            >
                              {roundScore}
                            </div>
                          );
                        })}

                        {/* TOTAL POINTS COLUMN (Vibrant Royal-Blue Gradient Pill) */}
                        <div className="text-right pr-2">
                          <span className="inline-block bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white font-mono text-xl md:text-2xl font-black px-4 py-1.5 rounded-xl shadow-[0_4px_12px_rgba(37,99,235,0.25)]">
                            {team.score}
                          </span>
                        </div>
                      </div>

                      {/* Expandable Member Names Box if Clicked */}
                      {isExpanded && team.members && team.members.length > 0 && (
                        <div className="mt-1.5 mx-3 p-4 bg-white/70 backdrop-blur-xl rounded-2xl border border-blue-200/60 text-sm animate-fade-in shadow-[0_4px_16px_rgba(37,99,235,0.06)]">
                          <p className="text-xs font-bold uppercase tracking-wider text-blue-900 mb-2 flex items-center gap-1.5">
                            <Users size={13} className="text-blue-600" />
                            Registered Team Members for {team.teamName}:
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {team.members.map((member, idx) => (
                              <span
                                key={idx}
                                className="bg-white border border-blue-200/80 text-slate-800 text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xs flex items-center gap-1.5"
                              >
                                <span className="w-4 h-4 rounded-full bg-blue-100 text-blue-700 text-[10px] flex items-center justify-center font-bold">
                                  {member.charAt(0).toUpperCase()}
                                </span>
                                {member}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Footer Statistics */}
        <div className="text-center mt-12 pb-8 flex flex-col items-center justify-center">
          {!loading && filteredLeaderboard.length > 0 && (
            <span className="text-xs font-bold text-blue-900/60 uppercase tracking-wider">
              Total Competing Teams: {filteredLeaderboard.length}
            </span>
          )}
        </div>
      </div>
  );

  if (inPortal) {
    return (
      <AdminLayout>
        {renderLeaderboardContent()}
        <style>{`
          @keyframes bounce-gentle {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-4px); }
          }
          .animate-bounce-gentle { animation: bounce-gentle 2.5s ease-in-out infinite; }
          .animate-fade-in { animation: fadeIn 0.2s ease-in-out; }
          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(-4px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      </AdminLayout>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ebf3fe] via-[#f7faff] to-[#dce9fd] text-slate-800 relative overflow-hidden font-sans pb-28 lg:pb-16">
      {/* Public Navigation: Bottom Bar on Mobile & Slider Sidebar on Laptops */}
      <PublicNavigation />

      {/* Floating luminous blurred orbs for White & Blue Glassmorphism */}
      <div className="absolute -top-20 -left-20 w-[550px] h-[550px] bg-blue-300/30 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute top-1/3 -right-20 w-[600px] h-[600px] bg-indigo-300/25 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-20 left-1/3 w-[550px] h-[550px] bg-sky-300/35 rounded-full blur-[130px] pointer-events-none" />

      {renderLeaderboardContent()}

      <style>{`
        @keyframes bounce-gentle {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        .animate-bounce-gentle { animation: bounce-gentle 2.5s ease-in-out infinite; }
        .animate-fade-in { animation: fadeIn 0.2s ease-in-out; }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default Leaderboard;
