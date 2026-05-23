import { useEffect, useState } from 'react';
import { ActivityBar } from './components/ActivityBar';
import { Sidebar } from './components/Sidebar';
import { Editor } from './components/Editor';
import { Terminal } from './components/Terminal';
import { StatusBar } from './components/StatusBar';
import { WelcomePanel } from './components/WelcomePanel';
import { useEditorStore } from './store';
import { db } from './db';
import { syncManager } from './sync';

export default function App() {
  const { currentRepo, isOnline, setOnline } = useEditorStore();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<'explorer' | 'git' | 'search'>(
    'explorer'
  );

  useEffect(() => {
    db.init();

    const handleOnline = () => {
      setOnline(true);
      if (currentRepo) {
        syncManager.connect(currentRepo);
      }
    };

    const handleOffline = () => {
      setOnline(false);
      syncManager.disconnect();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      syncManager.disconnect();
    };
  }, [currentRepo, setOnline]);

  useEffect(() => {
    if (currentRepo && isOnline) {
      syncManager.connect(currentRepo);
    }
    return () => syncManager.disconnect();
  }, [currentRepo, isOnline]);

  return (
    <div className="w-full h-full flex flex-col bg-vscode-bg text-vscode-text">
      <div className="flex-1 flex overflow-hidden">
        <ActivityBar
          activePanel={activePanel}
          onPanelChange={setActivePanel}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        />

        {sidebarOpen && (
          <Sidebar
            activePanel={activePanel}
            onClose={() => setSidebarOpen(false)}
          />
        )}

        <div className="flex-1 flex flex-col overflow-hidden">
          {currentRepo ? (
            <>
              <Editor />
              {terminalOpen && (
                <Terminal onClose={() => setTerminalOpen(false)} />
              )}
            </>
          ) : (
            <WelcomePanel />
          )}
        </div>
      </div>

      <StatusBar onToggleTerminal={() => setTerminalOpen(!terminalOpen)} />
    </div>
  );
}
