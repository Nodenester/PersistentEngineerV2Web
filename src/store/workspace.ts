import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AgentWorkspace {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color: string;
  createdAt: string;
}

interface WorkspaceStore {
  workspaces: AgentWorkspace[];
  activeWorkspaceId: string | null;
  isLoading: boolean;
  error: string | null;

  fetchWorkspaces: () => Promise<void>;
  setActiveWorkspace: (id: string | null) => void;
  addWorkspace: (workspace: AgentWorkspace) => void;
  updateWorkspace: (id: string, data: Partial<AgentWorkspace>) => void;
  removeWorkspace: (id: string) => void;
}

export const useWorkspaceStore = create<WorkspaceStore>()(
  persist(
    (set, get) => ({
      workspaces: [],
      activeWorkspaceId: null,
      isLoading: false,
      error: null,

      fetchWorkspaces: async () => {
        set({ isLoading: true, error: null });
        try {
          const res = await fetch("/api/workspaces");
          if (!res.ok) throw new Error("Failed to fetch workspaces");
          const data = await res.json();
          set({ workspaces: data, isLoading: false });

          // If active workspace was deleted, reset
          const active = get().activeWorkspaceId;
          if (active && !data.find((w: AgentWorkspace) => w.id === active)) {
            set({ activeWorkspaceId: null });
          }
        } catch (err) {
          set({
            error: err instanceof Error ? err.message : "Unknown error",
            isLoading: false,
          });
        }
      },

      setActiveWorkspace: (id) => {
        set({ activeWorkspaceId: id });
      },

      addWorkspace: (workspace) => {
        set((state) => ({ workspaces: [...state.workspaces, workspace] }));
      },

      updateWorkspace: (id, data) => {
        set((state) => ({
          workspaces: state.workspaces.map((w) =>
            w.id === id ? { ...w, ...data } : w
          ),
        }));
      },

      removeWorkspace: (id) => {
        set((state) => ({
          workspaces: state.workspaces.filter((w) => w.id !== id),
          activeWorkspaceId:
            state.activeWorkspaceId === id ? null : state.activeWorkspaceId,
        }));
      },
    }),
    {
      name: "pe-v2-workspace",
      partialize: (state) => ({ activeWorkspaceId: state.activeWorkspaceId }),
    }
  )
);
