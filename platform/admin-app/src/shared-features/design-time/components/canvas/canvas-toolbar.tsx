import { useReactFlow } from 'reactflow';
import { Button } from '@appsimple/ui';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  Download,
  Keyboard,
} from 'lucide-react';
import { useCanvasStore } from '../../store/canvas-store';
import type { CanvasType } from '../../store/canvas-store';

interface CanvasToolbarProps {
  canvasType: CanvasType;
  onExport?: () => void;
}

export function CanvasToolbar({ canvasType, onExport }: CanvasToolbarProps) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const resetLayout = useCanvasStore((s) => s.resetLayout);

  return (
    <div className="flex items-center gap-1.5 bg-zinc-900/90 backdrop-blur-md border border-zinc-700/50 rounded-lg px-2 py-1.5 shadow-xl">
      <ToolbarButton icon={ZoomIn} label="Zoom In" onClick={() => zoomIn({ duration: 200 })} />
      <ToolbarButton icon={ZoomOut} label="Zoom Out" onClick={() => zoomOut({ duration: 200 })} />
      <ToolbarButton icon={Maximize2} label="Fit View" onClick={() => fitView({ padding: 0.2, duration: 300 })} />

      <div className="w-px h-5 bg-zinc-700/50 mx-1" />

      <ToolbarButton
        icon={RotateCcw}
        label="Reset Layout"
        onClick={() => resetLayout(canvasType)}
      />

      {onExport && (
        <>
          <div className="w-px h-5 bg-zinc-700/50 mx-1" />
          <ToolbarButton icon={Download} label="Export" onClick={onExport} />
        </>
      )}

      <div className="w-px h-5 bg-zinc-700/50 mx-1" />

      <div className="group relative">
        <ToolbarButton icon={Keyboard} label="Shortcuts" onClick={() => {}} />
        <div className="absolute bottom-full right-0 mb-2 w-56 bg-zinc-900 border border-zinc-700/50 rounded-lg p-3 shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
          <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2">
            Keyboard Shortcuts
          </p>
          <div className="space-y-1.5 text-xs text-zinc-300">
            <ShortcutRow keys="Scroll" action="Zoom in/out" />
            <ShortcutRow keys="Click + Drag" action="Pan canvas" />
            <ShortcutRow keys="Click Node" action="Select node" />
            <ShortcutRow keys="Double-click" action="Fit view" />
          </div>
        </div>
      </div>
    </div>
  );
}

function ToolbarButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  onClick: () => void;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-7 w-7 text-zinc-400 hover:text-white hover:bg-zinc-800 transition-all"
      onClick={onClick}
      title={label}
    >
      <Icon className="w-3.5 h-3.5" />
    </Button>
  );
}

function ShortcutRow({ keys, action }: { keys: string; action: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-zinc-500">{action}</span>
      <kbd className="text-[10px] bg-zinc-800 border border-zinc-700 px-1.5 py-0.5 rounded font-mono text-zinc-300">
        {keys}
      </kbd>
    </div>
  );
}
