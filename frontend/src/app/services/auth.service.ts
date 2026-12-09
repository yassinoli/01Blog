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

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/auth';

  registerWithImage(data: RegisterData, file?: File): Observable<any> {
    const formData = new FormData();
    // Blob with application/json is required — a plain string hits the
    // backend 500 "Content-Type 'application/octet-stream' is not supported".
    // Do NOT set Content-Type manually, the browser sets multipart/form-data.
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
    return `http://localhost:8080${profileImageUrl}`;
  }
}
