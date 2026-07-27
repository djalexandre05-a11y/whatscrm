type JobState = {
  total: number;
  sent: number;
  failed: number;
  logs: string[];
  isSending: boolean;
};

let currentState: JobState | null = null;
let _cancelled = false;
const listeners = new Set<(state: JobState | null) => void>();

export const disparosStore = {
  getState: () => currentState,
  setState: (newState: JobState | null) => {
    currentState = newState;
    if (!newState) _cancelled = false;
    listeners.forEach((l) => l(currentState));
  },
  subscribe: (listener: (state: JobState | null) => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  cancel: () => {
    _cancelled = true;
  },
  isCancelled: () => _cancelled,
};
