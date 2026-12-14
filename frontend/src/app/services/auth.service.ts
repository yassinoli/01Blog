import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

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

  private tokenSignal = signal<string | null>(this.readValidTokenFromStorage());
  private userSignal = signal<CurrentUser | null>(this.readUserFromStorage());

  readonly currentUser = this.userSignal.asReadonly();

  registerWithImage(data: RegisterData, file?: File): Observable<any> {
    const formData = new FormData();
    formData.append('user', new Blob([JSON.stringify(data)], { type: 'application/json' }));
    if (file) {
      formData.append('image', file);
    }
    return this.http.post(`${this.apiUrl}/register`, formData);
  }

  login(identifier: string, password: string): Observable<CurrentUser> {
    return this.http.post<CurrentUser>(`${this.apiUrl}/login`, { identifier, password }).pipe(
      tap((response) => this.setSession(response))
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/logout`, {});
  }

  getProfileImageUrl(profileImageUrl?: string | null): string | null {
    if (!profileImageUrl) return null;
    if (profileImageUrl.startsWith('http')) return profileImageUrl;
    return `http://localhost:8080${profileImageUrl}`;
  }

  setSession(user: CurrentUser) {
    if (user.token) {
      localStorage.setItem('auth_token', user.token);
      this.tokenSignal.set(user.token);
    }
    localStorage.setItem('currentUser', JSON.stringify(user));
    this.userSignal.set(user);
  }

  getToken(): string | null {
    const token = this.tokenSignal();
    if (!token) return null;
    if (this.isTokenExpired(token)) {
      this.clearSession();
      return null;
    }
    return token;
  }

  isAuthenticated(): boolean {
    return this.getToken() !== null;
  }

  getCurrentUser(): CurrentUser | null {
    return this.userSignal();
  }

  getCurrentUserId(): string | null {
    return this.userSignal()?.id ?? null;
  }

  isAdmin(): boolean {
    return (this.userSignal()?.role ?? 'USER').toUpperCase() === 'ADMIN';
  }

  updateStoredUser(partial: Partial<CurrentUser>) {
    const current = this.userSignal();
    if (!current) return;
    const next = { ...current, ...partial };
    localStorage.setItem('currentUser', JSON.stringify(next));
    this.userSignal.set(next);
  }

  clearSession() {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('currentUser');
    this.tokenSignal.set(null);
    this.userSignal.set(null);
  }

  private readValidTokenFromStorage(): string | null {
    const token = localStorage.getItem('auth_token');
    if (!token) return null;
    if (this.isTokenExpired(token)) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('currentUser');
      return null;
    }
    return token;
  }

  private readUserFromStorage(): CurrentUser | null {
    if (!localStorage.getItem('auth_token')) return null;
    const saved = localStorage.getItem('currentUser');
    if (!saved) return null;
    try {
      return JSON.parse(saved) as CurrentUser;
    } catch {
      return null;
    }
  }

  private isTokenExpired(token: string): boolean {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(base64)) as { exp?: number };
      return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();
    } catch {
      return false;
    }
  }
}
