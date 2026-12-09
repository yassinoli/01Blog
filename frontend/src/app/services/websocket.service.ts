import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface WsCommentEvent {
  postId: string;
  id: string;
  content: string;
  createdAt: string;
  authorId: string;
  authorUsername: string;
  authorProfileImageUrl?: string | null;
}

export interface WsNotificationEvent {
  id: string;
  actorId: string;
  actorUsername: string;
  actorProfileImageUrl?: string | null;
  postId?: string | null;
  postTitle?: string | null;
  type: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

@Injectable({
  providedIn: 'root',
})
export class WebSocketService {
  private socket: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private shouldReconnect = false;

  notifications$ = new Subject<WsNotificationEvent>();
  comments$ = new Subject<WsCommentEvent>();

  connect() {
    const token = localStorage.getItem('auth_token');
    if (!token) return;
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.shouldReconnect = true;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//localhost:8080/ws?token=${encodeURIComponent(token)}`;

    try {
      this.socket = new WebSocket(wsUrl);
      this.socket.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (parsed.type === 'NOTIFICATION' && parsed.data) {
            this.notifications$.next(parsed.data as WsNotificationEvent);
          } else if (parsed.type === 'COMMENT' && parsed.data) {
            this.comments$.next(parsed.data as WsCommentEvent);
          }
        } catch {
          // ignore malformed payloads
        }
      };

      this.socket.onclose = () => {
        this.socket = null;
        if (this.shouldReconnect && localStorage.getItem('auth_token')) {
          this.reconnectTimer = setTimeout(() => this.connect(), 4000);
        }
      };

      this.socket.onerror = () => {
        this.socket?.close();
      };
    } catch {
      // ignore connection failures
    }
  }

  disconnect() {
    this.shouldReconnect = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }
}
