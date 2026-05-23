import { openDB, IDBPDatabase } from 'idb';
import { Operation, Commit } from './types';

const DB_NAME = 'offlinegit-db';
const DB_VERSION = 1;

export interface DBOperation {
  id: string;
  replicaId: string;
  lamport: number;
  file: string;
  operation: Operation;
  synced: boolean;
  timestamp: number;
}

export interface DBFile {
  path: string;
  content: string;
  lastModified: number;
}

export interface DBCommit {
  id: string;
  commit: Commit;
  pushed: boolean;
}

class Database {
  private db: IDBPDatabase | null = null;

  async init(): Promise<void> {
    this.db = await openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('operations')) {
          const opStore = db.createObjectStore('operations', { keyPath: 'id' });
          opStore.createIndex('replicaId', 'replicaId');
          opStore.createIndex('synced', 'synced');
          opStore.createIndex('file', 'file');
        }

        if (!db.objectStoreNames.contains('files')) {
          db.createObjectStore('files', { keyPath: 'path' });
        }

        if (!db.objectStoreNames.contains('commits')) {
          db.createObjectStore('commits', { keyPath: 'id' });
        }
      },
    });
  }

  async saveOperation(op: DBOperation): Promise<void> {
    if (!this.db) await this.init();
    await this.db!.put('operations', op);
  }

  async getUnsyncedOperations(): Promise<DBOperation[]> {
    if (!this.db) await this.init();
    const tx = this.db!.transaction('operations', 'readonly');
    const index = tx.store.index('synced');
    const result = await index.getAll(IDBKeyRange.only(false));
    await tx.done;
    return result;
  }

  async markOperationsSynced(ids: string[]): Promise<void> {
    if (!this.db) await this.init();
    const tx = this.db!.transaction('operations', 'readwrite');
    for (const id of ids) {
      const op = await tx.store.get(id);
      if (op) {
        op.synced = true;
        await tx.store.put(op);
      }
    }
    await tx.done;
  }

  async saveFile(file: DBFile): Promise<void> {
    if (!this.db) await this.init();
    await this.db!.put('files', file);
  }

  async getFile(path: string): Promise<DBFile | undefined> {
    if (!this.db) await this.init();
    return this.db!.get('files', path);
  }

  async getAllFiles(): Promise<DBFile[]> {
    if (!this.db) await this.init();
    return this.db!.getAll('files');
  }

  async saveCommit(commit: DBCommit): Promise<void> {
    if (!this.db) await this.init();
    await this.db!.put('commits', commit);
  }

  async getUnpushedCommits(): Promise<DBCommit[]> {
    if (!this.db) await this.init();
    const tx = this.db!.transaction('commits', 'readonly');
    const all = await tx.store.getAll();
    await tx.done;
    return all.filter((c) => !c.pushed);
  }

  async markCommitsPushed(ids: string[]): Promise<void> {
    if (!this.db) await this.init();
    const tx = this.db!.transaction('commits', 'readwrite');
    for (const id of ids) {
      const commit = await tx.store.get(id);
      if (commit) {
        commit.pushed = true;
        await tx.store.put(commit);
      }
    }
    await tx.done;
  }

  async clearAll(): Promise<void> {
    if (!this.db) await this.init();
    const tx = this.db!.transaction(
      ['operations', 'files', 'commits'],
      'readwrite'
    );
    await tx.objectStore('operations').clear();
    await tx.objectStore('files').clear();
    await tx.objectStore('commits').clear();
    await tx.done;
  }
}

export const db = new Database();
