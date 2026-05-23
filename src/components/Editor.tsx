import { useState, useRef, useCallback, useEffect } from 'react';
import MonacoEditor from '@monaco-editor/react';
import { X, Circle, Save } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useEditorStore } from '../store';
import { db } from '../db';
import { syncManager } from '../sync';
import { Operation } from '../types';

interface Tab {
  path: string;
  modified: boolean;
}

export function Editor() {
  const {
    currentRepo,
    currentFile,
    fileContent,
    replicaId,
    isOnline,
    setFileContent,
    addLog,
  } = useEditorStore();
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const lamportRef = useRef(0);

  const currentContent = fileContent;

  const openFile = (path: string) => {
    if (!tabs.find((t) => t.path === path)) {
      setTabs([...tabs, { path, modified: false }]);
    }
    setActiveTab(path);
  };

  useEffect(() => {
    if (currentFile && !tabs.find((t) => t.path === currentFile)) {
      openFile(currentFile);
    }
  }, [currentFile]);

  const closeTab = (path: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newTabs = tabs.filter((t) => t.path !== path);
    setTabs(newTabs);
    if (activeTab === path) {
      setActiveTab(newTabs[newTabs.length - 1]?.path || null);
    }
  };

  const handleEditorChange = useCallback(
    async (value: string | undefined) => {
      if (!currentFile || value === undefined) return;

      const oldContent = fileContent;
      setFileContent(value);

      const { position, insertLength, deleteLength } = findEditPosition(
        oldContent,
        value
      );

      lamportRef.current++;
      const op: Operation = {
        id: {
          replica: replicaId,
          lamport: lamportRef.current,
        },
        file_path: currentFile,
        timestamp: new Date().toISOString(),
        op_type:
          insertLength > 0
            ? {
                type: 'Insert',
                position,
                content: value.slice(position, position + insertLength),
              }
            : {
                type: 'Delete',
                position,
                length: deleteLength,
              },
      };

      await db.saveOperation({
        id: uuidv4(),
        replicaId,
        lamport: lamportRef.current,
        file: currentFile,
        operation: op,
        synced: false,
        timestamp: Date.now(),
      });

      if (isOnline) {
        syncManager.sendOperation(op);
      }

      setTabs((prev) =>
        prev.map((t) => (t.path === currentFile ? { ...t, modified: true } : t))
      );
    },
    [currentFile, fileContent, replicaId, isOnline, setFileContent]
  );

  const handleSave = async () => {
    if (!currentFile || !currentRepo) return;

    try {
      const localChanges: Operation[] = [];
      const unsynced = await db.getUnsyncedOperations();
      for (const op of unsynced) {
        if (op.file === currentFile) {
          localChanges.push(op.operation);
        }
      }

      if (localChanges.length > 0) {
        await fetch(`/api/repos/${currentRepo}/files/${currentFile}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ operations: localChanges }),
        });
      }

      setTabs((prev) =>
        prev.map((t) => (t.path === currentFile ? { ...t, modified: false } : t))
      );
      addLog(`Saved ${currentFile}`);
    } catch (e) {
      addLog('Failed to save');
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="h-9 bg-vscode-tab flex items-center border-b border-vscode-border overflow-x-auto">
        {tabs.map((tab) => (
          <div
            key={tab.path}
            onClick={() => setActiveTab(tab.path)}
            className={`h-full px-3 flex items-center gap-2 cursor-pointer border-r border-vscode-border ${
              activeTab === tab.path
                ? 'bg-vscode-active text-white'
                : 'bg-vscode-tab text-white/60 hover:bg-vscode-tab/80'
            }`}
          >
            {tab.modified ? (
              <Circle size={10} className="text-white fill-white" />
            ) : (
              <div className="w-2.5 h-2.5" />
            )}
            <span className="text-sm whitespace-nowrap">
              {tab.path.split('/').pop()}
            </span>
            <button
              onClick={(e) => closeTab(tab.path, e)}
              className="p-0.5 hover:bg-white/10 rounded"
            >
              <X size={12} />
            </button>
          </div>
        ))}
      </div>

      {currentFile ? (
        <div className="flex-1 relative">
          <button
            onClick={handleSave}
            className="absolute top-2 right-2 z-10 p-1.5 bg-vscode-accent hover:bg-vscode-accent/80 rounded text-white/80 hover:text-white transition-colors"
            title="Save (Ctrl+S)"
          >
            <Save size={16} />
          </button>
          <MonacoEditor
            height="100%"
            language={getLanguage(currentFile)}
            value={currentContent}
            onChange={handleEditorChange}
            theme="vs-dark"
            options={{
              minimap: { enabled: true },
              fontSize: 14,
              fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
              lineNumbers: 'on',
              renderLineHighlight: 'all',
              cursorBlinking: 'smooth',
              automaticLayout: true,
            }}
            key={currentFile}
          />
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center bg-vscode-bg">
          <div className="text-center text-white/40">
            <p className="text-lg">No file open</p>
            <p className="text-sm mt-2">Select a file from the explorer</p>
          </div>
        </div>
      )}
    </div>
  );
}

function findEditPosition(
  oldText: string,
  newText: string
): { position: number; insertLength: number; deleteLength: number } {
  let start = 0;
  const minLen = Math.min(oldText.length, newText.length);

  while (start < minLen && oldText[start] === newText[start]) {
    start++;
  }

  let oldEnd = oldText.length;
  let newEnd = newText.length;
  while (
    oldEnd > start &&
    newEnd > start &&
    oldText[oldEnd - 1] === newText[newEnd - 1]
  ) {
    oldEnd--;
    newEnd--;
  }

  return {
    position: start,
    insertLength: newEnd - start,
    deleteLength: oldEnd - start,
  };
}

function getLanguage(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() || '';
  const langMap: Record<string, string> = {
    ts: 'typescript',
    tsx: 'typescript',
    js: 'javascript',
    jsx: 'javascript',
    py: 'python',
    rs: 'rust',
    go: 'go',
    java: 'java',
    c: 'c',
    cpp: 'cpp',
    h: 'c',
    html: 'html',
    css: 'css',
    json: 'json',
    md: 'markdown',
    yml: 'yaml',
    yaml: 'yaml',
    sh: 'shell',
    bash: 'shell',
    sql: 'sql',
  };
  return langMap[ext] || 'plaintext';
}
