import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Post, Profile } from '../pages/profile/profile.service';

export interface AdminStats {
  totalUsers: number;
  bannedUsers: number;
  totalPosts: number;
  hiddenPosts: number;
  pendingReports: number;
  totalReports: number;
}

export interface AdminReport {
  id: string;
  reporterId: string;
  reporterUsername: string;
  reportedUserId: string;
  reportedUsername: string;
  reportedUserBanned: boolean;
  reportedPostId?: string | null;
  reportedPostTitle?: string | null;
  reportedPostHidden: boolean;
  reason: string;
  status: 'PENDING' | 'RESOLVED' | 'DISMISSED';
  adminNote?: string | null;
  createdAt: string;
  resolvedAt?: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class AdminService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/admin';

  getStats(): Observable<AdminStats> {
    return this.http.get<AdminStats>(`${this.apiUrl}/stats`);
  }

  getUsers(): Observable<Profile[]> {
    return this.http.get<Profile[]>(`${this.apiUrl}/users`);
  }

  setUserBan(userId: string, banned: boolean): Observable<Profile> {
    return this.http.patch<Profile>(`${this.apiUrl}/users/${userId}/ban`, { banned });
  }

  setUserRole(userId: string, role: 'USER' | 'ADMIN'): Observable<Profile> {
    return this.http.patch<Profile>(`${this.apiUrl}/users/${userId}/role`, { role });
  }

  deleteUser(userId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/users/${userId}`);
  }

  getPosts(): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.apiUrl}/posts`);
  }

  setPostHidden(postId: string, hidden: boolean): Observable<Post> {
    return this.http.patch<Post>(`${this.apiUrl}/posts/${postId}/hide`, { hidden });
  }

  deletePost(postId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/posts/${postId}`);
  }

  getReports(): Observable<AdminReport[]> {
    return this.http.get<AdminReport[]>(`${this.apiUrl}/reports`);
  }

  handleReport(
    reportId: string,
    action: 'DISMISS' | 'RESOLVE' | 'BAN_USER' | 'DELETE_USER' | 'HIDE_POST' | 'DELETE_POST',
    adminNote?: string
  ): Observable<AdminReport> {
    return this.http.patch<AdminReport>(`${this.apiUrl}/reports/${reportId}`, { action, adminNote });
  }
}
