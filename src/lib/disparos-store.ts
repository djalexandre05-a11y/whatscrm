type JobState = {
  total: number;
  sent: number;
  failed: number;
  logs: string[];
  isSending: boolean;
};

let currentState: JobState | null = null;
const listeners = new Set<(state: JobState | null) => void>();

export const disparosStore = {
  getState: () => currentState,
  setState: (newState: JobState | null) => {
    currentState = newState;
    listeners.forEach((l) => l(currentState));
  },
  subscribe: (listener: (state: JobState | null) => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
