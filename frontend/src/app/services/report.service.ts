import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface CreateReportPayload {
  reportedUserId: string;
  reportedPostId?: string | null;
  reason: string;
}

@Injectable({
  providedIn: 'root',
})
export class ReportService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/reports';

  submitReport(payload: CreateReportPayload): Observable<any> {
    return this.http.post(this.apiUrl, payload);
  }
}
