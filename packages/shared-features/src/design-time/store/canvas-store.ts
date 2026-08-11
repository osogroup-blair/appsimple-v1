import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// ─── Types ───────────────────────────────────────────────────

export type CanvasType = 'flow' | 'state-machine' | 'entity-relationship';

interface ViewportState {
  x: number;
  y: number;
  zoom: number;
}

interface Position {
  x: number;
  y: number;
}

// ─── State Interface ─────────────────────────────────────────

interface CanvasState {
  /** Per-canvas viewport position/zoom */
  viewports: Record<CanvasType, ViewportState>;

  /** Per-canvas manually-set node positions */
  nodePositions: Record<CanvasType, Record<string, Position>>;

  /** Currently active canvas tab */
  activeCanvas: CanvasType;

  /** For state machine canvas — which model is selected */
  activeStateModelId: string | null;

  // ── Actions ──
  setActiveCanvas: (type: CanvasType) => void;
  setActiveStateModelId: (id: string | null) => void;
  updateNodePosition: (canvas: CanvasType, nodeId: string, position: Position) => void;
  updateViewport: (canvas: CanvasType, viewport: ViewportState) => void;
  resetLayout: (canvas: CanvasType) => void;
  resetAll: () => void;
}

// ─── Defaults ────────────────────────────────────────────────

const DEFAULT_VIEWPORT: ViewportState = { x: 0, y: 0, zoom: 1 };

const defaultViewports: Record<CanvasType, ViewportState> = {
  'flow': { ...DEFAULT_VIEWPORT },
  'state-machine': { ...DEFAULT_VIEWPORT },
  'entity-relationship': { ...DEFAULT_VIEWPORT },
};

const defaultPositions: Record<CanvasType, Record<string, Position>> = {
  'flow': {},
  'state-machine': {},
  'entity-relationship': {},
};

// ─── Store ───────────────────────────────────────────────────

export const useCanvasStore = create<CanvasState>()(
  persist(
    (set) => ({
      viewports: { ...defaultViewports },
      nodePositions: { ...defaultPositions },
      activeCanvas: 'flow',
      activeStateModelId: null,

      setActiveCanvas: (type) => set({ activeCanvas: type }),

      setActiveStateModelId: (id) => set({ activeStateModelId: id }),

      updateNodePosition: (canvas, nodeId, position) =>
        set((state) => ({
          nodePositions: {
            ...state.nodePositions,
            [canvas]: {
              ...state.nodePositions[canvas],
              [nodeId]: position,
            },
          },
        })),

      updateViewport: (canvas, viewport) =>
        set((state) => ({
          viewports: {
            ...state.viewports,
            [canvas]: viewport,
          },
        })),

      resetLayout: (canvas) =>
        set((state) => ({
          nodePositions: {
            ...state.nodePositions,
            [canvas]: {},
          },
          viewports: {
            ...state.viewports,
            [canvas]: { ...DEFAULT_VIEWPORT },
          },
        })),

      resetAll: () =>
        set({
          viewports: { ...defaultViewports },
          nodePositions: { ...defaultPositions },
          activeCanvas: 'flow',
          activeStateModelId: null,
        }),
    }),
    {
      name: 'blueprint-canvas-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
