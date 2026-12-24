import { ApiError, send } from "../api";

/** Sign-offs made without signal wait here, on the phone, until the server has them. */
const KEY = "decm-signoffs";
export type SignOff = { jobId: number; reference: string; body: object };

export const pending = (): SignOff[] => {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
};
const save = (list: SignOff[]) => localStorage.setItem(KEY, JSON.stringify(list));

/** Returns "sent" or "saved". Throws when the server refuses the sign-off or the phone has no room for it. */
export async function submitSignOff(item: SignOff): Promise<"sent" | "saved"> {
  try {
    await send(`/jobs/${item.jobId}/sign-off`, item.body);
    return "sent";
  } catch (e) {
    if (!(e instanceof ApiError) || ![0, 401].includes(e.status)) throw e;
    try {
      save([...pending().filter((p) => p.jobId !== item.jobId), item]);
    } catch {
      throw new Error("There is no signal and this phone is out of storage. Keep this page open and try again when you have signal.");
    }
    return "saved";
  }
}

let running = false;
export async function sendPending() {
  if (running) return 0;
  running = true;
  let sent = 0;
  try {
    for (const item of pending()) {
      try {
        await send(`/jobs/${item.jobId}/sign-off`, item.body);
      } catch (e) {
        // 409 means the server already has it. Anything else stays on the phone.
        if (!(e instanceof ApiError) || e.status !== 409) continue;
      }
      save(pending().filter((p) => p.jobId !== item.jobId));
      sent++;
    }
  } finally {
    running = false;
  }
  return sent;
}
