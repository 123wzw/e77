import { useState } from 'react';
import { Search } from 'lucide-react';
import { useEditorStore } from '../store';

export function SearchPanel() {
  const { currentRepo, files } = useEditorStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<string[]>([]);
  const [searching, setSearching] = useState(false);

  const handleSearch = () => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setSearching(true);
    setTimeout(() => {
      const filtered = files.filter((f) =>
        f.toLowerCase().includes(query.toLowerCase())
      );
      setResults(filtered);
      setSearching(false);
    }, 100);
  };

  return (
    <div className="h-full flex flex-col p-2">
      <div className="flex gap-2 mb-3">
        <div className="flex-1 relative">
          <Search
            size={14}
            className="absolute left-2 top-1/2 -translate-y-1/2 text-white/40"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Search files..."
            className="w-full pl-7 pr-2 py-1.5 bg-vscode-bg border border-vscode-border rounded text-sm focus:outline-none focus:border-vscode-accent"
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        {currentRepo ? (
          searching ? (
            <div className="text-sm text-white/50">Searching...</div>
          ) : results.length > 0 ? (
            <div className="space-y-1">
              {results.map((file) => (
                <div
                  key={file}
                  className="px-2 py-1 bg-white/5 rounded text-sm cursor-pointer hover:bg-white/10"
                >
                  {file}
                </div>
              ))}
            </div>
          ) : query ? (
            <div className="text-sm text-white/50">No results found</div>
          ) : (
            <div className="text-sm text-white/50">Enter a search term</div>
          )
        ) : (
          <div className="text-sm text-white/50">
            Open a repository to search
          </div>
        )}
      </div>
    </div>
  );
}
