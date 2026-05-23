import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { Operation, Commit, RepositoryStatus } from './types';

interface EditorState {
  replicaId: string;
  currentRepo: string | null;
  currentFile: string | null;
  fileContent: string;
  files: string[];
  isOnline: boolean;
  isConnected: boolean;
  pendingOperations: Operation[];
  commits: Commit[];
  status: RepositoryStatus | null;
  localChanges: Map<string, Operation[]>;
  logs: string[];

  setCurrentRepo: (repo: string | null) => void;
  setCurrentFile: (file: string | null) => void;
  setFileContent: (content: string) => void;
  setFiles: (files: string[]) => void;
  setOnline: (online: boolean) => void;
  setConnected: (connected: boolean) => void;
  addPendingOperation: (op: Operation) => void;
  clearPendingOperations: () => void;
  setCommits: (commits: Commit[]) => void;
  setStatus: (status: RepositoryStatus | null) => void;
  addLocalChange: (file: string, op: Operation) => void;
  clearLocalChanges: (file: string) => void;
  addLog: (log: string) => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  replicaId: uuidv4(),
  currentRepo: null,
  currentFile: null,
  fileContent: '',
  files: [],
  isOnline: navigator.onLine,
  isConnected: false,
  pendingOperations: [],
  commits: [],
  status: null,
  localChanges: new Map(),
  logs: [],

  setCurrentRepo: (repo) => set({ currentRepo: repo }),
  setCurrentFile: (file) => set({ currentFile: file }),
  setFileContent: (content) => set({ fileContent: content }),
  setFiles: (files) => set({ files }),
  setOnline: (online) => set({ isOnline: online }),
  setConnected: (connected) => set({ isConnected: connected }),
  addPendingOperation: (op) =>
    set((state) => ({
      pendingOperations: [...state.pendingOperations, op],
    })),
  clearPendingOperations: () => set({ pendingOperations: [] }),
  setCommits: (commits) => set({ commits }),
  setStatus: (status) => set({ status }),
  addLocalChange: (file, op) =>
    set((state) => {
      const newChanges = new Map(state.localChanges);
      const fileOps = newChanges.get(file) || [];
      fileOps.push(op);
      newChanges.set(file, fileOps);
      return { localChanges: newChanges };
    }),
  clearLocalChanges: (file) =>
    set((state) => {
      const newChanges = new Map(state.localChanges);
      newChanges.delete(file);
      return { localChanges: newChanges };
    }),
  addLog: (log) =>
    set((state) => ({
      logs: [...state.logs.slice(-100), log],
    })),
}));
