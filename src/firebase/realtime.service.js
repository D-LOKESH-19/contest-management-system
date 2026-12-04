// src/firebase/realtime.service.js
import { database, firebaseConfig } from './firebase.init';
import { ref, set, get, push, update, remove, onValue, query, orderByChild } from 'firebase/database';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';

// ============ EVENTS CRUD ============
export const addEvent = async (eventData) => {
  try {
    const eventsRef = ref(database, 'events');
    const newEventRef = push(eventsRef);
    await set(newEventRef, {
      ...eventData,
      id: newEventRef.key,
      createdAt: new Date().toISOString()
    });
    return { success: true, id: newEventRef.key };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const getAllEvents = async () => {
  try {
    const eventsRef = ref(database, 'events');
    const snapshot = await get(eventsRef);
    const events = [];
    snapshot.forEach((child) => {
      events.push({ id: child.key, ...child.val() });
    });
    return { success: true, events };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Live subscription to all events. Returns an unsubscribe function.
export const listenEvents = (callback, onError) => {
  return onValue(
    ref(database, 'events'),
    (snapshot) => {
      const events = [];
      snapshot.forEach((child) => {
        events.push({ id: child.key, ...child.val() });
      });
      callback(events);
    },
    onError
  );
};

export const updateEvent = async (eventId, updatedData) => {
  try {
    const eventRef = ref(database, `events/${eventId}`);
    await update(eventRef, updatedData);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const deleteEvent = async (eventId) => {
  try {
    const eventRef = ref(database, `events/${eventId}`);
    await remove(eventRef);
    
    // Also delete all teams for this event
    const teamsRef = ref(database, 'teams');
    const snapshot = await get(teamsRef);
    snapshot.forEach(async (child) => {
      const team = child.val();
      if (team.eventId === eventId) {
        await remove(ref(database, `teams/${child.key}`));
      }
    });
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// ============ TEAMS CRUD ============
export const addTeam = async (teamData) => {
  try {
    const teamsRef = ref(database, 'teams');
    const newTeamRef = push(teamsRef);
    await set(newTeamRef, {
      ...teamData,
      id: newTeamRef.key,
      createdAt: new Date().toISOString()
    });
    return { success: true, id: newTeamRef.key };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const getTeamsByEvent = async (eventId) => {
  try {
    const teamsRef = ref(database, 'teams');
    const snapshot = await get(teamsRef);
    const teams = [];
    snapshot.forEach((child) => {
      const team = child.val();
      if (team.eventId === eventId) {
        teams.push({ id: child.key, ...team });
      }
    });
    return { success: true, teams };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const getAllTeams = async () => {
  try {
    const teamsRef = ref(database, 'teams');
    const snapshot = await get(teamsRef);
    const teams = [];
    snapshot.forEach((child) => {
      teams.push({ id: child.key, ...child.val() });
    });
    return { success: true, teams };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const updateTeam = async (teamId, updatedData) => {
  try {
    const teamRef = ref(database, `teams/${teamId}`);
    await update(teamRef, updatedData);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const deleteTeam = async (teamId) => {
  try {
    const teamRef = ref(database, `teams/${teamId}`);
    await remove(teamRef);
    
    // Also delete scores for this team
    const scoresRef = ref(database, 'scores');
    const snapshot = await get(scoresRef);
    snapshot.forEach(async (child) => {
      const score = child.val();
      if (score.teamId === teamId) {
        await remove(ref(database, `scores/${child.key}`));
      }
    });
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// ============ SCORES CRUD ============
export const addOrUpdateScore = async (eventId, teamId, score, roundScores = null) => {
  try {
    const scoresRef = ref(database, 'scores');
    const snapshot = await get(scoresRef);
    let existingScoreId = null;
    
    snapshot.forEach((child) => {
      const scoreData = child.val();
      if (scoreData.eventId === eventId && scoreData.teamId === teamId) {
        existingScoreId = child.key;
      }
    });

    const numericScore = Number(score) || 0;
    const payload = {
      score: numericScore,
      updatedAt: new Date().toISOString()
    };
    
    if (roundScores !== null && typeof roundScores === 'object') {
      payload.roundScores = roundScores;
    }
    
    if (existingScoreId) {
      const scoreRef = ref(database, `scores/${existingScoreId}`);
      await update(scoreRef, payload);
    } else {
      const newScoreRef = push(scoresRef);
      await set(newScoreRef, {
        eventId,
        teamId,
        ...payload
      });
    }
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const getScoresByEvent = async (eventId) => {
  try {
    const scoresRef = ref(database, 'scores');
    const snapshot = await get(scoresRef);
    const scores = [];
    snapshot.forEach((child) => {
      const score = child.val();
      if (score.eventId === eventId) {
        scores.push({ id: child.key, ...score });
      }
    });
    return { success: true, scores };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// ============ LEADERBOARD (Real-time) ============
export const getLeaderboardData = (eventId, callback) => {
  const scoresRef = ref(database, 'scores');
  
  return onValue(scoresRef, async (snapshot) => {
    const scores = [];
    snapshot.forEach((child) => {
      const score = child.val();
      if (score.eventId === eventId) {
        scores.push({ id: child.key, ...score });
      }
    });
    
    // Get all teams
    const teamsResult = await getTeamsByEvent(eventId);
    if (teamsResult.success) {
      const leaderboard = teamsResult.teams.map(team => {
        const teamScore = scores.find(s => s.teamId === team.id);
        return {
          ...team,
          score: teamScore ? (Number(teamScore.score) || 0) : 0,
          roundScores: teamScore?.roundScores || {}
        };
      });
      
      leaderboard.sort((a, b) => b.score - a.score);
      const rankedLeaderboard = leaderboard.map((team, index) => ({
        ...team,
        rank: index + 1
      }));
      
      callback(rankedLeaderboard);
    }
  });
};

export const getTeamWithScore = async (teamId, eventId) => {
  try {
    const teamRef = ref(database, `teams/${teamId}`);
    const teamSnapshot = await get(teamRef);
    
    if (!teamSnapshot.exists()) {
      return { success: false, error: "Team not found" };
    }
    
    const team = { id: teamSnapshot.key, ...teamSnapshot.val() };
    
    // Get score
    const scoresRef = ref(database, 'scores');
    const scoresSnapshot = await get(scoresRef);
    let score = 0;
    let roundScores = {};
    
    scoresSnapshot.forEach((child) => {
      const scoreData = child.val();
      if (scoreData.eventId === eventId && scoreData.teamId === teamId) {
        score = Number(scoreData.score) || 0;
        roundScores = scoreData.roundScores || {};
      }
    });
    
    return { success: true, team: { ...team, score, roundScores } };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// ============ EVENT FEEDBACK CONFIG & RESPONSES ============

// Save or update feedback configuration for an event
export const saveFeedbackConfig = async (eventId, config) => {
  try {
    const configRef = ref(database, `feedback_configs/${eventId}`);
    await set(configRef, {
      ...config,
      eventId,
      updatedAt: new Date().toISOString()
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Get only the lightweight timestamp/version of feedback configuration
export const getFeedbackConfigUpdatedAt = async (eventId) => {
  try {
    const updatedAtRef = ref(database, `feedback_configs/${eventId}/updatedAt`);
    const snapshot = await get(updatedAtRef);
    if (snapshot.exists()) {
      return { success: true, updatedAt: snapshot.val() };
    }
    return { success: true, updatedAt: null };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Real-time listener for feedback config metadata (updatedAt)
export const subscribeToFeedbackConfigMeta = (eventId, onMetaUpdate) => {
  if (!eventId) return () => {};
  try {
    const updatedAtRef = ref(database, `feedback_configs/${eventId}/updatedAt`);
    const unsubscribe = onValue(updatedAtRef, (snapshot) => {
      onMetaUpdate(snapshot.val());
    });
    return unsubscribe;
  } catch (error) {
    console.error('Error subscribing to feedback config meta:', error);
    return () => {};
  }
};

// Live flag: true only while the admin has feedback enabled for this event
export const listenFeedbackOpen = (eventId, callback) => {
  return onValue(
    ref(database, `feedback_configs/${eventId}/isOpen`),
    (snapshot) => callback(snapshot.val() === true),
    () => callback(false)
  );
};

// Get feedback configuration for an event
export const getFeedbackConfig = async (eventId) => {
  try {
    const configRef = ref(database, `feedback_configs/${eventId}`);
    const snapshot = await get(configRef);
    if (snapshot.exists()) {
      return { success: true, config: snapshot.val() };
    }
    return { success: true, config: null };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Toggle feedback open/closed status
export const toggleFeedbackStatus = async (eventId, isOpen) => {
  try {
    const configRef = ref(database, `feedback_configs/${eventId}`);
    await update(configRef, { isOpen, updatedAt: new Date().toISOString() });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Submit student feedback response
export const submitFeedbackResponse = async (eventId, responseData) => {
  try {
    const responsesRef = ref(database, `feedback_responses/${eventId}`);
    const newResponseRef = push(responsesRef);
    const dataToSave = {
      ...responseData,
      id: newResponseRef.key,
      eventId,
      submittedAt: new Date().toISOString()
    };
    await set(newResponseRef, dataToSave);
    return { success: true, id: newResponseRef.key };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Get all feedback responses for an event
export const getFeedbackResponses = async (eventId) => {
  try {
    const responsesRef = ref(database, `feedback_responses/${eventId}`);
    const snapshot = await get(responsesRef);
    const responses = [];
    if (snapshot.exists()) {
      snapshot.forEach((child) => {
        responses.push({ id: child.key, ...child.val() });
      });
    }
    return { success: true, responses };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Real-time listener for feedback responses
export const listenFeedbackResponses = (eventId, callback) => {
  const responsesRef = ref(database, `feedback_responses/${eventId}`);
  return onValue(responsesRef, (snapshot) => {
    const responses = [];
    if (snapshot.exists()) {
      snapshot.forEach((child) => {
        responses.push({ id: child.key, ...child.val() });
      });
    }
    callback(responses);
  });
};

// Check if student already submitted (by USN)
export const checkUSNSubmission = async (eventId, usn) => {
  try {
    const responsesRef = ref(database, `feedback_responses/${eventId}`);
    const snapshot = await get(responsesRef);
    if (!snapshot.exists()) return { submitted: false };
    
    let submitted = false;
    const cleanUsn = (usn || '').trim().toLowerCase();
    snapshot.forEach((child) => {
      const resp = child.val();
      if ((resp.usn || '').trim().toLowerCase() === cleanUsn) {
        submitted = true;
      }
    });
    return { submitted };
  } catch (error) {
    return { submitted: false, error: error.message };
  }
};

// ============ ATTENDANCE CRUD ============

// Save or update team attendance
export const saveTeamAttendance = async (eventId, teamId, attendanceData) => {
  try {
    const attendanceRef = ref(database, `attendance/${eventId}/${teamId}`);
    const dataToSave = {
      ...attendanceData,
      eventId,
      teamId,
      updatedAt: new Date().toISOString()
    };
    await update(attendanceRef, dataToSave);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Get all attendance records for an event
export const getEventAttendance = async (eventId) => {
  try {
    const attendanceRef = ref(database, `attendance/${eventId}`);
    const snapshot = await get(attendanceRef);
    if (snapshot.exists()) {
      return { success: true, attendance: snapshot.val() };
    }
    return { success: true, attendance: {} };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Real-time listener for event attendance
export const subscribeToEventAttendance = (eventId, callback) => {
  if (!eventId) return () => {};
  try {
    const attendanceRef = ref(database, `attendance/${eventId}`);
    return onValue(attendanceRef, (snapshot) => {
      const data = snapshot.exists() ? snapshot.val() : {};
      callback(data);
    });
  } catch (error) {
    console.error('Error subscribing to attendance:', error);
    return () => {};
  }
};

// Update individual participant attendance
export const saveParticipantAttendance = async (eventId, teamId, participantKey, isPresent, markedBy) => {
  try {
    const participantRef = ref(database, `attendance/${eventId}/${teamId}/participants/${participantKey}`);
    await set(participantRef, {
      present: isPresent,
      markedAt: new Date().toISOString(),
      markedBy: markedBy || 'Organizer'
    });
    // Also touch team's updatedAt
    await update(ref(database, `attendance/${eventId}/${teamId}`), {
      updatedAt: new Date().toISOString(),
      markedBy: markedBy || 'Organizer'
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Mark all participants for a team
export const markAllTeamParticipants = async (eventId, teamId, participantsObj, isPresent, markedBy) => {
  try {
    const participantsRef = ref(database, `attendance/${eventId}/${teamId}/participants`);
    const now = new Date().toISOString();
    const updatedParticipants = {};
    Object.keys(participantsObj).forEach((nameKey) => {
      updatedParticipants[nameKey] = {
        name: participantsObj[nameKey].name || nameKey,
        isLeader: !!participantsObj[nameKey].isLeader,
        present: isPresent,
        markedAt: now,
        markedBy: markedBy || 'Organizer'
      };
    });
    await set(participantsRef, updatedParticipants);
    await update(ref(database, `attendance/${eventId}/${teamId}`), {
      teamPresent: isPresent,
      updatedAt: now,
      markedBy: markedBy || 'Organizer'
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// ============ COORDINATOR ACCOUNTS CRUD ============

// Create a new coordinator account without logging out the current admin
export const createCoordinatorAccount = async ({ email, password, name, adminEmail }) => {
  try {
    const apps = getApps();
    const secondaryApp = apps.find(app => app.name === 'SecondaryAuth') || initializeApp(firebaseConfig, 'SecondaryAuth');
    const secondaryAuth = getAuth(secondaryApp);

    // Create Firebase Auth user in secondary app context
    const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
    const user = userCredential.user;

    // Sign out from the secondary app instance immediately so it doesn't hold auth state
    await signOut(secondaryAuth);

    // Store user profile in Realtime Database under `users/${uid}`
    const userRef = ref(database, `users/${user.uid}`);
    const userData = {
      uid: user.uid,
      email: email.trim().toLowerCase(),
      name: name.trim(),
      role: 'attendance_coordinator',
      status: 'active',
      defaultPassword: password,
      createdAt: new Date().toISOString(),
      createdBy: adminEmail || 'admin'
    };
    await set(userRef, userData);

    return { success: true, user: userData };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Get all coordinators
export const getAllCoordinators = async () => {
  try {
    const usersRef = ref(database, 'users');
    const snapshot = await get(usersRef);
    const coordinators = [];
    if (snapshot.exists()) {
      snapshot.forEach((child) => {
        const val = child.val();
        if (val.role === 'attendance_coordinator') {
          coordinators.push({ uid: child.key, ...val });
        }
      });
    }
    return { success: true, coordinators };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Update coordinator status (active / suspended)
export const updateCoordinatorStatus = async (uid, status) => {
  try {
    const userRef = ref(database, `users/${uid}`);
    await update(userRef, { 
      status, 
      updatedAt: new Date().toISOString() 
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Delete coordinator record
export const deleteCoordinatorAccount = async (uid) => {
  try {
    const userRef = ref(database, `users/${uid}`);
    await remove(userRef);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Get user profile (role, status, etc.)
export const getUserProfile = async (uid) => {
  try {
    const userRef = ref(database, `users/${uid}`);
    const snapshot = await get(userRef);
    if (snapshot.exists()) {
      return { success: true, profile: snapshot.val() };
    }
    // Default fallback: if no record exists, user is main admin
    return { 
      success: true, 
      profile: { uid, role: 'admin', status: 'active' } 
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
};
