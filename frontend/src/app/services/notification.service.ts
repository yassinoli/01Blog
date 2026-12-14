import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';
import { WebSocketService } from './websocket.service';

export interface AppNotification {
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
export class NotificationService {
  private http = inject(HttpClient);
  private wsService = inject(WebSocketService);
  private apiUrl = 'http://localhost:8080/api/notifications';

  notifications = signal<AppNotification[]>([]);
  unreadCount = signal<number>(0);
  loading = signal<boolean>(false);

  constructor() {
    this.wsService.notifications$.subscribe((incoming) => {
      const exists = this.notifications().some((n) => n.id === incoming.id);
      if (!exists) {
        this.notifications.update((list) => [incoming, ...list]);
        if (!incoming.isRead) {
          this.unreadCount.update((c) => c + 1);
        }
      }
    });
  }

  loadNotifications() {
    this.loading.set(true);
    this.http.get<AppNotification[]>(this.apiUrl).subscribe({
      next: (list) => {
        this.notifications.set(list);
        this.unreadCount.set(list.filter((n) => !n.isRead).length);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  markAsRead(id: string) {
    return this.http.patch<AppNotification>(`${this.apiUrl}/${id}/read`, {}).pipe(
      tap((updated) => this.updateNotificationInState(updated))
    );
  }

  markAsUnread(id: string) {
    return this.http.patch<AppNotification>(`${this.apiUrl}/${id}/unread`, {}).pipe(
      tap((updated) => this.updateNotificationInState(updated))
    );
  }

  markAllAsRead() {
    return this.http.patch<void>(`${this.apiUrl}/read-all`, {}).pipe(
      tap(() => {
        this.notifications.update((list) => list.map((n) => ({ ...n, isRead: true })));
        this.unreadCount.set(0);
      })
    );
  }

  clear() {
    this.notifications.set([]);
    this.unreadCount.set(0);
    this.loading.set(false);
  }

  private updateNotificationInState(updated: AppNotification) {
    this.notifications.update((list) =>
      list.map((n) => (n.id === updated.id ? updated : n))
    );
    this.unreadCount.set(this.notifications().filter((n) => !n.isRead).length);
  }
}
