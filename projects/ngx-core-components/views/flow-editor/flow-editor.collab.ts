import type { FlowCollaborator, FlowGraph } from './flow-editor.util';

export type FlowCollabMessage =
  | { type: 'cursor'; peer: FlowCollaborator }
  | { type: 'graph'; senderId: string; graph: FlowGraph }
  | { type: 'leave'; peerId: string };

export interface NgxFlowCollabAdapter {
  readonly peerId: string;
  connect(): void;
  disconnect(): void;
  broadcastCursor(peer: FlowCollaborator): void;
  broadcastGraph(graph: FlowGraph): void;
  onCursors(cb: (cursors: FlowCollaborator[]) => void): () => void;
  onGraph(cb: (graph: FlowGraph) => void): () => void;
}

/**
 * Zero-dependency multi-tab collaboration adapter using the browser BroadcastChannel API.
 */
export class BroadcastChannelCollabAdapter implements NgxFlowCollabAdapter {
  readonly peerId: string;
  private channel: BroadcastChannel | null = null;
  private readonly peers = new Map<string, FlowCollaborator>();
  private readonly cursorListeners = new Set<(cursors: FlowCollaborator[]) => void>();
  private readonly graphListeners = new Set<(graph: FlowGraph) => void>();

  constructor(
    private readonly room = 'ngx-flow-room',
    peerId?: string
  ) {
    this.peerId = peerId ?? `peer-${Math.random().toString(36).slice(2, 9)}`;
  }

  connect(): void {
    if (typeof BroadcastChannel === 'undefined' || this.channel) return;
    this.channel = new BroadcastChannel(this.room);
    this.channel.onmessage = (event: MessageEvent<FlowCollabMessage>) => {
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'cursor' && msg.peer.id !== this.peerId) {
        this.peers.set(msg.peer.id, msg.peer);
        this.emitCursors();
      } else if (msg.type === 'leave') {
        this.peers.delete(msg.peerId);
        this.emitCursors();
      } else if (msg.type === 'graph' && msg.senderId !== this.peerId) {
        for (const cb of this.graphListeners) cb(msg.graph);
      }
    };
  }

  disconnect(): void {
    if (!this.channel) return;
    this.channel.postMessage({ type: 'leave', peerId: this.peerId } satisfies FlowCollabMessage);
    this.channel.close();
    this.channel = null;
    this.peers.clear();
  }

  broadcastCursor(peer: FlowCollaborator): void {
    this.channel?.postMessage({ type: 'cursor', peer: { ...peer, id: this.peerId } } satisfies FlowCollabMessage);
  }

  broadcastGraph(graph: FlowGraph): void {
    this.channel?.postMessage({ type: 'graph', senderId: this.peerId, graph } satisfies FlowCollabMessage);
  }

  onCursors(cb: (cursors: FlowCollaborator[]) => void): () => void {
    this.cursorListeners.add(cb);
    return () => this.cursorListeners.delete(cb);
  }

  onGraph(cb: (graph: FlowGraph) => void): () => void {
    this.graphListeners.add(cb);
    return () => this.graphListeners.delete(cb);
  }

  private emitCursors(): void {
    const list = Array.from(this.peers.values());
    for (const cb of this.cursorListeners) cb(list);
  }
}

/**
 * Zero-dependency WebSocket relay collaboration adapter.
 * Speaks the compact JSON `FlowCollabMessage` protocol (plug into any WS server / Yjs bridge).
 */
export class WebSocketCollabAdapter implements NgxFlowCollabAdapter {
  readonly peerId: string;
  private socket: WebSocket | null = null;
  private readonly peers = new Map<string, FlowCollaborator>();
  private readonly cursorListeners = new Set<(cursors: FlowCollaborator[]) => void>();
  private readonly graphListeners = new Set<(graph: FlowGraph) => void>();

  constructor(
    private readonly url: string,
    peerId?: string
  ) {
    this.peerId = peerId ?? `peer-${Math.random().toString(36).slice(2, 9)}`;
  }

  connect(): void {
    if (typeof WebSocket === 'undefined' || this.socket) return;
    this.socket = new WebSocket(this.url);
    this.socket.onmessage = event => {
      try {
        const msg = JSON.parse(String(event.data)) as FlowCollabMessage;
        if (msg.type === 'cursor' && msg.peer.id !== this.peerId) {
          this.peers.set(msg.peer.id, msg.peer);
          this.emitCursors();
        } else if (msg.type === 'leave') {
          this.peers.delete(msg.peerId);
          this.emitCursors();
        } else if (msg.type === 'graph' && msg.senderId !== this.peerId) {
          for (const cb of this.graphListeners) cb(msg.graph);
        }
      } catch {
        // Ignore malformed relay frames
      }
    };
  }

  disconnect(): void {
    if (!this.socket) return;
    if (this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type: 'leave', peerId: this.peerId } satisfies FlowCollabMessage));
    }
    this.socket.close();
    this.socket = null;
    this.peers.clear();
  }

  broadcastCursor(peer: FlowCollaborator): void {
    this.send({ type: 'cursor', peer: { ...peer, id: this.peerId } });
  }

  broadcastGraph(graph: FlowGraph): void {
    this.send({ type: 'graph', senderId: this.peerId, graph });
  }

  onCursors(cb: (cursors: FlowCollaborator[]) => void): () => void {
    this.cursorListeners.add(cb);
    return () => this.cursorListeners.delete(cb);
  }

  onGraph(cb: (graph: FlowGraph) => void): () => void {
    this.graphListeners.add(cb);
    return () => this.graphListeners.delete(cb);
  }

  private send(msg: FlowCollabMessage): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(msg));
    }
  }

  private emitCursors(): void {
    const list = Array.from(this.peers.values());
    for (const cb of this.cursorListeners) cb(list);
  }
}
