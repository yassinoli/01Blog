import { Component, HostListener, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './services/auth.service';
import { AppNotification, NotificationService } from './services/notification.service';
import { ThemeService } from './services/theme.service';
import { WebSocketService } from './services/websocket.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, DatePipe],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class AppComponent implements OnInit {
  title = '01Blog';
  isAuthenticated = false;
  isAdmin = false;
  notificationsOpen = false;
  mobileMenuOpen = false;

  private router = inject(Router);
  private authService = inject(AuthService);
  private wsService = inject(WebSocketService);
  notificationService = inject(NotificationService);
  themeService = inject(ThemeService);

  constructor() {
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        this.notificationsOpen = false;
        this.mobileMenuOpen = false;
        this.syncAuthenticationState();
      });
  }

  ngOnInit() {
    this.syncAuthenticationState();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null;
    if (target && !target.closest('.notification-wrapper')) {
      this.notificationsOpen = false;
    }
  }

  toggleNotifications(event: MouseEvent) {
    event.stopPropagation();
    this.notificationsOpen = !this.notificationsOpen;
    if (this.notificationsOpen) {
      this.notificationService.loadNotifications();
    }
  }

  toggleReadStatus(notification: AppNotification, event: MouseEvent) {
    event.stopPropagation();
    if (notification.isRead) {
      this.notificationService.markAsUnread(notification.id).subscribe();
    } else {
      this.notificationService.markAsRead(notification.id).subscribe();
    }
  }

  openNotification(notification: AppNotification) {
    if (!notification.isRead) {
      this.notificationService.markAsRead(notification.id).subscribe();
    }
    this.notificationsOpen = false;
    this.router.navigate(['/profile', notification.actorId]);
  }

  markAllRead() {
    this.notificationService.markAllAsRead().subscribe();
  }

  logout() {
    this.authService.logout().subscribe({
      next: () => this.finishLogout(),
      error: () => this.finishLogout(),
    });
  }

  private finishLogout() {
    this.authService.clearSession();
    this.wsService.disconnect();
    this.notificationService.clear();
    this.isAuthenticated = false;
    this.isAdmin = false;
    this.notificationsOpen = false;
    this.router.navigate(['/login']);
  }

  private syncAuthenticationState() {
    const wasAuthenticated = this.isAuthenticated;
    this.isAuthenticated = this.authService.isAuthenticated();
    this.isAdmin = this.authService.isAdmin();

    if (this.isAuthenticated && !wasAuthenticated) {
      this.wsService.connect();
      this.notificationService.loadNotifications();
    } else if (this.isAuthenticated) {
      this.wsService.connect();
    } else if (!this.isAuthenticated && wasAuthenticated) {
      this.wsService.disconnect();
      this.notificationService.clear();
    }
  }
}

export { AppComponent as App };
