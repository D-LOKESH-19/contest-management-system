// src/utils/feedbackCache.js
/**
 * Feedback Questions Cache Manager
 * - 24-hour TTL caching for public student feedback questions
 * - Smart Invalidation: checks lightweight updatedAt timestamp against Firebase
 * - Fetches full questions payload only if admin changed matrix questions or if cache expired
 * - Graceful fallback if localStorage is disabled/full
 */

import { 
  getFeedbackConfig, 
  getFeedbackConfigUpdatedAt, 
  subscribeToFeedbackConfigMeta 
} from '../firebase/realtime.service';

const CACHE_PREFIX = 'myevents_fb_cfg_';
export const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

/**
 * Safely read cache from localStorage
 * @param {string} eventId 
 * @returns {object|null} { data, updatedAt, cachedAt, expiresAt, isExpired }
 */
export const getFeedbackCache = (eventId) => {
  if (!eventId) return null;
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${eventId}`);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.data) return null;

    const now = Date.now();
    const isExpired = now > (parsed.expiresAt || 0);

    return {
      data: parsed.data,
      updatedAt: parsed.updatedAt || null,
      cachedAt: parsed.cachedAt || now,
      expiresAt: parsed.expiresAt || 0,
      isExpired
    };
  } catch (err) {
    console.warn('[FeedbackCache] Unable to read localStorage:', err);
    return null;
  }
};

/**
 * Safely store feedback config in localStorage with 24-hour expiration
 * @param {string} eventId 
 * @param {object} config 
 */
export const setFeedbackCache = (eventId, config) => {
  if (!eventId || !config) return;
  try {
    const now = Date.now();
    const payload = {
      data: config,
      updatedAt: config.updatedAt || new Date().toISOString(),
      cachedAt: now,
      expiresAt: now + CACHE_TTL_MS
    };
    localStorage.setItem(`${CACHE_PREFIX}${eventId}`, JSON.stringify(payload));
  } catch (err) {
    console.warn('[FeedbackCache] Unable to write to localStorage:', err);
  }
};

/**
 * Invalidate/remove cache for an event
 * @param {string} [eventId] If omitted, clears all feedback caches
 */
export const clearFeedbackCache = (eventId) => {
  try {
    if (eventId) {
      localStorage.removeItem(`${CACHE_PREFIX}${eventId}`);
    } else {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(CACHE_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(k => localStorage.removeItem(k));
    }
  } catch (err) {
    console.warn('[FeedbackCache] Error clearing cache:', err);
  }
};

/**
 * Smart load of feedback configuration:
 * 1. Returns cached config immediately if available (< 24 hrs) for instant UI hydration.
 * 2. Compares local updatedAt against remote Firebase updatedAt.
 * 3. Only downloads fresh questions if admin updated them or if 24-hour cache expired.
 * 
 * @param {string} eventId
 * @param {object} [options]
 * @param {boolean} [options.forceRefresh=false] Bypass cache
 * @param {function} [options.onBackgroundUpdate] Callback when remote changes are detected
 * @returns {Promise<{success: boolean, config: object|null, source: 'cache'|'network', error?: string}>}
 */
export const fetchFeedbackConfigWithCache = async (eventId, options = {}) => {
  const { forceRefresh = false, onBackgroundUpdate } = options;
  if (!eventId) return { success: false, config: null };

  const cache = !forceRefresh ? getFeedbackCache(eventId) : null;

  // Case 1: Valid cache exists (< 24 hours)
  if (cache && !cache.isExpired) {
    // Check in background if admin updated matrix questions
    getFeedbackConfigUpdatedAt(eventId)
      .then(async (res) => {
        if (res.success) {
          const remoteUpdatedAt = res.updatedAt;
          // If admin modified the config (different updatedAt)
          if (remoteUpdatedAt && remoteUpdatedAt !== cache.updatedAt) {
            const fresh = await getFeedbackConfig(eventId);
            if (fresh.success && fresh.config) {
              setFeedbackCache(eventId, fresh.config);
              if (typeof onBackgroundUpdate === 'function') {
                onBackgroundUpdate(fresh.config);
              }
            }
          }
        }
      })
      .catch((err) => {
        console.warn('[FeedbackCache] Background validation check failed:', err);
      });

    // Return instant cached data
    return {
      success: true,
      config: cache.data,
      source: 'cache',
      expiresAt: cache.expiresAt
    };
  }

  // Case 2: Cache expired (> 24 hours) or missing, or force refresh requested
  try {
    const result = await getFeedbackConfig(eventId);
    if (result.success && result.config) {
      setFeedbackCache(eventId, result.config);
      return {
        success: true,
        config: result.config,
        source: 'network'
      };
    }

    // Fallback: If network failed but we have an expired cache, use it as fallback
    if (cache && cache.data) {
      return {
        success: true,
        config: cache.data,
        source: 'cache',
        isStaleFallback: true
      };
    }

    return result;
  } catch (error) {
    if (cache && cache.data) {
      return {
        success: true,
        config: cache.data,
        source: 'cache',
        isStaleFallback: true
      };
    }
    return { success: false, error: error.message };
  }
};
