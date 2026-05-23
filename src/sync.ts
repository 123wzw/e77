import { Operation } from './types';
import { db } from './db';
import { useEditorStore } from './store';

export class SyncManager {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private repoName: string | null = null;

  connect(repoName: string): void {
    this.repoName = repoName;
    this.establishConnection();
  }

  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    useEditorStore.getState().setConnected(false);
  }

  private establishConnection(): void {
    if (!this.repoName) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/sync/${this.repoName}`;

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        useEditorStore.getState().setConnected(true);
        useEditorStore.getState().addLog('WebSocket connected');
        this.sendHello();
        this.syncOfflineChanges();
      };

      this.ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          this.handleMessage(msg);
        } catch (e) {
          console.error('Failed to parse WS message', e);
        }
      };

      this.ws.onclose = () => {
        useEditorStore.getState().setConnected(false);
        useEditorStore.getState().addLog('WebSocket disconnected, reconnecting...');
        this.scheduleReconnect();
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error', error);
      };
    } catch (e) {
      console.error('Failed to connect WebSocket', e);
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.establishConnection();
    }, 3000);
  }

  private sendHello(): void {
    const replicaId = useEditorStore.getState().replicaId;
    this.send({
      type: 'Hello',
      replica_id: replicaId,
    });
  }

  private async handleMessage(msg: any): Promise<void> {
    switch (msg.type) {
      case 'Sync':
        this.applyRemoteOperations(msg.operations);
        break;
      case 'Operation':
        this.applyRemoteOperations([msg.operation]);
        break;
    }
  }

  private applyRemoteOperations(operations: Operation[]): void {
    const { currentFile, setFileContent, addLog } = useEditorStore.getState();

    for (const op of operations) {
      if (op.file_path === currentFile) {
        const currentContent = useEditorStore.getState().fileContent;
        const newContent = this.applyOperation(currentContent, op);
        setFileContent(newContent);
      }
    }

    if (operations.length > 0) {
      addLog(`Applied ${operations.length} remote operations`);
    }
  }

  private applyOperation(content: string, op: Operation): string {
    const opType = op.op_type as any;

    if (opType.type === 'Insert' || 'content' in opType) {
      const pos = opType.position || 0;
      const insertContent = opType.content || '';
      return content.slice(0, pos) + insertContent + content.slice(pos);
    }

    if (opType.type === 'Delete' || 'length' in opType) {
      const pos = opType.position || 0;
      const len = opType.length || 0;
      return content.slice(0, pos) + content.slice(pos + len);
    }

    return content;
  }

  sendOperation(op: Operation): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.send({
        type: 'Operation',
        operation: op,
      });
    }
  }

  private send(data: any): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  private async syncOfflineChanges(): Promise<void> {
    const unsynced = await db.getUnsyncedOperations();
    if (unsynced.length === 0) return;

    useEditorStore
      .getState()
      .addLog(`Syncing ${unsynced.length} offline operations...`);

    const operations = unsynced.map((u) => u.operation);
    this.send({
      type: 'Sync',
      operations,
    });

    await db.markOperationsSynced(unsynced.map((u) => u.id));
    useEditorStore.getState().addLog('Offline operations synced');
  }
}

export const syncManager = new SyncManager();
