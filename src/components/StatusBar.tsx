import {
  GitBranch,
  Cloud,
  CloudOff,
  Terminal,
} from 'lucide-react';
import { useEditorStore } from '../store';

interface StatusBarProps {
  onToggleTerminal: () => void;
}

export function StatusBar({ onToggleTerminal }: StatusBarProps) {
  const { currentRepo, isOnline, isConnected, currentFile } = useEditorStore();

  return (
    <div className="h-6 bg-vscode-accent flex items-center justify-between px-2 text-xs text-white/90">
      <div className="flex items-center gap-4">
        <button className="flex items-center gap-1 hover:bg-white/10 px-1.5 py-0.5 rounded">
          <GitBranch size={12} />
          <span>{currentRepo || 'No Repository'}</span>
        </button>

        <div className="flex items-center gap-1">
          {isOnline ? (
            isConnected ? (
              <>
                <Cloud size={12} className="text-green-300" />
                <span className="text-green-200">Connected</span>
              </>
            ) : (
              <>
                <Cloud size={12} className="text-yellow-300" />
                <span className="text-yellow-200">Connecting...</span>
              </>
            )
          ) : (
            <>
              <CloudOff size={12} className="text-red-300" />
              <span className="text-red-200">Offline</span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4">
        {currentFile && (
          <span className="text-white/70">
            {currentFile.split('/').pop()}
          </span>
        )}

        <button
          onClick={onToggleTerminal}
          className="flex items-center gap-1 hover:bg-white/10 px-1.5 py-0.5 rounded"
        >
          <Terminal size={12} />
        </button>
      </div>
    </div>
  );
}
