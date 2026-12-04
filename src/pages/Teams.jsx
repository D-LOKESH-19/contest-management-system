// src/pages/Teams.jsx
import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import AdminLayout from '../components/AdminLayout';
import ConfirmModal from '../components/ConfirmModal';
import { TeamCardSkeleton } from '../components/Skeletons';
import { getAllEvents, getTeamsByEvent, addTeam, updateTeam, deleteTeam } from '../firebase/realtime.service';
import { Users, Calendar, MapPin, Plus, Edit2, Trash2, Save, UserPlus, UserMinus, X, Search } from 'lucide-react';

const Teams = () => {
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState('');
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    teamName: '',
    teamLeader: '',
    members: ['']
  });

  // Modal State for deleting teams
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    teamId: null,
    teamName: '',
    isDeleting: false
  });

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (selectedEvent) {
      fetchTeams();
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

  const fetchTeams = async () => {
    setLoading(true);
    const result = await getTeamsByEvent(selectedEvent);
    if (result.success) {
      setTeams(result.teams);
    } else {
      toast.error('Failed to load teams: ' + (result.error || ''));
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    const teamData = {
      ...formData,
      eventId: selectedEvent,
      members: formData.members.filter(m => m.trim() !== '')
    };
    
    let result;
    if (editingTeam) {
      result = await updateTeam(editingTeam.id, teamData);
    } else {
      result = await addTeam(teamData);
    }
    
    setIsSubmitting(false);
    if (result.success) {
      toast.success(editingTeam ? `Team "${formData.teamName}" updated!` : `Team "${formData.teamName}" added!`);
      fetchTeams();
      setShowForm(false);
      setEditingTeam(null);
      setFormData({ teamName: '', teamLeader: '', members: [''] });
    } else {
      toast.error('Error saving team: ' + (result.error || ''));
    }
  };

  const handleEdit = (team) => {
    setEditingTeam(team);
    setFormData({
      teamName: team.teamName,
      teamLeader: team.teamLeader,
      members: team.members && team.members.length > 0 ? team.members : ['']
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDeleteModal = (team) => {
    setDeleteModal({
      isOpen: true,
      teamId: team.id,
      teamName: team.teamName,
      isDeleting: false
    });
  };

  const confirmDelete = async () => {
    if (!deleteModal.teamId) return;
    setDeleteModal((prev) => ({ ...prev, isDeleting: true }));

    const result = await deleteTeam(deleteModal.teamId);
    if (result.success) {
      toast.success(`Team "${deleteModal.teamName}" removed successfully`);
      fetchTeams();
    } else {
      toast.error(`Error deleting team: ${result.error || ''}`);
    }

    setDeleteModal({
      isOpen: false,
      teamId: null,
      teamName: '',
      isDeleting: false
    });
  };

  const addMemberField = () => {
    setFormData({
      ...formData,
      members: [...formData.members, '']
    });
  };

  const removeMemberField = (index) => {
    const newMembers = formData.members.filter((_, i) => i !== index);
    setFormData({
      ...formData,
      members: newMembers.length ? newMembers : ['']
    });
  };

  const updateMember = (index, value) => {
    const newMembers = [...formData.members];
    newMembers[index] = value;
    setFormData({
      ...formData,
      members: newMembers
    });
  };

  const selectedEventData = events.find(e => e.id === selectedEvent);

  // Match on team name, leader or any member
  const searchQuery = searchTerm.trim().toLowerCase();
  const filteredTeams = teams.filter((team) =>
    [team.teamName, team.teamLeader, ...(team.members || [])]
      .some((value) => String(value || '').toLowerCase().includes(searchQuery))
  );

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Manage Teams</h1>
          <p className="text-gray-600">Register and manage teams for each event</p>
        </div>
        <button
          onClick={() => {
            setEditingTeam(null);
            setFormData({ teamName: '', teamLeader: '', members: [''] });
            setShowForm(!showForm);
          }}
          className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-3 rounded-xl hover:shadow-lg transition-all flex items-center gap-2 font-medium"
        >
          {showForm ? <X size={20} /> : <Plus size={20} />}
          {showForm ? 'Cancel' : 'Add Team'}
        </button>
      </div>

      {/* Event Selector */}
      <div className="bg-white rounded-2xl shadow-md p-6 mb-8 border border-gray-100">
        <div className="flex items-center gap-3 mb-4">
          <Calendar size={24} className="text-blue-600" />
          <label className="text-gray-700 font-semibold text-lg">Select Event</label>
        </div>
        <select
          value={selectedEvent}
          onChange={(e) => {
            setSelectedEvent(e.target.value);
            setSearchTerm('');
          }}
          className="w-full md:w-96 border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-800 font-medium focus:outline-none focus:border-blue-500 transition"
        >
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.title} ({event.date})
            </option>
          ))}
        </select>
        {selectedEventData && (
          <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-500">
            <span className="flex items-center gap-1"><Calendar size={14} /> {selectedEventData.date}</span>
            <span className="flex items-center gap-1"><MapPin size={14} /> {selectedEventData.venue}</span>
            <span className="flex items-center gap-1"><Users size={14} /> {teams.length} Teams Registered</span>
          </div>
        )}
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8 border border-gray-100 animate-fade-in">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">
            {editingTeam ? 'Edit Team' : 'Add New Team'}
          </h2>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-gray-700 font-semibold mb-2">Team Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Code Wizards, Cyber Titans"
                  required
                  value={formData.teamName}
                  onChange={(e) => setFormData({ ...formData, teamName: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-gray-700 font-semibold mb-2">Team Leader *</label>
                <input
                  type="text"
                  placeholder="Leader Full Name"
                  required
                  value={formData.teamLeader}
                  onChange={(e) => setFormData({ ...formData, teamLeader: e.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Team Members */}
            <div className="mb-6">
              <label className="block text-gray-700 font-semibold mb-2">Team Members</label>
              <div className="space-y-3">
                {formData.members.map((member, index) => (
                  <div key={index} className="flex gap-2">
                    <input
                      type="text"
                      placeholder={`Member ${index + 1} Name`}
                      value={member}
                      onChange={(e) => updateMember(index, e.target.value)}
                      className="flex-1 border border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    {formData.members.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMemberField(index)}
                        className="bg-red-500 text-white px-4 py-3 rounded-xl hover:bg-red-600 transition flex items-center gap-2"
                      >
                        <UserMinus size={18} />
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={addMemberField}
                className="mt-3 text-blue-600 hover:text-blue-700 transition flex items-center gap-2 font-medium"
              >
                <UserPlus size={18} />
                Add Another Member
              </button>
            </div>
            
            <div className="flex gap-3 mt-8">
              <button 
                type="submit" 
                disabled={isSubmitting}
                className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-8 py-3 rounded-xl hover:shadow-lg transition-all flex items-center gap-2 font-semibold disabled:opacity-50"
              >
                <Save size={18} />
                {isSubmitting ? 'Saving...' : (editingTeam ? 'Update Team' : 'Save Team')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingTeam(null);
                }}
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-8 py-3 rounded-xl transition font-medium"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search Bar */}
      {teams.length > 0 && (
        <div className="mb-6">
          <div className="relative w-full md:w-96">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search team, leader or member..."
              aria-label="Search teams"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded-xl pl-11 pr-11 py-3 text-gray-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                aria-label="Clear search"
              >
                <X size={18} />
              </button>
            )}
          </div>
          {searchQuery && (
            <p className="text-xs text-gray-500 mt-2">
              Showing {filteredTeams.length} of {teams.length} teams
            </p>
          )}
        </div>
      )}

      {/* Teams Grid: Skeleton UI or Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <TeamCardSkeleton key={i} />
          ))}
        </div>
      ) : filteredTeams.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTeams.map((team) => (
            <div key={team.id} className="bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 border border-gray-100">
              <div className="bg-gradient-to-r from-purple-500 to-indigo-600 p-4 text-white">
                <h3 className="text-xl font-bold">{team.teamName}</h3>
              </div>
              <div className="p-5">
                <div className="space-y-2 mb-4">
                  <p className="flex items-center gap-2 text-gray-600">
                    <Users size={16} className="text-blue-500" /> Leader: <strong>{team.teamLeader}</strong>
                  </p>
                  <p className="flex items-center gap-2 text-gray-600">
                    <Users size={16} className="text-purple-500" /> Members: {team.members?.length || 0}
                  </p>
                </div>
                
                {/* Show members preview */}
                {team.members && team.members.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs uppercase font-semibold text-gray-400 mb-2">Team Members:</p>
                    <div className="flex flex-wrap gap-1">
                      {team.members.slice(0, 3).map((member, idx) => (
                        <span key={idx} className="text-xs bg-gray-100 text-gray-700 px-2.5 py-1 rounded-lg">
                          {member}
                        </span>
                      ))}
                      {team.members.length > 3 && (
                        <span className="text-xs bg-gray-100 text-gray-700 px-2.5 py-1 rounded-lg">
                          +{team.members.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                )}
                
                <div className="flex gap-2 pt-2 border-t border-gray-100">
                  <button 
                    onClick={() => handleEdit(team)} 
                    className="flex-1 bg-yellow-500 text-white px-4 py-2 rounded-xl hover:bg-yellow-600 transition flex items-center justify-center gap-2 text-sm font-medium"
                  >
                    <Edit2 size={16} /> Edit
                  </button>
                  <button 
                    onClick={() => openDeleteModal(team)} 
                    className="flex-1 bg-red-50 hover:bg-red-500 text-red-600 hover:text-white border border-red-200 px-4 py-2 rounded-xl transition flex items-center justify-center gap-2 text-sm font-medium"
                  >
                    <Trash2 size={16} /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : teams.length > 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl shadow-md border border-gray-100">
          <Search size={48} className="text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-gray-700 mb-1">No teams match your search</h3>
          <p className="text-gray-500 text-sm">Try a different team, leader or member name.</p>
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-2xl shadow-md border border-gray-100">
          <Users size={64} className="text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-gray-700 mb-1">No teams found for this event</h3>
          <p className="text-gray-500 text-sm">Click "Add Team" to register teams.</p>
        </div>
      )}

      {/* Confirmation Modal for Team Deletion */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, teamId: null, teamName: '', isDeleting: false })}
        onConfirm={confirmDelete}
        loading={deleteModal.isDeleting}
        title="Delete Team?"
        message={
          <>
            Are you sure you want to delete <strong className="text-gray-900 font-bold">{deleteModal.teamName}</strong>?
            <br />
            <span className="text-red-500 font-medium mt-1 inline-block">
              All scores recorded for this team will also be permanently removed.
            </span>
          </>
        }
        confirmText="Yes, Delete Team"
        cancelText="Cancel"
        type="danger"
      />
    </AdminLayout>
  );
};

export default Teams;
