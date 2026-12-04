// Event status and round link helpers shared by the admin and public event pages

const pad = (n) => String(n).padStart(2, '0');

/**
 * Returns 'upcoming' | 'ongoing' | 'completed'.
 * A manual status set by the admin wins. Otherwise it is derived from date/time:
 * an event is ongoing from its start time until its end time
 * (or until the end of that day if it has no end time).
 */
export const getEventStatus = (event, now = new Date()) => {
  if (['upcoming', 'ongoing', 'completed'].includes(event?.status)) return event.status;
  if (!event?.date) return 'upcoming';

  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  if (event.date > today) return 'upcoming';
  if (event.date < today) return 'completed';

  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  if (event.time && time < event.time) return 'upcoming';
  return event.endTime && time >= event.endTime ? 'completed' : 'ongoing';
};

/**
 * Returns a safe http(s) URL, '' for an empty value, or null if the value is not a usable link.
 * "hackerrank.com/abc" is accepted and gets https:// added.
 */
export const normalizeRoundLink = (value) => {
  const raw = (value || '').trim();
  if (!raw) return '';
  if (/\s/.test(raw)) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    const isWeb = url.protocol === 'http:' || url.protocol === 'https:';
    return isWeb && url.hostname.includes('.') ? url.href : null;
  } catch {
    return null;
  }
};

export const getEventRounds = (event) => {
  if (Array.isArray(event?.rounds) && event.rounds.length > 0) return event.rounds;
  if (Number(event?.roundCount) > 0) {
    return Array.from({ length: Number(event.roundCount) }, (_, i) => `Round ${i + 1}`);
  }
  return ['Round 1'];
};
