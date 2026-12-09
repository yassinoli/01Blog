import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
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

  activeTab: 'reports' | 'users' | 'posts' = 'reports';
  stats: AdminStats | null = null;
  reports: AdminReport[] = [];
  users: Profile[] = [];
  posts: Post[] = [];

  reportFilter: 'ALL' | 'PENDING' | 'RESOLVED' | 'DISMISSED' = 'ALL';
  userQuery = '';
  postQuery = '';

  loading = true;
  feedbackMessage = '';
  errorMessage = '';

  ngOnInit() {
    this.loadAll();
  }

  get currentUserId(): string | null {
    return this.authService.getCurrentUserId();
  }

  get filteredReports(): AdminReport[] {
    if (this.reportFilter === 'ALL') return this.reports;
    return this.reports.filter((r) => r.status === this.reportFilter);
  }

  get filteredUsers(): Profile[] {
    const q = this.userQuery.trim().toLowerCase();
    if (!q) return this.users;
    return this.users.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(q)
    );
  }

  get filteredPosts(): Post[] {
    const q = this.postQuery.trim().toLowerCase();
    if (!q) return this.posts;
    return this.posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        p.authorUsername.toLowerCase().includes(q)
    );
  }

  loadAll() {
    this.loading = true;
    this.adminService.getStats().subscribe({
      next: (stats) => (this.stats = stats),
    });
    this.adminService.getReports().subscribe({
      next: (reports) => {
        this.reports = reports;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Failed to load admin data.';
        this.loading = false;
      },
    });
    this.adminService.getUsers().subscribe({
      next: (users) => (this.users = users),
    });
    this.adminService.getPosts().subscribe({
      next: (posts) => (this.posts = posts),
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
        this.feedbackMessage = `Report action "${action}" applied.`;
        this.loadAll();
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Action failed.';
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
        user.banned = updated.banned;
        this.feedbackMessage = `@${user.username} is now ${updated.banned ? 'banned' : 'active'}.`;
        this.refreshStats();
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Failed to update ban status.';
      },
    });
  }

  toggleRole(user: Profile) {
    const nextRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
    if (!confirm(`Change @${user.username}'s role to ${nextRole}?`)) return;

    this.clearMessages();
    this.adminService.setUserRole(user.id, nextRole).subscribe({
      next: (updated) => {
        user.role = updated.role;
        this.feedbackMessage = `@${user.username} role changed to ${updated.role}.`;
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Failed to change role.';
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
        this.feedbackMessage = `Deleted user @${user.username}.`;
        this.loadAll();
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Failed to delete user.';
      },
    });
  }

  togglePostHidden(post: Post) {
    const nextHidden = !post.hidden;
    this.clearMessages();
    this.adminService.setPostHidden(post.id, nextHidden).subscribe({
      next: (updated) => {
        post.hidden = updated.hidden;
        this.feedbackMessage = `Post "${post.title}" is now ${updated.hidden ? 'hidden' : 'visible'}.`;
        this.refreshStats();
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Failed to update post visibility.';
      },
    });
  }

  deletePost(post: Post) {
    if (!confirm(`Permanently delete post "${post.title}"?`)) return;

    this.clearMessages();
    this.adminService.deletePost(post.id).subscribe({
      next: () => {
        this.posts = this.posts.filter((p) => p.id !== post.id);
        this.feedbackMessage = `Deleted post "${post.title}".`;
        this.refreshStats();
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Failed to delete post.';
      },
    });
  }

  private refreshStats() {
    this.adminService.getStats().subscribe({
      next: (stats) => (this.stats = stats),
    });
  }

  private clearMessages() {
    this.feedbackMessage = '';
    this.errorMessage = '';
  }
}

export { AdminComponent as Admin };
