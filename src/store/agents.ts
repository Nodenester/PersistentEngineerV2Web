import { create } from "zustand";

export interface Agent {
  id: string;
  name: string;
  mode: "CONTAINER" | "LOCAL" | "REMOTE";
  state: "IDLE" | "WORKING" | "ERROR" | "OFFLINE" | "STARTING" | "STOPPING";
  containerId?: string;
  vncUrl?: string;
  createdAt: string;
  activeTeams?: number;
  teamsEnabled?: boolean;
  workspaceId?: string;
  imageTag?: string;
}

interface AgentsStore {
  agents: Agent[];
  selectedAgentIds: Set<string>;
  isLoading: boolean;
  error: string | null;

  fetchAgents: () => Promise<void>;
  addAgent: (agent: Agent) => void;
  updateAgentState: (id: string, state: Agent["state"]) => void;
  removeAgent: (id: string) => void;
  toggleSelect: (id: string) => void;
  selectAll: () => void;
  deselectAll: () => void;
}

export const useAgents = create<AgentsStore>((set) => ({
  agents: [],
  selectedAgentIds: new Set<string>(),
  isLoading: false,
  error: null,

  fetchAgents: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch("/api/agents");
      if (!res.ok) throw new Error("Failed to fetch agents");
      const data = await res.json();
      set({ agents: data, isLoading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Unknown error",
        isLoading: false,
      });
    }
  },

  addAgent: (agent) => {
    set((state) => ({ agents: [...state.agents, agent] }));
  },

  updateAgentState: (id, newState) => {
    set((state) => ({
      agents: state.agents.map((a) =>
        a.id === id ? { ...a, state: newState } : a
      ),
    }));
  },

  removeAgent: (id) => {
    set((state) => {
      const next = new Set(state.selectedAgentIds);
      next.delete(id);
      return {
        agents: state.agents.filter((a) => a.id !== id),
        selectedAgentIds: next,
      };
    });
  },

  toggleSelect: (id) => {
    set((state) => {
      const next = new Set(state.selectedAgentIds);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return { selectedAgentIds: next };
    });
  },

  selectAll: () => {
    set((state) => ({
      selectedAgentIds: new Set(state.agents.map((a) => a.id)),
    }));
  },

  deselectAll: () => {
    set({ selectedAgentIds: new Set() });
  },
}));
