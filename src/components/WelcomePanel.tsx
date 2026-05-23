import { useState, useEffect } from 'react';
import { FolderOpen, Plus, GitBranch, FileCode } from 'lucide-react';
import { useEditorStore } from '../store';

export function WelcomePanel() {
  const { setCurrentRepo, addLog } = useEditorStore();
  const [recentRepos, setRecentRepos] = useState<string[]>([]);
  const [showNewRepo, setShowNewRepo] = useState(false);
  const [newRepoName, setNewRepoName] = useState('');

  useEffect(() => {
    loadRepos();
  }, []);

  const loadRepos = async () => {
    try {
      const res = await fetch('/api/repos');
      const data = await res.json();
      setRecentRepos(data || []);
    } catch (e) {
      // Silent fail
    }
  };

  const openRepo = async (name: string) => {
    setCurrentRepo(name);
    addLog(`Opened repository: ${name}`);
  };

  const createRepo = async () => {
    if (!newRepoName.trim()) return;

    try {
      await fetch('/api/repos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newRepoName }),
      });
      setCurrentRepo(newRepoName);
      addLog(`Created repository: ${newRepoName}`);
      setShowNewRepo(false);
      setNewRepoName('');
      loadRepos();
    } catch (e) {
      addLog('Failed to create repository');
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center bg-vscode-bg p-8">
      <div className="max-w-2xl w-full">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-vscode-accent/20 rounded-2xl mb-6">
            <FileCode size={40} className="text-vscode-accent" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">OfflineGit</h1>
          <p className="text-white/60">
            基于 CRDT 的离线协作代码版本控制系统
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8">
          <div>
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Plus size={18} className="text-vscode-accent" />
              开始
            </h2>

            <div className="space-y-2">
              <button
                onClick={() => setShowNewRepo(true)}
                className="w-full px-4 py-3 bg-vscode-sidebar hover:bg-white/10 rounded-lg text-left flex items-center gap-3 transition-colors"
              >
                <div className="w-10 h-10 bg-vscode-accent/20 rounded-lg flex items-center justify-center">
                  <Plus size={20} className="text-vscode-accent" />
                </div>
                <div>
                  <div className="font-medium text-white">创建新仓库</div>
                  <div className="text-sm text-white/50">Initialize a new repository</div>
                </div>
              </button>

              <button className="w-full px-4 py-3 bg-vscode-sidebar hover:bg-white/10 rounded-lg text-left flex items-center gap-3 transition-colors">
                <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center">
                  <FolderOpen size={20} className="text-white/70" />
                </div>
                <div>
                  <div className="font-medium text-white">打开文件夹</div>
                  <div className="text-sm text-white/50">Open an existing folder</div>
                </div>
              </button>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <GitBranch size={18} className="text-vscode-accent" />
              最近
            </h2>

            {recentRepos.length > 0 ? (
              <div className="space-y-1">
                {recentRepos.map((repo) => (
                  <button
                    key={repo}
                    onClick={() => openRepo(repo)}
                    className="w-full px-3 py-2 bg-vscode-sidebar hover:bg-white/10 rounded text-left transition-colors"
                  >
                    <span className="text-white truncate block">{repo}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-white/40 text-sm">
                暂无最近仓库，创建一个新的开始使用
              </div>
            )}
          </div>
        </div>

        {showNewRepo && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-vscode-sidebar rounded-lg p-6 w-96 border border-vscode-border">
              <h3 className="text-lg font-semibold text-white mb-4">
                创建新仓库
              </h3>
              <input
                type="text"
                value={newRepoName}
                onChange={(e) => setNewRepoName(e.target.value)}
                placeholder="仓库名称"
                className="w-full px-3 py-2 bg-vscode-bg border border-vscode-border rounded text-sm focus:outline-none focus:border-vscode-accent mb-4"
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && createRepo()}
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowNewRepo(false)}
                  className="px-4 py-2 text-white/70 hover:text-white"
                >
                  取消
                </button>
                <button
                  onClick={createRepo}
                  className="px-4 py-2 bg-vscode-accent hover:bg-vscode-accent/80 rounded text-white"
                >
                  创建
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
