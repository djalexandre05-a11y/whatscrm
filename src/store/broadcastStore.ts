import { create } from "zustand";

export type CampaignStatus = "idle" | "preparing" | "running" | "paused" | "finished";

export interface CampaignState {
  campaignStatus: CampaignStatus;
  progress: number;
  total: number;
  sentCount: number;
  failedCount: number;
}

const defaultCampaignState: CampaignState = {
  campaignStatus: "idle",
  progress: 0,
  total: 0,
  sentCount: 0,
  failedCount: 0,
};

interface BroadcastState {
  campaigns: Record<string, CampaignState>;
  setCampaignStatus: (id: string, status: CampaignStatus) => void;
  setProgress: (id: string, progress: number) => void;
  setTotal: (id: string, total: number) => void;
  incrementSent: (id: string) => void;
  incrementFailed: (id: string) => void;
  reset: (id: string) => void;
}

export const useBroadcastStore = create<BroadcastState>((set) => ({
  campaigns: {},
  setCampaignStatus: (id, status) =>
    set((state) => ({
      campaigns: {
        ...state.campaigns,
        [id]: { ...(state.campaigns[id] || defaultCampaignState), campaignStatus: status },
      },
    })),
  setProgress: (id, progress) =>
    set((state) => ({
      campaigns: {
        ...state.campaigns,
        [id]: { ...(state.campaigns[id] || defaultCampaignState), progress },
      },
    })),
  setTotal: (id, total) =>
    set((state) => ({
      campaigns: {
        ...state.campaigns,
        [id]: { ...(state.campaigns[id] || defaultCampaignState), total },
      },
    })),
  incrementSent: (id) =>
    set((state) => ({
      campaigns: {
        ...state.campaigns,
        [id]: {
          ...(state.campaigns[id] || defaultCampaignState),
          sentCount: (state.campaigns[id]?.sentCount || 0) + 1,
        },
      },
    })),
  incrementFailed: (id) =>
    set((state) => ({
      campaigns: {
        ...state.campaigns,
        [id]: {
          ...(state.campaigns[id] || defaultCampaignState),
          failedCount: (state.campaigns[id]?.failedCount || 0) + 1,
        },
      },
    })),
  reset: (id) =>
    set((state) => ({
      campaigns: {
        ...state.campaigns,
        [id]: { ...defaultCampaignState },
      },
    })),
}));
