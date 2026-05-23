import { useState, useEffect } from 'react';
import { Clock, RotateCcw, Eye, Check, X, GitCompare } from 'lucide-react';
import { FileVersion, DiffResult } from '../types';
import { DiffView } from './DiffView';
import { useEditorStore } from '../store';

interface FileHistoryProps {
  file: string;
  onClose: () => void;
  onRollbackComplete?: (versionId: string) => void;
}

export function FileHistory({ file, onClose, onRollbackComplete }: FileHistoryProps) {
  const { currentRepo, addLog, setFileContent } = useEditorStore();
  const [versions, setVersions] = useState<FileVersion[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<string | null>(null);
  const [diffView, setDiffView] = useState<DiffResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmRollback, setConfirmRollback] = useState<string | null>(null);

  useEffect(() => {
    loadHistory();
  }, [file, currentRepo]);

  const loadHistory = async () => {
    if (!currentRepo || !file) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/repos/${currentRepo}/files/${encodeURIComponent(file)}/history?limit=100`);
      const data = await res.json();
      setVersions(data.versions || []);
    } catch (e) {
      addLog('Failed to load file history');
    }
    setLoading(false);
  };

  const loadDiff = async (versionId: string) => {
    if (!currentRepo || !file) return;
    try {
      const res = await fetch(
        `/api/repos/${currentRepo}/files/${encodeURIComponent(file)}/diff?from_version=${versionId}`
      );
      const data = await res.json();
      setDiffView(data);
      setSelectedVersion(versionId);
    } catch (e) {
      addLog('Failed to load diff');
    }
  };

  const handleRollback = async (versionId: string) => {
    if (!currentRepo || !file) return;

    try {
      const res = await fetch(`/api/repos/${currentRepo}/files/${encodeURIComponent(file)}/rollback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version_id: versionId }),
      });

      if (res.ok) {
        const version = versions.find((v) => v.version_id === versionId);
        if (version) {
          setFileContent(version.content);
        }
        addLog(`Rolled back ${file} to version ${versionId.slice(0, 8)}`);
        setConfirmRollback(null);
        setSelectedVersion(null);
        setDiffView(null);
        onRollbackComplete?.(versionId);
      }
    } catch (e) {
      addLog('Failed to rollback');
    }
  };

  const previewVersion = (version: FileVersion) => {
    setFileContent(version.content);
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-6xl h-[85vh] bg-vscode-bg rounded-lg border border-vscode-border flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-vscode-border">
          <div className="flex items-center gap-3">
            <Clock size={20} className="text-vscode-accent" />
            <h2 className="text-lg font-semibold text-white">File History</h2>
            <span className="text-white/50 text-sm font-mono">{file}</span>
            <span className="text-white/40 text-sm">({versions.length} versions)</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 flex overflow-hidden">
          <div className="w-80 flex flex-col border-r border-vscode-border overflow-hidden">
            <div className="flex-1 overflow-auto">
              {loading ? (
                <div className="p-4 text-center text-white/40">Loading history...</div>
              ) : versions.length === 0 ? (
                <div className="p-4 text-center text-white/40">No history available</div>
              ) : (
                versions.map((version, idx) => (
                  <div
                    key={version.version_id}
                    className={`p-3 border-b border-vscode-border cursor-pointer transition-colors ${selectedVersion === version.version_id
                      ? 'bg-vscode-accent/20'
                      : 'hover:bg-white/5'
                    }`}
                    onClick={() => loadDiff(version.version_id)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-white/90 font-medium truncate">
                          {version.message || `Version ${idx + 1}`}
                        </div>
                        <div className="text-xs text-white/50 mt-1">
                          {version.author} • {new Date(version.timestamp).toLocaleString()}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            previewVersion(version);
                          }}
                          className="p-1 hover:bg-white/20 rounded"
                          title="Preview"
                        >
                          <Eye size={14} className="text-white/60" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmRollback(version.version_id);
                          }}
                          className="p-1 hover:bg-white/20 rounded"
                          title="Rollback to this version"
                        >
                          <RotateCcw size={14} className="text-orange-400" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 text-xs font-mono text-white/40">
                      {version.version_id.slice(0, 12)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex-1 flex flex-col overflow-hidden">
            {diffView ? (
              <div className="flex-1 overflow-hidden flex flex-col">
                <div className="flex items-center justify-between px-4 py-2 border-b border-vscode-border bg-vscode-tab">
                  <div className="flex items-center gap-2">
                    <GitCompare size={16} className="text-white/60" />
                    <span className="text-sm text-white/80">
                      Changes vs Current
                    </span>
                    <span className="text-xs text-green-400">+{diffView.additions}</span>
                    <span className="text-xs text-red-400">-{diffView.deletions}</span>
                  </div>
                  {selectedVersion && confirmRollback !== selectedVersion && (
                    <button
                      onClick={() => setConfirmRollback(selectedVersion)}
                      className="px-3 py-1 bg-orange-600/20 text-orange-400 hover:bg-orange-600/30 rounded text-sm flex items-center gap-2"
                    >
                      <RotateCcw size={14} />
                      Rollback to this version
                    </button>
                  )}
                </div>
                <div className="flex-1 overflow-auto">
                  <DiffView diff={diffView} />
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-white/40">
                Select a version to view changes
              </div>
            )}
          </div>
        </div>

        {confirmRollback && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <div className="bg-vscode-sidebar border border-vscode-border rounded-lg p-6 max-w-md">
              <div className="flex items-center gap-3 text-orange-400 mb-4">
                <RotateCcw size={24} />
                <h3 className="text-lg font-semibold">Confirm Rollback</h3>
              </div>
              <p className="text-white/70 text-sm mb-6">
                Are you sure you want to roll back <span className="text-white font-mono">{file}</span> to this version?
                This will replace the current content.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setConfirmRollback(null)}
                  className="px-4 py-2 text-white/60 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleRollback(confirmRollback)}
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-600/80 rounded text-white flex items-center gap-2"
                >
                  <Check size={16} />
                  Rollback
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
