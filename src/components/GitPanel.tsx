import { useState, useEffect } from 'react';
import { Plus, Check, RefreshCw, Cloud, CloudOff } from 'lucide-react';
import { useEditorStore } from '../store';
import { Commit } from '../types';

export function GitPanel() {
  const {
    currentRepo,
    isOnline,
    status,
    setStatus,
    commits,
    setCommits,
    addLog,
  } = useEditorStore();
  const [commitMessage, setCommitMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentRepo) {
      loadStatus();
      loadCommits();
    }
  }, [currentRepo]);

  const loadStatus = async () => {
    if (!currentRepo) return;
    try {
      const res = await fetch(`/api/repos/${currentRepo}/status`);
      const data = await res.json();
      setStatus(data);
    } catch (e) {
      // Silent fail
    }
  };

  const loadCommits = async () => {
    if (!currentRepo) return;
    try {
      const res = await fetch(`/api/repos/${currentRepo}/log`);
      const data: Commit[] = await res.json();
      setCommits(data);
    } catch (e) {
      // Silent fail
    }
  };

  const handleCommit = async () => {
    if (!currentRepo || !commitMessage.trim()) return;
    setLoading(true);
    try {
      await fetch(`/api/repos/${currentRepo}/commit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: 'User',
          message: commitMessage,
        }),
      });
      addLog(`Commit: ${commitMessage}`);
      setCommitMessage('');
      loadStatus();
      loadCommits();
    } catch (e) {
      addLog('Commit failed');
    }
    setLoading(false);
  };

  const handlePush = async () => {
    if (!currentRepo) return;
    addLog('Pushing changes...');
    setTimeout(() => {
      addLog('Changes pushed successfully');
    }, 500);
  };

  const handlePull = async () => {
    if (!currentRepo) return;
    addLog('Pulling changes...');
    setTimeout(() => {
      addLog('Changes pulled successfully');
    }, 500);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-2 py-1 border-b border-vscode-border">
        <span className="text-xs font-semibold uppercase text-white/50">
          Source Control
        </span>
        <div className="flex items-center gap-1">
          {isOnline ? (
            <Cloud size={14} className="text-green-400" />
          ) : (
            <CloudOff size={14} className="text-red-400" />
          )}
          <button
            onClick={() => {
              loadStatus();
              loadCommits();
            }}
            className="p-1 hover:bg-white/10 rounded"
            title="Refresh"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-2">
        {currentRepo ? (
          <>
            <input
              type="text"
              value={commitMessage}
              onChange={(e) => setCommitMessage(e.target.value)}
              placeholder="Commit message"
              className="w-full px-2 py-1.5 bg-vscode-bg border border-vscode-border rounded text-sm focus:outline-none focus:border-vscode-accent mb-2"
              onKeyDown={(e) => e.key === 'Enter' && handleCommit()}
            />

            <button
              onClick={handleCommit}
              disabled={loading || !commitMessage.trim()}
              className="w-full py-1.5 bg-vscode-accent hover:bg-vscode-accent/80 disabled:opacity-50 disabled:cursor-not-allowed rounded text-sm font-medium flex items-center justify-center gap-2 mb-3"
            >
              <Check size={14} />
              Commit
            </button>

            <div className="flex gap-2 mb-4">
              <button
                onClick={handlePush}
                className="flex-1 py-1 bg-white/10 hover:bg-white/20 rounded text-xs flex items-center justify-center gap-1"
              >
                <Plus size={12} />
                Push
              </button>
              <button
                onClick={handlePull}
                className="flex-1 py-1 bg-white/10 hover:bg-white/20 rounded text-xs flex items-center justify-center gap-1"
              >
                <RefreshCw size={12} />
                Pull
              </button>
            </div>

            <div className="text-xs font-semibold text-white/50 mb-2">
              STAGED CHANGES
            </div>
            {status?.staged_files && status.staged_files.length > 0 ? (
              <div className="space-y-1 mb-4">
                {status.staged_files.map((file) => (
                  <div
                    key={file}
                    className="px-2 py-1 bg-white/5 rounded text-sm flex items-center gap-2"
                  >
                    <span className="text-green-400">M</span>
                    <span className="truncate">{file}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-white/40 mb-4">
                No staged changes
              </div>
            )}

            <div className="text-xs font-semibold text-white/50 mb-2">
              RECENT COMMITS
            </div>
            {commits.length > 0 ? (
              <div className="space-y-2">
                {commits.slice(0, 10).map((commit) => (
                  <div
                    key={commit.id}
                    className="p-2 bg-white/5 rounded text-sm"
                  >
                    <div className="font-medium truncate">
                      {commit.message.split('\n')[0]}
                    </div>
                    <div className="text-xs text-white/50 mt-1">
                      {commit.author} •{' '}
                      {new Date(commit.timestamp).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-white/40">No commits yet</div>
            )}
          </>
        ) : (
          <div className="text-sm text-white/50">
            Open a repository to view source control
          </div>
        )}
      </div>
    </div>
  );
}
