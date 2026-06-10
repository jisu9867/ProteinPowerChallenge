// Shared game session state stored in sessionStorage.

export type JobRole = "의사" | "약사" | "간호사" | "영양사" | "기타";

export type GameSession = {
  managerName: string;
  hospital: string;
  jobRole: JobRole;
  realName: string;
  nickname: string;
  // Backward-compat alias used by other pages
  name: string;
  startedAt: number;
  stage1Score: number;
  stage1Attempts: number;
  stage2Score: number;
  stage2Popped: number;
  stage3Score: number;
  stage3Cleared: boolean;
};

const KEY = "intense-care-session";

export function getSession(): GameSession | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as GameSession;
  } catch {
    return null;
  }
}

export function setSession(session: GameSession) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(KEY, JSON.stringify(session));
}

export function updateSession(patch: Partial<GameSession>) {
  const cur = getSession();
  if (!cur) return;
  setSession({ ...cur, ...patch });
}

export function clearSession() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(KEY);
  sessionStorage.removeItem("icc_saved_id");
}

export function startSession(input: {
  managerName: string;
  hospital: string;
  jobRole: JobRole;
  realName: string;
  nickname: string;
}) {
  const s: GameSession = {
    ...input,
    name: input.nickname || input.realName,
    startedAt: Date.now(),
    stage1Score: 0,
    stage1Attempts: 0,
    stage2Score: 0,
    stage2Popped: 0,
    stage3Score: 0,
    stage3Cleared: false,
  };
  setSession(s);
  return s;
}
