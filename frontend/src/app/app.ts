import { Component, HostListener, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
export class AppComponent {
  title = '01Blog';

  private router = inject(Router);
  private authService = inject(AuthService);
  private wsService = inject(WebSocketService);
  notificationService = inject(NotificationService);
  themeService = inject(ThemeService);

  notificationsOpen = signal(false);
  mobileMenuOpen = signal(false);
  loggingOut = signal(false);

  isAuthenticated = computed(() => this.authService.isAuthenticated());
  isAdmin = computed(() => this.authService.isAdmin());
  currentUser = this.authService.currentUser;

  private wasAuthenticated = false;

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.notificationsOpen.set(false);
        this.mobileMenuOpen.set(false);
      });

    effect(() => {
      const authed = this.isAuthenticated();
      if (authed && !this.wasAuthenticated) {
        this.wasAuthenticated = true;
        this.wsService.connect();
        this.notificationService.loadNotifications();
      } else if (!authed && this.wasAuthenticated) {
        this.wasAuthenticated = false;
        this.notificationsOpen.set(false);
        this.mobileMenuOpen.set(false);
        this.wsService.disconnect();
        this.notificationService.clear();
      }
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null;
    if (target && !target.closest('.notification-wrapper')) {
      this.notificationsOpen.set(false);
    }
    if (target && !target.closest('.app-header')) {
      this.mobileMenuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey() {
    this.notificationsOpen.set(false);
    this.mobileMenuOpen.set(false);
  }

  toggleMobileMenu() {
    this.mobileMenuOpen.update((open) => !open);
  }

  toggleNotifications(event: MouseEvent) {
    event.stopPropagation();
    const next = !this.notificationsOpen();
    this.notificationsOpen.set(next);
    if (next) {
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
    this.notificationsOpen.set(false);
    this.router.navigate(['/profile', notification.actorId]);
  }

  markAllRead() {
    this.notificationService.markAllAsRead().subscribe();
  }

  logout() {
    if (this.loggingOut()) return;
    this.loggingOut.set(true);
    this.authService.logout().subscribe({
      next: () => this.finishLogout(),
      error: () => this.finishLogout(),
    });
  }

  private finishLogout() {
    this.loggingOut.set(false);
    this.authService.clearSession();
    this.router.navigate(['/login']);
  }
}

export { AppComponent as App };
