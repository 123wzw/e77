import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { File, Folder, FolderOpen, Plus, RefreshCw, Search, X } from 'lucide-react';
import clsx from 'clsx';
import { useEditorStore } from '../store';

interface FileItem {
  name: string;
  path: string;
  type: 'file' | 'directory';
  childrenCount?: number;
  size: number;
}

interface FlatItem extends FileItem {
  depth: number;
  parentPath: string | null;
  isExpanded: boolean;
  isLoaded: boolean;
}

const ITEM_HEIGHT = 24;
const PAGE_SIZE = 50;

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

export function ExplorerPanel() {
  const {
    currentRepo,
    currentFile,
    setCurrentFile,
    setFileContent,
    addLog,
  } = useEditorStore();

  const [items, setItems] = useState<Map<string, FileItem[]>>(new Map());
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [loadedFolders, setLoadedFolders] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(400);

  const debouncedSearch = useDebounce(searchQuery, 150);

  const loadDirectory = useCallback(
    async (directory: string = '', isInitial: boolean = false) => {
      if (!currentRepo) return;
      if (!isInitial && loadedFolders.has(directory)) return;

      try {
        const params = new URLSearchParams();
        if (directory) params.set('directory', directory);
        params.set('limit', String(PAGE_SIZE));

        const res = await fetch(
          `/api/repos/${currentRepo}/files?${params.toString()}`
        );
        const data = await res.json();

        const newItems = (data.files || []).map((f: any) => ({
          name: f.name,
          path: f.path,
          type: f.file_type as 'file' | 'directory',
          childrenCount: f.children_count,
          size: f.size,
        }));

        setItems((prev) => {
          const next = new Map(prev);
          next.set(directory || '/', newItems);
          return next;
        });

        setLoadedFolders((prev) => new Set(prev).add(directory));
      } catch (e) {
        if (!isInitial) {
          addLog(`Failed to load directory: ${directory || 'root'}`);
        }
      }
    },
    [currentRepo, loadedFolders, addLog]
  );

  useEffect(() => {
    if (currentRepo) {
      setLoading(true);
      loadDirectory('', true).finally(() => setLoading(false));
    } else {
      setItems(new Map());
      setExpandedFolders(new Set());
      setLoadedFolders(new Set());
    }
  }, [currentRepo]);

  const refresh = async () => {
    setLoading(true);
    setItems(new Map());
    setLoadedFolders(new Set());
    await loadDirectory('', true);
    setLoading(false);
  };

  const handleFileClick = async (path: string) => {
    if (!currentRepo) return;
    try {
      const res = await fetch(`/api/repos/${currentRepo}/files/${path}`);
      const data = await res.json();
      setCurrentFile(path);
      setFileContent(data.content || '');
    } catch (e) {
      addLog(`Failed to load ${path}`);
    }
  };

  const toggleFolder = async (path: string) => {
    const isExpanding = !expandedFolders.has(path);

    if (isExpanding) {
      setExpandedFolders((prev) => new Set(prev).add(path));
      if (!loadedFolders.has(path)) {
        await loadDirectory(path);
      }
    } else {
      setExpandedFolders((prev) => {
        const next = new Set(prev);
        next.delete(path);
        return next;
      });
    }
  };

  const createNewFile = async () => {
    if (!currentRepo) return;
    const name = prompt('Enter file name:');
    if (!name) return;

    try {
      const replicaId = useEditorStore.getState().replicaId;
      await fetch(`/api/repos/${currentRepo}/files`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path: name,
          content: '',
          replica_id: replicaId,
        }),
      });
      refresh();
      addLog(`Created ${name}`);
    } catch (e) {
      addLog('Failed to create file');
    }
  };

  const flatItems = useMemo(() => {
    const result: FlatItem[] = [];

    const traverse = (directory: string, depth: number, parentPath: string | null) => {
      const dirItems = items.get(directory || '/') || [];

      for (const item of dirItems) {
        const matchesSearch =
          !debouncedSearch ||
          item.name.toLowerCase().includes(debouncedSearch.toLowerCase());

        if (item.type === 'file' && matchesSearch) {
          result.push({
            ...item,
            depth,
            parentPath,
            isExpanded: false,
            isLoaded: true,
          });
        } else if (item.type === 'directory') {
          const isExpanded = expandedFolders.has(item.path);
          const isLoaded = loadedFolders.has(item.path);

          if (matchesSearch || isExpanded) {
            result.push({
              ...item,
              depth,
              parentPath,
              isExpanded,
              isLoaded,
            });

            if (isExpanded && isLoaded) {
              traverse(item.path, depth + 1, item.path);
            }
          }
        }
      }
    };

    traverse('', 0, null);
    return result;
  }, [items, expandedFolders, loadedFolders, debouncedSearch]);

  const visibleItems = useMemo(() => {
    const startIdx = Math.max(
      0,
      Math.floor(scrollTop / ITEM_HEIGHT) - 5
    );
    const endIdx = Math.min(
      flatItems.length,
      Math.ceil((scrollTop + containerHeight) / ITEM_HEIGHT) + 5
    );
    return flatItems.slice(startIdx, endIdx).map((item, idx) => ({
      ...item,
      visualIndex: startIdx + idx,
    }));
  }, [flatItems, scrollTop, containerHeight]);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerHeight(entry.contentRect.height);
      }
    });

    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, []);

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-2 py-1 border-b border-vscode-border">
        <span className="text-xs font-semibold uppercase text-white/50">
          {currentRepo || 'No Repository'}
        </span>
        <div className="flex gap-1">
          <button
            onClick={() => setShowSearch(!showSearch)}
            className={clsx(
              'p-1 hover:bg-white/10 rounded',
              showSearch && 'bg-white/10'
            )}
            title="Search"
          >
            <Search size={14} />
          </button>
          <button
            onClick={createNewFile}
            className="p-1 hover:bg-white/10 rounded"
            title="New File"
          >
            <Plus size={14} />
          </button>
          <button
            onClick={refresh}
            disabled={loading}
            className="p-1 hover:bg-white/10 rounded"
            title="Refresh"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {showSearch && (
        <div className="p-2 border-b border-vscode-border">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-2 top-1/2 -translate-y-1/2 text-white/40"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search files..."
              className="w-full pl-7 pr-6 py-1 bg-vscode-bg border border-vscode-border rounded text-sm focus:outline-none focus:border-vscode-accent"
              autoFocus
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-1 top-1/2 -translate-y-1/2 p-0.5 hover:bg-white/10 rounded"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>
      )}

      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-auto"
        onScroll={handleScroll}
      >
        {currentRepo ? (
          <div style={{ height: flatItems.length * ITEM_HEIGHT, position: 'relative' }}>
            {visibleItems.map((item) => (
              <div
                key={item.path}
                style={{
                  position: 'absolute',
                  top: item.visualIndex * ITEM_HEIGHT,
                  left: 0,
                  right: 0,
                  height: ITEM_HEIGHT,
                }}
              >
                <div
                  onClick={() =>
                    item.type === 'directory'
                      ? toggleFolder(item.path)
                      : handleFileClick(item.path)
                  }
                  className={clsx(
                    'h-full flex items-center gap-1 px-2 cursor-pointer text-sm',
                    currentFile === item.path
                      ? 'bg-vscode-accent/30 text-white'
                      : 'hover:bg-white/10'
                  )}
                  style={{ paddingLeft: `${item.depth * 12 + 8}px` }}
                >
                  {item.type === 'directory' ? (
                    item.isExpanded ? (
                      <FolderOpen
                        size={16}
                        className="text-yellow-400 flex-shrink-0"
                      />
                    ) : (
                      <Folder
                        size={16}
                        className="text-yellow-400 flex-shrink-0"
                      />
                    )
                  ) : (
                    <File size={16} className="text-blue-400 flex-shrink-0" />
                  )}
                  <span className="truncate">{item.name}</span>
                  {item.type === 'directory' && item.childrenCount != null && (
                    <span className="text-white/40 text-xs ml-auto">
                      {item.childrenCount}
                    </span>
                  )}
                </div>
              </div>
            ))}

            {loading && flatItems.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-white/40 text-sm">Loading...</span>
              </div>
            )}

            {!loading && flatItems.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-white/40 text-sm">
                {debouncedSearch ? 'No matches' : 'No files'}
              </span>
              </div>
            )}
          </div>
        ) : (
          <div className="px-3 py-2 text-sm text-white/50">
            Open a repository to view files
          </div>
        )}
      </div>
    </div>
  );
}
