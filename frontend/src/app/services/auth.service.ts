import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface RegisterData {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
  bio: string;
}

export interface CurrentUser {
  token?: string;
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  bio: string;
  profileImageUrl?: string | null;
  role?: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/auth';

  registerWithImage(data: RegisterData, file?: File): Observable<any> {
    const formData = new FormData();
    formData.append('user', new Blob([JSON.stringify(data)], { type: 'application/json' }));
    if (file) {
      formData.append('image', file);
    }
    return this.http.post(`${this.apiUrl}/register`, formData);
  }

  login(identifier: string, password: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, { identifier, password });
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/logout`, {});
  }

  getProfileImageUrl(profileImageUrl?: string | null): string | null {
    if (!profileImageUrl) return null;
    if (profileImageUrl.startsWith('http')) return profileImageUrl;
    return `http://localhost:8080${profileImageUrl}`;
  }

  getToken(): string | null {
    return localStorage.getItem('auth_token');
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    return token !== null && token !== '';
  }

  getCurrentUser(): CurrentUser | null {
    const saved = localStorage.getItem('currentUser');
    if (!saved) return null;
    try {
      return JSON.parse(saved) as CurrentUser;
    } catch {
      return null;
    }
  }

  getCurrentUserId(): string | null {
    return this.getCurrentUser()?.id ?? null;
  }

  isAdmin(): boolean {
    return (this.getCurrentUser()?.role ?? 'USER').toUpperCase() === 'ADMIN';
  }

  updateStoredUser(partial: Partial<CurrentUser>) {
    const current = this.getCurrentUser();
    if (!current) return;
    localStorage.setItem('currentUser', JSON.stringify({ ...current, ...partial }));
  }

  clearSession() {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('currentUser');
  }
}
