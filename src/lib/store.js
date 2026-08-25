// Local-first data layer.
//
// The MVP intentionally keeps every athlete/session record in the browser
// (localStorage) instead of a server database. That's not a shortcut taken
// only because this is a hackathon build — it's the same "offline-first"
// story as the pose scoring itself: a test can be taken and reviewed with
// zero network connection at all. Swapping this module for calls to a real
// Node/Express + Postgres API (see /server for a starter) is the natural
// next step once a deployment needs scores shared *across* devices/coaches
// rather than reviewed on the device that captured them.

const SESSIONS_KEY = "pratibhaai.sessions.v1";

export function listSessions() {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSession(session) {
  const sessions = listSessions();
  const withId = {
    id: session.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: session.createdAt ?? new Date().toISOString(),
    ...session,
  };
  sessions.unshift(withId);
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {
    // storage full or unavailable — degrade silently, session still shows
    // in-memory for this visit via the caller's own state.
  }
  return withId;
}

export function deleteSession(id) {
  const sessions = listSessions().filter((s) => s.id !== id);
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

export function clearSessions() {
  localStorage.removeItem(SESSIONS_KEY);
}
