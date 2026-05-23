import { Files, GitBranch, Search, Settings, X } from 'lucide-react';
import clsx from 'clsx';

interface ActivityBarProps {
  activePanel: 'explorer' | 'git' | 'search';
  onPanelChange: (panel: 'explorer' | 'git' | 'search') => void;
  onToggleSidebar: () => void;
}

export function ActivityBar({
  activePanel,
  onPanelChange,
  onToggleSidebar,
}: ActivityBarProps) {
  const buttons = [
    { id: 'explorer' as const, icon: Files, label: 'Explorer' },
    { id: 'search' as const, icon: Search, label: 'Search' },
    { id: 'git' as const, icon: GitBranch, label: 'Source Control' },
  ];

  return (
    <div className="w-12 bg-vscode-activity flex flex-col items-center py-2 border-r border-vscode-border">
      {buttons.map(({ id, icon: Icon, label }) => (
        <button
          key={id}
          onClick={() => onPanelChange(id)}
          className={clsx(
            'w-12 h-12 flex items-center justify-center relative',
            'hover:bg-white/5 transition-colors',
            activePanel === id &&
              'before:absolute before:left-0 before:top-0 before:bottom-0 before:w-0.5 before:bg-vscode-accent'
          )}
          title={label}
        >
          <Icon
            size={24}
            className={activePanel === id ? 'text-white' : 'text-white/60'}
          />
        </button>
      ))}

      <div className="flex-1" />

      <button
        onClick={onToggleSidebar}
        className="w-12 h-12 flex items-center justify-center hover:bg-white/5 transition-colors"
        title="Close Sidebar"
      >
        <X size={24} className="text-white/60" />
      </button>

      <button
        className="w-12 h-12 flex items-center justify-center hover:bg-white/5 transition-colors"
        title="Settings"
      >
        <Settings size={24} className="text-white/60" />
      </button>
    </div>
  );
}
