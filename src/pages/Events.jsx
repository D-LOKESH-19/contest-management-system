// src/pages/Events.jsx
import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import AdminLayout from '../components/AdminLayout';
import ConfirmModal from '../components/ConfirmModal';
import { EventCardSkeleton } from '../components/Skeletons';
import { getAllEvents, addEvent, updateEvent, deleteEvent } from '../firebase/realtime.service';
import { 
  Calendar, 
  MapPin, 
  Trophy, 
  Plus, 
  Edit2, 
  Trash2, 
  Save, 
  Target, 
  Layers, 
  X,
  Sparkles
} from 'lucide-react';
import { normalizeRoundLink } from '../utils/eventStatus';

const Events = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    endTime: '',
    venue: '',
    prizePool: '',
    roundCount: 3,
    rounds: ['Round 1', 'Round 2', 'Round 3'],
    roundLinks: ['', '', ''],
    status: 'auto'
  });

  // Modal State for deleting events
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    eventId: null,
    eventTitle: '',
    isDeleting: false
  });

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    const result = await getAllEvents();
    if (result.success) {
      setEvents(result.events);
    } else {
      toast.error('Failed to load events: ' + (result.error || ''));
    }
    setLoading(false);
  };

  const handleRoundCountChange = (count) => {
    const num = Math.max(1, Math.min(10, parseInt(count, 10) || 1));
    const currentRounds = [...formData.rounds];
    const newRounds = [];

    for (let i = 0; i < num; i++) {
      if (currentRounds[i]) {
        newRounds.push(currentRounds[i]);
      } else {
        newRounds.push(`Round ${i + 1}`);
      }
    }

    setFormData({
      ...formData,
      roundCount: num,
      rounds: newRounds,
      roundLinks: newRounds.map((_, i) => formData.roundLinks[i] || '')
    });
  };

  const handleRoundNameChange = (index, value) => {
    const updated = [...formData.rounds];
    updated[index] = value;
    setFormData({ ...formData, rounds: updated });
  };

  const handleRoundLinkChange = (index, value) => {
    const updated = formData.rounds.map((_, i) => formData.roundLinks[i] || '');
    updated[index] = value;
    setFormData({ ...formData, roundLinks: updated });
  };

  const handleAddRound = () => {
    if (formData.rounds.length >= 10) return;
    const nextIndex = formData.rounds.length + 1;
    const updated = [...formData.rounds, `Round ${nextIndex}`];
    setFormData({
      ...formData,
      roundCount: updated.length,
      rounds: updated,
      roundLinks: updated.map((_, i) => formData.roundLinks[i] || '')
    });
  };

  const handleRemoveRound = (index) => {
    if (formData.rounds.length <= 1) return;
    const updated = formData.rounds.filter((_, i) => i !== index);
    setFormData({
      ...formData,
      roundCount: updated.length,
      rounds: updated,
      roundLinks: formData.rounds.map((_, i) => formData.roundLinks[i] || '').filter((_, i) => i !== index)
    });
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      date: '',
      time: '',
      endTime: '',
      venue: '',
      prizePool: '',
      roundCount: 3,
      rounds: ['Round 1', 'Round 2', 'Round 3'],
      roundLinks: ['', '', ''],
      status: 'auto'
    });
    setEditingEvent(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.endTime && formData.endTime <= formData.time) {
      toast.error('End time must be after the start time');
      return;
    }
    const cleanLinks = formData.rounds.map((_, i) => normalizeRoundLink(formData.roundLinks[i]));
    const badIndex = cleanLinks.indexOf(null);
    if (badIndex !== -1) {
      toast.error(`Round ${badIndex + 1} link is not a valid web address`);
      return;
    }
    setIsSubmitting(true);
    const cleanRounds = formData.rounds.map((r, i) => (r && r.trim()) ? r.trim() : `Round ${i + 1}`);
    const eventPayload = {
      ...formData,
      roundCount: cleanRounds.length,
      rounds: cleanRounds,
      roundLinks: cleanLinks
    };

    let result;
    if (editingEvent) {
      result = await updateEvent(editingEvent.id, eventPayload);
    } else {
      result = await addEvent(eventPayload);
    }
    
    setIsSubmitting(false);
    if (result.success) {
      toast.success(editingEvent ? 'Event & custom rounds updated!' : 'Event created successfully!');
      fetchEvents();
      resetForm();
    } else {
      toast.error('Error saving event: ' + (result.error || 'Unknown error'));
    }
  };

  const handleEdit = (event) => {
    setEditingEvent(event);
    let loadedRounds = ['Round 1', 'Round 2', 'Round 3'];
    if (Array.isArray(event.rounds) && event.rounds.length > 0) {
      loadedRounds = event.rounds;
    } else if (event.roundCount && Number(event.roundCount) > 0) {
      loadedRounds = Array.from({ length: Number(event.roundCount) }, (_, i) => `Round ${i + 1}`);
    }

    setFormData({
      title: event.title || '',
      description: event.description || '',
      date: event.date || '',
      time: event.time || '',
      endTime: event.endTime || '',
      venue: event.venue || '',
      prizePool: event.prizePool || '',
      roundCount: loadedRounds.length,
      rounds: loadedRounds,
      roundLinks: loadedRounds.map((_, i) => event.roundLinks?.[i] || ''),
      status: event.status || 'auto'
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Open custom modal instead of window.confirm
  const openDeleteModal = (event) => {
    setDeleteModal({
      isOpen: true,
      eventId: event.id,
      eventTitle: event.title,
      isDeleting: false
    });
  };

  const confirmDelete = async () => {
    if (!deleteModal.eventId) return;
    setDeleteModal((prev) => ({ ...prev, isDeleting: true }));

    const result = await deleteEvent(deleteModal.eventId);
    if (result.success) {
      toast.success(`Event "${deleteModal.eventTitle}" deleted successfully`);
      fetchEvents();
    } else {
      toast.error(`Error deleting event: ${result.error || ''}`);
    }

    setDeleteModal({
      isOpen: false,
      eventId: null,
      eventTitle: '',
      isDeleting: false
    });
  };

  return (
    <AdminLayout>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Manage Events</h1>
          <p className="text-gray-600">Create, customize rounds, and organize your fest events</p>
        </div>
        <button
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setEditingEvent(null);
              setFormData({
                title: '',
                description: '',
                date: '',
                time: '',
                endTime: '',
                venue: '',
                prizePool: '',
                roundCount: 3,
                rounds: ['Round 1', 'Round 2', 'Round 3'],
                roundLinks: ['', '', ''],
                status: 'auto'
              });
              setShowForm(true);
            }
          }}
          className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl hover:shadow-lg transition-all flex items-center gap-2 font-medium"
        >
          {showForm ? <X size={20} /> : <Plus size={20} />}
          {showForm ? 'Cancel' : 'Add New Event'}
        </button>
      </div>

      {/* Create / Edit Form */}
      {showForm && (
        <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8 mb-8 border border-gray-100 animate-fade-in">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Sparkles size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800">
                {editingEvent ? 'Edit Event & Rounds' : 'Create New Event'}
              </h2>
              <p className="text-gray-500 text-sm">
                Define basic info and custom rounds for round-by-round score tracking
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Event Title */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Event Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Code Battle, Hackathon, Quiz Bowl"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
              </div>

              {/* Venue */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Venue / Location *</label>
                <input
                  type="text"
                  placeholder="e.g. Main Auditorium, Lab 3, Hall B"
                  required
                  value={formData.venue}
                  onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
              </div>

              {/* Date */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Date *</label>
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
              </div>

              {/* Time */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Start Time *</label>
                <input
                  type="time"
                  required
                  value={formData.time}
                  onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
              </div>

              {/* End Time */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">End Time</label>
                <input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
                <p className="text-xs text-gray-500 mt-1">The event shows as Completed after this time.</p>
              </div>

              {/* Prize Pool */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Prize Pool</label>
                <input
                  type="text"
                  placeholder="e.g. ₹25,000 or Trophies & Certificates"
                  value={formData.prizePool}
                  onChange={(e) => setFormData({ ...formData, prizePool: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Event Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                >
                  <option value="auto">Automatic (from date & time)</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              {/* Number of Rounds */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Number of Rounds
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.roundCount}
                    onChange={(e) => handleRoundCountChange(e.target.value)}
                    className="w-24 border border-gray-300 rounded-xl px-4 py-3 text-center font-bold text-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[1, 2, 3, 4, 5].map((preset) => (
                      <button
                        type="button"
                        key={preset}
                        onClick={() => handleRoundCountChange(preset)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                          formData.roundCount === preset
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {preset} {preset === 1 ? 'Round' : 'Rounds'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Custom Rounds Configuration Section */}
            <div className="bg-gradient-to-br from-blue-50/50 via-indigo-50/30 to-purple-50/50 border border-blue-100 rounded-2xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <Target className="text-blue-600" size={20} />
                  <div>
                    <h3 className="font-bold text-gray-800 text-base">Custom Rounds Details</h3>
                    <p className="text-xs text-gray-500">
                      Customize names for each round (e.g. "Prelims", "Coding Challenge", "Grand Finale").
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAddRound}
                  disabled={formData.rounds.length >= 10}
                  className="self-start sm:self-auto text-xs bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1 shadow-sm transition disabled:opacity-50"
                >
                  <Plus size={14} /> Add Another Round
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {formData.rounds.map((roundName, index) => (
                  <div
                    key={index}
                    className="bg-white rounded-xl p-3.5 border border-blue-100/80 shadow-sm hover:shadow transition flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md flex items-center gap-1">
                        <Layers size={12} /> Round {index + 1}
                      </span>
                      {formData.rounds.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRound(index)}
                          className="text-gray-400 hover:text-red-500 p-1 rounded-md transition"
                          title="Remove this round"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      placeholder={`Round ${index + 1} Name`}
                      value={roundName}
                      onChange={(e) => handleRoundNameChange(index, e.target.value)}
                      className="border border-gray-200 rounded-lg px-3 py-2 text-sm font-medium text-gray-800 focus:outline-none focus:border-blue-500 transition"
                    />
                    <input
                      type="text"
                      inputMode="url"
                      placeholder="Portal link (e.g. HackerRank URL)"
                      aria-label={`Round ${index + 1} portal link`}
                      value={formData.roundLinks[index] || ''}
                      onChange={(e) => handleRoundLinkChange(index, e.target.value)}
                      className="border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 focus:outline-none focus:border-blue-500 transition"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
              <textarea
                placeholder="Provide a brief summary, rules, or instructions for this event..."
                rows="3"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
            </div>

            {/* Form Action Buttons */}
            <div className="flex items-center gap-4 pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-8 py-3.5 rounded-xl hover:shadow-lg transition-all flex items-center gap-2 font-semibold disabled:opacity-50"
              >
                <Save size={20} />
                {isSubmitting ? 'Saving...' : (editingEvent ? 'Update Event & Rounds' : 'Save Event')}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-6 py-3.5 rounded-xl border border-gray-300 text-gray-600 hover:bg-gray-50 transition font-medium"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Events Display: Skeleton UI when loading, or Events Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <EventCardSkeleton key={i} />
          ))}
        </div>
      ) : events.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => {
            const eventRounds = Array.isArray(event.rounds) && event.rounds.length > 0
              ? event.rounds
              : (event.roundCount 
                  ? Array.from({ length: Number(event.roundCount) }, (_, i) => `Round ${i + 1}`)
                  : ['Round 1']);

            return (
              <div
                key={event.id}
                className="bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col border border-gray-100"
              >
                {/* Event Header */}
                <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-5 text-white">
                  <div className="flex justify-between items-start gap-2">
                    <h3 className="text-xl font-bold leading-tight">{event.title}</h3>
                    <span className="shrink-0 bg-white/20 backdrop-blur-sm text-white px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                      <Target size={12} /> {eventRounds.length} {eventRounds.length === 1 ? 'Round' : 'Rounds'}
                    </span>
                  </div>
                </div>

                {/* Event Body */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div className="space-y-3 mb-4">
                    <p className="flex items-center gap-2 text-gray-600 text-sm">
                      <Calendar size={16} className="text-blue-500 shrink-0" />
                      <span>{event.date} at {event.time}</span>
                    </p>
                    <p className="flex items-center gap-2 text-gray-600 text-sm">
                      <MapPin size={16} className="text-red-500 shrink-0" />
                      <span className="truncate">{event.venue}</span>
                    </p>
                    <p className="flex items-center gap-2 text-gray-600 text-sm">
                      <Trophy size={16} className="text-yellow-500 shrink-0" />
                      <span>Prize: {event.prizePool || 'TBA'}</span>
                    </p>
                    
                    {/* Event Rounds Pills */}
                    <div className="pt-2 border-t border-gray-100">
                      <p className="text-xs font-semibold uppercase text-gray-400 tracking-wider mb-2 flex items-center gap-1">
                        <Layers size={13} className="text-indigo-500" /> Event Rounds ({eventRounds.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {eventRounds.map((round, rIdx) => (
                          <span
                            key={rIdx}
                            className="px-2.5 py-1 bg-blue-50/80 border border-blue-200/60 text-blue-700 text-xs font-medium rounded-lg"
                          >
                            {round}
                          </span>
                        ))}
                      </div>
                    </div>

                    {event.description && (
                      <p className="text-gray-600 text-sm line-clamp-3 pt-2">
                        {event.description}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-4 border-t border-gray-100">
                    <button
                      onClick={() => handleEdit(event)}
                      className="flex-1 bg-amber-500 text-white px-4 py-2.5 rounded-xl hover:bg-amber-600 transition flex items-center justify-center gap-1.5 font-medium text-sm shadow-sm"
                    >
                      <Edit2 size={15} /> Edit Rounds & Info
                    </button>
                    <button
                      onClick={() => openDeleteModal(event)}
                      className="bg-red-50 hover:bg-red-500 text-red-600 hover:text-white px-3.5 py-2.5 rounded-xl transition flex items-center justify-center font-medium text-sm border border-red-200"
                      title="Delete event"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-2xl shadow-md border border-gray-100">
          <Calendar size={56} className="text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-gray-700 mb-1">No events created yet</h3>
          <p className="text-gray-500 text-sm mb-4">Click "Add New Event" to set up your fest events and custom rounds.</p>
        </div>
      )}

      {/* Confirmation Modal for Event Deletion */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, eventId: null, eventTitle: '', isDeleting: false })}
        onConfirm={confirmDelete}
        loading={deleteModal.isDeleting}
        title="Delete Event?"
        message={
          <>
            Are you sure you want to delete <strong className="text-gray-900 font-bold">{deleteModal.eventTitle}</strong>?
            <br />
            <span className="text-red-500 font-medium mt-1 inline-block">
              ⚠️ Warning: This will permanently remove all teams and scores associated with this event.
            </span>
          </>
        }
        confirmText="Yes, Delete Event"
        cancelText="Cancel"
        type="danger"
      />
    </AdminLayout>
  );
};

export default Events;
