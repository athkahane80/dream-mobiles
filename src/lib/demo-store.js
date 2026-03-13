import { DEMO_CREDENTIALS, createDemoState } from "@/lib/demo-data";

const STORAGE_KEY = "dream-mobiles-demo-store-v1";
const SESSION_KEY = "dream-mobiles-demo-session-v1";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function readDemoState() {
  if (typeof window === "undefined") {
    return createDemoState();
  }

  const fallback = createDemoState();

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback));
      return fallback;
    }

    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export function writeDemoState(nextState) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  }

  return clone(nextState);
}

export function readDemoSession() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeDemoSession(session) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  return session;
}

export function clearDemoSession() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(SESSION_KEY);
  }
}

export { DEMO_CREDENTIALS };
