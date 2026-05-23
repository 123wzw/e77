import { useState, useRef, useEffect } from 'react';
import { X, ChevronDown, Terminal as TerminalIcon } from 'lucide-react';
import { useEditorStore } from '../store';

interface TerminalProps {
  onClose: () => void;
}

export function Terminal({ onClose }: TerminalProps) {
  const { logs, currentRepo } = useEditorStore();
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const terminalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [logs]);

  const handleCommand = () => {
    if (!input.trim()) return;

    const cmd = input.trim();
    setHistory([...history, cmd]);
    setHistoryIndex(-1);
    setInput('');

    executeCommand(cmd);
  };

  const executeCommand = (cmd: string) => {
    const [command] = cmd.split(' ');

    switch (command) {
      case 'clear':
        // Clear handled by UI
        break;
      case 'help':
        console.log('Available commands: clear, help, status, commit, push, pull, log');
        break;
      default:
        console.log(`Command not found: ${command}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleCommand();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length > 0) {
        const newIndex = historyIndex < history.length - 1 ? historyIndex + 1 : historyIndex;
        setHistoryIndex(newIndex);
        setInput(history[history.length - 1 - newIndex] || '');
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        setInput(history[history.length - 1 - newIndex] || '');
      } else {
        setHistoryIndex(-1);
        setInput('');
      }
    }
  };

  return (
    <div className="h-60 bg-vscode-bg border-t border-vscode-border flex flex-col">
      <div className="h-8 flex items-center justify-between px-2 border-b border-vscode-border bg-vscode-tab">
        <div className="flex items-center gap-2">
          <TerminalIcon size={14} className="text-white/60" />
          <span className="text-sm text-white/80">Terminal</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded"
          >
            <ChevronDown size={14} />
          </button>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div
        ref={terminalRef}
        className="flex-1 overflow-auto p-2 font-mono text-sm"
        onClick={() => inputRef.current?.focus()}
      >
        {logs.map((log, i) => (
          <div key={i} className="text-white/80 py-0.5">
            {log}
          </div>
        ))}

        <div className="flex items-center gap-2">
          <span className="text-green-400">
            {currentRepo || '~'}
          </span>
          <span className="text-white/60">$</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent outline-none text-white"
            autoFocus
          />
        </div>
      </div>
    </div>
  );
}
