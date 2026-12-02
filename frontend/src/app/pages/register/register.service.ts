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
export class RegisterService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/auth/register'; // Backend endpoint

  registerUser(data: RegisterData, file?: File): Observable<any> {
    const formData = new FormData();
    // Blob with application/json is required — a plain string hits the
    // backend 500 "Content-Type 'application/octet-stream' is not supported".
    // Do NOT set Content-Type manually, the browser sets multipart/form-data.
    formData.append('user', new Blob([JSON.stringify(data)], { type: 'application/json' }));
    if (file) {
      formData.append('image', file);
    }
    return this.http.post(this.apiUrl, formData);
  }
}
