import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Check, X, ArrowLeftRight, AlertTriangle } from 'lucide-react';
import { MergeResult, MergeConflict } from '../types';
import { useEditorStore } from '../store';

interface ThreeWayMergeProps {
  file: string;
  baseContent: string;
  localContent: string;
  remoteContent: string;
  onComplete: (mergedContent: string) => void;
  onCancel: () => void;
}

type ConflictResolution = 'accept-local' | 'accept-remote' | 'accept-both' | 'manual';

interface ResolvedConflict {
  index: number;
  resolution: ConflictResolution;
  customContent?: string;
}

export function ThreeWayMerge({
  file,
  baseContent,
  localContent,
  remoteContent,
  onComplete,
  onCancel,
}: ThreeWayMergeProps) {
  const { currentRepo, addLog } = useEditorStore();
  const [mergeResult, setMergeResult] = useState<MergeResult | null>(null);
  const [currentConflictIndex, setCurrentConflictIndex] = useState(0);
  const [resolvedConflicts, setResolvedConflicts] = useState<Map<number, ResolvedConflict>>(new Map());
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'split' | 'unified'>('split');

  useEffect(() => {
    performMerge();
  }, []);

  const performMerge = async () => {
    if (!currentRepo) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/repos/${currentRepo}/merge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file_path: file,
          base_content: baseContent,
          local_content: localContent,
          remote_content: remoteContent,
        }),
      });
      const data = await res.json();
      setMergeResult(data);
    } catch (e) {
      addLog('Failed to perform merge');
    }
    setLoading(false);
  };

  const resolveConflict = (conflictIndex: number, resolution: ConflictResolution) => {
    setResolvedConflicts((prev) => {
      const next = new Map(prev);
      next.set(conflictIndex, { index: conflictIndex, resolution });
      return next;
    });
  };

  const resolveAll = (resolution: ConflictResolution) => {
    if (!mergeResult) return;
    const resolved = new Map<number, ResolvedConflict>();
    mergeResult.conflicts.forEach((_, idx) => {
      resolved.set(idx, { index: idx, resolution });
    });
    setResolvedConflicts(resolved);
  };

  const getMergedContent = (): string => {
    if (!mergeResult) return localContent;

    let result = mergeResult.merged_content;

    for (const [idx, resolved] of resolvedConflicts) {
      const conflict = mergeResult.conflicts[idx];
      if (!conflict) continue;

      const markerStart = `<<<<<<< LOCAL`;
      const markerMid = `=======`;
      const markerEnd = `>>>>>>> REMOTE`;

      let replacement = '';
      switch (resolved.resolution) {
        case 'accept-local':
          replacement = conflict.local_content.join('\n');
          break;
        case 'accept-remote':
          replacement = conflict.remote_content.join('\n');
          break;
        case 'accept-both':
          replacement = [...conflict.local_content, ...conflict.remote_content].join('\n');
          break;
        case 'manual':
          replacement = resolved.customContent || conflict.local_content.join('\n');
          break;
      }

      const pattern = new RegExp(
        `${markerStart}[\\s\\S]*?${markerMid}[\\s\\S]*?${markerEnd}`,
        'g'
      );
      let count = 0;
      result = result.replace(pattern, (match) => {
        if (count === idx) {
          count++;
          return replacement;
        }
        count++;
        return match;
      });
    }

    return result;
  };

  const handleApply = () => {
    const merged = getMergedContent();
    onComplete(merged);
    addLog(`Merge completed for ${file}`);
  };

  const allResolved = mergeResult && resolvedConflicts.size >= mergeResult.conflicts.length;

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
        <div className="text-white text-lg">Performing merge analysis...</div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-7xl h-[90vh] bg-vscode-bg rounded-lg border border-vscode-border flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-vscode-border">
          <div className="flex items-center gap-3">
            <ArrowLeftRight size={20} className="text-vscode-accent" />
            <h2 className="text-lg font-semibold text-white">3-Way Merge</h2>
            <span className="text-white/50 text-sm">{file}</span>
          </div>
          <div className="flex items-center gap-2">
            {mergeResult && mergeResult.conflicts.length > 0 && (
              <span className="text-sm text-yellow-400 flex items-center gap-1">
                <AlertTriangle size={14} />
                {resolvedConflicts.size}/{mergeResult.conflicts.length} conflicts
              </span>
            )}
            <button
              onClick={onCancel}
              className="p-1.5 hover:bg-white/10 rounded"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4 px-4 py-2 border-b border-vscode-border bg-vscode-tab">
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('split')}
              className={`px-3 py-1 rounded text-sm ${viewMode === 'split' ? 'bg-vscode-accent text-white' : 'text-white/60 hover:bg-white/10'}`}
            >
              Split View
            </button>
            <button
              onClick={() => setViewMode('unified')}
              className={`px-3 py-1 rounded text-sm ${viewMode === 'unified' ? 'bg-vscode-accent text-white' : 'text-white/60 hover:bg-white/10'}`}
            >
              Unified
            </button>
          </div>

          {mergeResult && mergeResult.conflicts.length > 0 && (
            <div className="flex gap-2 ml-auto">
              <button
                onClick={() => resolveAll('accept-local')}
                className="px-3 py-1 bg-green-600/20 text-green-400 hover:bg-green-600/30 rounded text-sm"
              >
                Accept All Local
              </button>
              <button
                onClick={() => resolveAll('accept-remote')}
                className="px-3 py-1 bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 rounded text-sm"
              >
                Accept All Remote
              </button>
              <button
                onClick={() => resolveAll('accept-both')}
                className="px-3 py-1 bg-purple-600/20 text-purple-400 hover:bg-purple-600/30 rounded text-sm"
              >
                Accept Both
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-hidden flex flex-col">
          {mergeResult && mergeResult.conflicts.length > 0 ? (
            <>
              <div className="flex items-center gap-2 px-4 py-2 border-b border-vscode-border">
                <button
                  onClick={() => setCurrentConflictIndex(Math.max(0, currentConflictIndex - 1))}
                  disabled={currentConflictIndex === 0}
                  className="p-1 hover:bg-white/10 rounded disabled:opacity-50"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-sm text-white/60">
                  Conflict {currentConflictIndex + 1} of {mergeResult.conflicts.length}
                </span>
                <button
                  onClick={() => setCurrentConflictIndex(Math.min(mergeResult.conflicts.length - 1, currentConflictIndex + 1))}
                  disabled={currentConflictIndex === mergeResult.conflicts.length - 1}
                  className="p-1 hover:bg-white/10 rounded disabled:opacity-50"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              {viewMode === 'split' ? (
                <SplitConflictView
                  conflict={mergeResult.conflicts[currentConflictIndex]}
                  isResolved={resolvedConflicts.has(currentConflictIndex)}
                  onResolve={(res) => resolveConflict(currentConflictIndex, res)}
                />
              ) : (
                <UnifiedConflictView
                  conflict={mergeResult.conflicts[currentConflictIndex]}
                  onResolve={(res) => resolveConflict(currentConflictIndex, res)}
                />
              )}
            </>
          ) : (
            <div className="flex-1 overflow-auto p-4">
              <div className="text-center text-green-400 mb-4">
                ✓ No conflicts detected - auto-merged successfully
              </div>
              <div className="border border-vscode-border rounded overflow-hidden">
                <div className="text-xs font-semibold px-3 py-2 bg-vscode-tab text-white/60 border-b border-vscode-border">
                  Merged Result
                </div>
                <pre className="p-4 text-sm font-mono text-white/80 whitespace-pre-wrap max-h-96 overflow-auto">
                  {mergeResult?.merged_content || '(empty)'}
                </pre>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-4 py-3 border-t border-vscode-border bg-vscode-tab">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-white/60 hover:text-white"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            disabled={!allResolved && mergeResult ? mergeResult.conflicts.length > 0 : false}
            className="px-4 py-2 bg-vscode-accent hover:bg-vscode-accent/80 disabled:opacity-50 disabled:cursor-not-allowed rounded text-white flex items-center gap-2"
          >
            <Check size={16} />
            Apply Merge
          </button>
        </div>
      </div>
    </div>
  );
}

interface ConflictViewProps {
  conflict: MergeConflict;
  isResolved?: boolean;
  onResolve: (resolution: ConflictResolution) => void;
}

function SplitConflictView({ conflict, isResolved, onResolve }: ConflictViewProps) {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex-1 flex overflow-hidden">
        <div className="w-1/2 flex flex-col border-r border-vscode-border">
          <div className="flex items-center justify-between px-3 py-2 bg-green-900/30 border-b border-vscode-border">
            <span className="text-sm font-semibold text-green-400">Local Changes</span>
            <button
              onClick={() => onResolve('accept-local')}
              className={`px-3 py-1 rounded text-xs ${isResolved ? 'bg-green-600 text-white' : 'bg-green-600/20 text-green-400 hover:bg-green-600/30'}`}
            >
              Accept Local
            </button>
          </div>
          <div className="flex-1 overflow-auto p-3">
            {conflict.local_content.map((line, i) => (
              <div key={i} className="font-mono text-sm text-green-400 whitespace-pre">
                {line || ' '}
              </div>
            ))}
          </div>
        </div>

        <div className="w-1/2 flex flex-col">
          <div className="flex items-center justify-between px-3 py-2 bg-blue-900/30 border-b border-vscode-border">
            <span className="text-sm font-semibold text-blue-400">Remote Changes</span>
            <button
              onClick={() => onResolve('accept-remote')}
              className={`px-3 py-1 rounded text-xs ${isResolved ? 'bg-blue-600 text-white' : 'bg-blue-600/20 text-blue-400 hover:bg-blue-600/30'}`}
            >
              Accept Remote
            </button>
          </div>
          <div className="flex-1 overflow-auto p-3">
            {conflict.remote_content.map((line, i) => (
              <div key={i} className="font-mono text-sm text-blue-400 whitespace-pre">
                {line || ' '}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-3 px-3 py-3 border-t border-vscode-border bg-vscode-tab">
        <button
          onClick={() => onResolve('accept-both')}
          className="px-4 py-1.5 bg-purple-600/20 text-purple-400 hover:bg-purple-600/30 rounded text-sm"
        >
          Accept Both
        </button>
      </div>
    </div>
  );
}

function UnifiedConflictView({ conflict, onResolve }: ConflictViewProps) {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-vscode-border bg-vscode-tab">
        <span className="text-sm font-semibold text-white/80">Unified Diff</span>
        <div className="flex gap-2">
          <button
            onClick={() => onResolve('accept-local')}
            className="px-3 py-1 bg-green-600/20 text-green-400 hover:bg-green-600/30 rounded text-xs"
          >
            Accept Local
          </button>
          <button
            onClick={() => onResolve('accept-remote')}
            className="px-3 py-1 bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 rounded text-xs"
          >
            Accept Remote
          </button>
          <button
            onClick={() => onResolve('accept-both')}
            className="px-3 py-1 bg-purple-600/20 text-purple-400 hover:bg-purple-600/30 rounded text-xs"
          >
            Accept Both
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-3 font-mono text-sm">
        <div className="mb-2 text-xs text-white/40">--- Local ---</div>
        {conflict.local_content.map((line, i) => (
          <div key={`local-${i}`} className="text-green-400 whitespace-pre">
            + {line || ' '}
          </div>
        ))}
        <div className="my-2 text-xs text-white/40">--- Remote ---</div>
        {conflict.remote_content.map((line, i) => (
          <div key={`remote-${i}`} className="text-blue-400 whitespace-pre">
            + {line || ' '}
          </div>
        ))}
      </div>
    </div>
  );
}
