import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { AdminReport, AdminService, AdminStats } from '../../services/admin.service';
import { AuthService } from '../../services/auth.service';
import { Post, Profile } from '../profile/profile.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe],
  templateUrl: './admin.pages.html',
  styleUrls: ['./admin.pages.css'],
})
export class AdminComponent implements OnInit {
  private adminService = inject(AdminService);
  private authService = inject(AuthService);
  private destroyRef = inject(DestroyRef);

  activeTab = signal<'reports' | 'users' | 'posts'>('reports');
  stats = signal<AdminStats | null>(null);
  reports = signal<AdminReport[]>([]);
  users = signal<Profile[]>([]);
  posts = signal<Post[]>([]);

  reportFilter = signal<'ALL' | 'PENDING' | 'RESOLVED' | 'DISMISSED'>('ALL');
  userQuery = signal('');
  postQuery = signal('');

  loading = signal(true);
  feedbackMessage = signal('');
  errorMessage = signal('');

  filteredReports = computed(() => {
    const filter = this.reportFilter();
    const list = this.reports();
    if (filter === 'ALL') return list;
    return list.filter((r) => r.status === filter);
  });

  filteredUsers = computed(() => {
    const q = this.userQuery().trim().toLowerCase();
    const list = this.users();
    if (!q) return list;
    return list.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(q)
    );
  });

  filteredPosts = computed(() => {
    const q = this.postQuery().trim().toLowerCase();
    const list = this.posts();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        p.authorUsername.toLowerCase().includes(q)
    );
  });

  ngOnInit() {
    this.loadAll();
  }

  get currentUserId(): string | null {
    return this.authService.getCurrentUserId();
  }

  loadAll() {
    this.loading.set(true);
    let failed = false;

    forkJoin({
      stats: this.adminService.getStats().pipe(
        catchError(() => {
          failed = true;
          return of(null);
        })
      ),
      reports: this.adminService.getReports().pipe(
        catchError(() => {
          failed = true;
          return of([] as AdminReport[]);
        })
      ),
      users: this.adminService.getUsers().pipe(
        catchError(() => {
          failed = true;
          return of([] as Profile[]);
        })
      ),
      posts: this.adminService.getPosts().pipe(
        catchError(() => {
          failed = true;
          return of([] as Post[]);
        })
      ),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ stats, reports, users, posts }) => {
        if (stats) this.stats.set(stats);
        this.reports.set(reports);
        this.users.set(users);
        this.posts.set(posts);
        this.loading.set(false);
        if (failed) {
          this.errorMessage.set('Some admin data could not be loaded.');
        }
      });
  }

  handleReport(
    report: AdminReport,
    action: 'DISMISS' | 'RESOLVE' | 'BAN_USER' | 'DELETE_USER' | 'HIDE_POST' | 'DELETE_POST'
  ) {
    if (
      (action === 'DELETE_USER' || action === 'DELETE_POST' || action === 'BAN_USER') &&
      !confirm(`Confirm action "${action}" for @${report.reportedUsername}?`)
    ) {
      return;
    }

    this.clearMessages();
    this.adminService.handleReport(report.id, action).subscribe({
      next: () => {
        this.feedbackMessage.set(`Report action "${action}" applied.`);
        this.loadAll();
      },
      error: (err) => {
        this.errorMessage.set(err.error?.message || 'Action failed.');
      },
    });
  }

  toggleBan(user: Profile) {
    const nextBanned = !user.banned;
    const label = nextBanned ? 'ban' : 'unban';
    if (!confirm(`Are you sure you want to ${label} @${user.username}?`)) return;

    this.clearMessages();
    this.adminService.setUserBan(user.id, nextBanned).subscribe({
      next: (updated) => {
        this.users.update((list) =>
          list.map((u) => (u.id === user.id ? { ...u, banned: updated.banned } : u))
        );
        this.feedbackMessage.set(`@${user.username} is now ${updated.banned ? 'banned' : 'active'}.`);
        this.refreshStats();
      },
      error: (err) => {
        this.errorMessage.set(err.error?.message || 'Failed to update ban status.');
      },
    });
  }

  toggleRole(user: Profile) {
    const nextRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
    if (!confirm(`Change @${user.username}'s role to ${nextRole}?`)) return;

    this.clearMessages();
    this.adminService.setUserRole(user.id, nextRole).subscribe({
      next: (updated) => {
        this.users.update((list) =>
          list.map((u) => (u.id === user.id ? { ...u, role: updated.role } : u))
        );
        this.feedbackMessage.set(`@${user.username} role changed to ${updated.role}.`);
      },
      error: (err) => {
        this.errorMessage.set(err.error?.message || 'Failed to change role.');
      },
    });
  }

  deleteUser(user: Profile) {
    if (!confirm(`Permanently delete @${user.username} and all their content? This cannot be undone.`)) {
      return;
    }

    this.clearMessages();
    this.adminService.deleteUser(user.id).subscribe({
      next: () => {
        this.feedbackMessage.set(`Deleted user @${user.username}.`);
        this.loadAll();
      },
      error: (err) => {
        this.errorMessage.set(err.error?.message || 'Failed to delete user.');
      },
    });
  }

  togglePostHidden(post: Post) {
    const nextHidden = !post.hidden;
    this.clearMessages();
    this.adminService.setPostHidden(post.id, nextHidden).subscribe({
      next: (updated) => {
        this.posts.update((list) =>
          list.map((p) => (p.id === post.id ? { ...p, hidden: updated.hidden } : p))
        );
        this.feedbackMessage.set(`Post "${post.title}" is now ${updated.hidden ? 'hidden' : 'visible'}.`);
        this.refreshStats();
      },
      error: (err) => {
        this.errorMessage.set(err.error?.message || 'Failed to update post visibility.');
      },
    });
  }

  deletePost(post: Post) {
    if (!confirm(`Permanently delete post "${post.title}"?`)) return;

    this.clearMessages();
    this.adminService.deletePost(post.id).subscribe({
      next: () => {
        this.posts.update((list) => list.filter((p) => p.id !== post.id));
        this.feedbackMessage.set(`Deleted post "${post.title}".`);
        this.refreshStats();
      },
      error: (err) => {
        this.errorMessage.set(err.error?.message || 'Failed to delete post.');
      },
    });
  }

  private refreshStats() {
    this.adminService.getStats().subscribe({
      next: (stats) => this.stats.set(stats),
    });
  }

  private clearMessages() {
    this.feedbackMessage.set('');
    this.errorMessage.set('');
  }
}

export { AdminComponent as Admin };
