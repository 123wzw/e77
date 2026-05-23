import { useMemo } from 'react';
import { DiffLine, DiffResult } from '../types';

interface DiffViewProps {
  diff: DiffResult;
  onLineClick?: (line: DiffLine) => void;
  showLineNumbers?: boolean;
}

export function DiffView({ diff, onLineClick, showLineNumbers = true }: DiffViewProps) {
  const maxLineNum = useMemo(() => {
    return Math.max(
      ...diff.lines.map((l) => Math.max(l.line_number, l.old_line_number || 0)),
      0
    );
  }, [diff]);

  const lineNumWidth = String(maxLineNum).length * 8 + 20;

  return (
    <div className="font-mono text-sm overflow-auto bg-vscode-bg">
      {diff.lines.map((line, idx) => (
        <div
          key={idx}
          onClick={() => onLineClick?.(line)}
          className={`flex min-h-[20px] cursor-pointer hover:brightness-110 ${getLineBgColor(line.change_type)}`}
        >
          {showLineNumbers && (
            <>
              <span
                className={`text-right pr-2 select-none ${getLineNumColor(line.change_type)}`}
                style={{ minWidth: lineNumWidth }}
              >
                {line.old_line_number || ''}
              </span>
              <span
                className={`text-right pr-2 border-r border-vscode-border select-none ${getLineNumColor(line.change_type)}`}
                style={{ minWidth: lineNumWidth }}
              >
                {line.line_number || ''}
              </span>
            </>
          )}
          <span className={`pl-2 flex-1 ${getTextColor(line.change_type)}`}>
            {getChangePrefix(line.change_type)}
            {line.content || ' '}
          </span>
        </div>
      ))}
    </div>
  );
}

function getChangePrefix(type: string): string {
  switch (type) {
    case 'Added':
      return '+ ';
    case 'Removed':
      return '- ';
    default:
      return '  ';
  }
}

function getLineBgColor(type: string): string {
  switch (type) {
    case 'Added':
      return 'bg-green-900/30';
    case 'Removed':
      return 'bg-red-900/30';
    default:
      return '';
  }
}

function getLineNumColor(type: string): string {
  switch (type) {
    case 'Added':
      return 'text-green-500/50';
    case 'Removed':
      return 'text-red-500/50';
    default:
      return 'text-white/30';
  }
}

function getTextColor(type: string): string {
  switch (type) {
    case 'Added':
      return 'text-green-400';
    case 'Removed':
      return 'text-red-400';
    default:
      return 'text-white/80';
  }
}
