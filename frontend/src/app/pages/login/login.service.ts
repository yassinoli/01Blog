import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface loginData {
  identifier: string;
  password: string;
}

@Injectable({
  providedIn: 'root',
})
export class LoginService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/auth/login'; // Backend endpoint

  loginUser(data: loginData): Observable<any> {
    return this.http.post(this.apiUrl, data);
  }
}
