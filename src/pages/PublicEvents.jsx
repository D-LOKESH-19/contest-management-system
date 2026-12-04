// src/pages/PublicEvents.jsx
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Trophy,
  ExternalLink,
  Lock,
  MessageSquarePlus,
  CalendarDays
} from 'lucide-react';
import PublicNavigation from '../components/PublicNavigation';
import { listenEvents, listenFeedbackOpen } from '../firebase/realtime.service';
import { getEventStatus, getEventRounds, normalizeRoundLink } from '../utils/eventStatus';

const STATUS_STYLES = {
  ongoing: { label: 'Ongoing', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500 animate-pulse' },
  upcoming: { label: 'Upcoming', badge: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-500' },
  completed: { label: 'Completed', badge: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' }
};

const FILTERS = ['all', 'ongoing', 'upcoming', 'completed'];
const STATUS_ORDER = { ongoing: 0, upcoming: 1, completed: 2 };

// Appears and disappears as the admin turns feedback on or off
const FeedbackButton = ({ eventId }) => {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => listenFeedbackOpen(eventId, setEnabled), [eventId]);

  if (!enabled) return null;

  return (
    <Link
      to={`/feedback?event=${eventId}`}
      className="mt-3 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-xs font-extrabold hover:bg-blue-100 transition"
    >
      <MessageSquarePlus size={14} /> Give Feedback
    </Link>
  );
};

const PublicEvents = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [now, setNow] = useState(() => new Date());

  // Live updates: a link pasted by the admin appears without a page reload
  useEffect(() => {
    return listenEvents(
      (liveEvents) => {
        setEvents(liveEvents);
        setError('');
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
  }, []);

  // Re-evaluate statuses while the page stays open
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const withStatus = events.map((event) => ({ ...event, liveStatus: getEventStatus(event, now) }));

  const counts = withStatus.reduce(
    (acc, event) => ({ ...acc, [event.liveStatus]: acc[event.liveStatus] + 1 }),
    { all: withStatus.length, ongoing: 0, upcoming: 0, completed: 0 }
  );

  const visible = withStatus
    .filter((event) => filter === 'all' || event.liveStatus === filter)
    .sort((a, b) => {
      if (a.liveStatus !== b.liveStatus) return STATUS_ORDER[a.liveStatus] - STATUS_ORDER[b.liveStatus];
      const order = `${a.date || ''} ${a.time || ''}`.localeCompare(`${b.date || ''} ${b.time || ''}`);
      return a.liveStatus === 'completed' ? -order : order;
    });

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ebf3fe] via-[#f7faff] to-[#dce9fd] text-slate-800 font-sans pb-28 lg:pb-16">
      <PublicNavigation />

      <div className="lg:ml-64 transition-all duration-300 container mx-auto px-4 md:px-6 pt-6 max-w-5xl">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-tight bg-gradient-to-r from-blue-950 via-blue-800 to-indigo-900 bg-clip-text text-transparent">
            Fest Events
          </h1>
          <p className="text-blue-900/70 text-sm font-semibold mt-1">
            Event details, schedules and round portal links
          </p>
        </div>

        {/* Status filter tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {FILTERS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition-all ${
                filter === key
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-400 shadow-md shadow-blue-500/25'
                  : 'bg-white/80 text-blue-950 border-blue-200/80 hover:bg-white'
              }`}
            >
              {key === 'all' ? 'All' : STATUS_STYLES[key].label} ({counts[key]})
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto" />
          </div>
        ) : error ? (
          <div className="text-center py-16 bg-white/70 rounded-3xl border border-rose-200 text-rose-600 text-sm font-semibold">
            Could not load events: {error}
          </div>
        ) : visible.length === 0 ? (
          <div className="text-center py-16 bg-white/70 rounded-3xl border border-white/90">
            <CalendarDays size={48} className="text-blue-200 mx-auto mb-3" />
            <p className="text-sm font-bold text-blue-950">
              {filter === 'all' ? 'No events yet' : `No ${filter} events right now`}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {visible.map((event) => {
              const style = STATUS_STYLES[event.liveStatus];
              const rounds = getEventRounds(event);

              return (
                <article
                  key={event.id}
                  className="bg-white/80 backdrop-blur-xl border border-white/90 rounded-3xl p-5 sm:p-6 shadow-[0_12px_36px_rgba(37,99,235,0.08)] flex flex-col"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <h2 className="text-xl font-black text-blue-950 break-words min-w-0">{event.title}</h2>
                    <span className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase border ${style.badge}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                      {style.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-semibold text-blue-900/70 mb-3">
                    <span className="flex items-center gap-2"><Calendar size={14} className="text-blue-600" /> {event.date || 'TBA'}</span>
                    <span className="flex items-center gap-2"><Clock size={14} className="text-blue-600" /> {event.time || 'TBA'}{event.endTime ? ` – ${event.endTime}` : ''}</span>
                    <span className="flex items-center gap-2"><MapPin size={14} className="text-rose-500" /> {event.venue || 'TBA'}</span>
                    <span className="flex items-center gap-2"><Trophy size={14} className="text-amber-500" /> Prize: {event.prizePool || 'TBA'}</span>
                  </div>

                  {event.description && (
                    <p className="text-sm text-slate-600 mb-4 whitespace-pre-line break-words">{event.description}</p>
                  )}

                  <div className="mt-auto pt-4 border-t border-blue-100 space-y-2">
                    {rounds.map((round, idx) => {
                      const link = normalizeRoundLink(event.roundLinks?.[idx]);
                      return (
                        <div key={idx} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-blue-100">
                          <span className="text-sm font-bold text-blue-950 break-words min-w-0">
                            <span className="text-blue-600 font-black mr-2">R{idx + 1}</span>
                            {round}
                          </span>
                          {link ? (
                            <a
                              href={link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-extrabold hover:scale-105 transition-all"
                            >
                              Open Portal <ExternalLink size={13} />
                            </a>
                          ) : (
                            <span className="shrink-0 inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                              <Lock size={12} /> Link not shared
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <FeedbackButton eventId={event.id} />
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default PublicEvents;
