// src/components/EventCard.jsx
import React from 'react';

const EventCard = ({ event, onEdit, onDelete }) => {
  const eventRounds = Array.isArray(event.rounds) && event.rounds.length > 0
    ? event.rounds
    : (event.roundCount ? Array.from({ length: Number(event.roundCount) }, (_, i) => `Round ${i + 1}`) : ['Round 1']);

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-shadow duration-300">
      <div className="bg-gradient-to-r from-blue-500 to-purple-500 p-4 flex justify-between items-center">
        <h3 className="text-xl font-bold text-white truncate">{event.title}</h3>
        <span className="text-xs bg-white/20 text-white px-2 py-0.5 rounded-full font-semibold">
          {eventRounds.length} {eventRounds.length === 1 ? 'Round' : 'Rounds'}
        </span>
      </div>
      <div className="p-4">
        <div className="space-y-2 mb-4">
          <p className="text-gray-600 flex items-center gap-2">
            <span className="text-lg">📅</span>
            <span>{event.date} at {event.time}</span>
          </p>
          <p className="text-gray-600 flex items-center gap-2">
            <span className="text-lg">📍</span>
            <span>{event.venue}</span>
          </p>
          <p className="text-gray-600 flex items-center gap-2">
            <span className="text-lg">💰</span>
            <span>{event.prizePool || 'TBA'}</span>
          </p>

          {/* Rounds preview */}
          <div className="pt-2 border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
              🎯 Rounds ({eventRounds.length}):
            </p>
            <div className="flex flex-wrap gap-1">
              {eventRounds.map((r, idx) => (
                <span key={idx} className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded font-medium border border-blue-200">
                  {r}
                </span>
              ))}
            </div>
          </div>

          <p className="text-gray-700 mt-2 text-sm line-clamp-2">
            {event.description}
          </p>
        </div>
        
        <div className="flex gap-2 mt-4">
          <button
            onClick={() => onEdit(event)}
            className="flex-1 bg-yellow-500 text-white px-3 py-2 rounded-lg hover:bg-yellow-600 transition-colors"
          >
            ✏️ Edit
          </button>
          <button
            onClick={() => onDelete(event.id)}
            className="flex-1 bg-red-500 text-white px-3 py-2 rounded-lg hover:bg-red-600 transition-colors"
          >
            🗑️ Delete
          </button>
        </div>
      </div>
    </div>
  );
};

export default EventCard;
