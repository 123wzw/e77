import { X } from 'lucide-react';
import { ExplorerPanel } from './ExplorerPanel';
import { GitPanel } from './GitPanel';
import { SearchPanel } from './SearchPanel';

interface SidebarProps {
  activePanel: 'explorer' | 'git' | 'search';
  onClose: () => void;
}

export function Sidebar({ activePanel, onClose }: SidebarProps) {
  const panelTitles = {
    explorer: 'Explorer',
    git: 'Source Control',
    search: 'Search',
  };

  return (
    <div className="w-64 bg-vscode-sidebar border-r border-vscode-border flex flex-col">
      <div className="h-9 flex items-center justify-between px-3 border-b border-vscode-border">
        <span className="text-xs font-semibold uppercase tracking-wider text-white/70">
          {panelTitles[activePanel]}
        </span>
        <button
          onClick={onClose}
          className="p-1 hover:bg-white/10 rounded"
        >
          <X size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-auto">
        {activePanel === 'explorer' && <ExplorerPanel />}
        {activePanel === 'git' && <GitPanel />}
        {activePanel === 'search' && <SearchPanel />}
      </div>
    </div>
  );
}
