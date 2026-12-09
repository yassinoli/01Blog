import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReportService } from '../../services/report.service';

@Component({
  selector: 'app-report-modal',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (open) {
      <div class="modal-backdrop fade show" (click)="close()"></div>
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content blog-card">
            <div class="modal-header border-bottom">
              <h5 class="modal-title fw-bold">
                @if (step === 'confirm') {
                  Confirm Report Submission
                } @else {
                  Report &#64;{{ targetUsername }}
                }
              </h5>
              <button type="button" class="btn-close" aria-label="Close" (click)="close()"></button>
            </div>

            <div class="modal-body">
              @if (submittedSuccess) {
                <div class="alert alert-success mb-0">
                  Report submitted. Our moderation team will review it shortly.
                </div>
              } @else if (step === 'compose') {
                <p class="small text-muted-custom mb-2">
                  @if (postTitle) {
                    Reporting post <strong>"{{ postTitle }}"</strong> by &#64;{{ targetUsername }}.
                  } @else {
                    Reporting user <strong>&#64;{{ targetUsername }}</strong>.
                  }
                </p>
                <label class="form-label fw-semibold" for="reportReason">Reason for reporting</label>
                <textarea
                  id="reportReason"
                  class="form-control"
                  rows="4"
                  [(ngModel)]="reason"
                  placeholder="Describe the inappropriate or offensive behavior..."
                  maxlength="1000"
                ></textarea>
                @if (errorMessage) {
                  <div class="text-danger small mt-2">{{ errorMessage }}</div>
                }
              } @else {
                <div class="alert alert-warning">
                  <strong>Please confirm:</strong> Are you sure you want to submit this report against
                  <strong>&#64;{{ targetUsername }}</strong>?
                </div>
                <div class="p-3 rounded border bg-body-tertiary">
                  <div class="small text-muted-custom mb-1">Reason</div>
                  <div class="text-break">{{ reason }}</div>
                </div>
                @if (errorMessage) {
                  <div class="text-danger small mt-2">{{ errorMessage }}</div>
                }
              }
            </div>

            <div class="modal-footer border-top">
              @if (submittedSuccess) {
                <button type="button" class="btn btn-accent" (click)="close()">Done</button>
              } @else if (step === 'compose') {
                <button type="button" class="btn btn-outline-secondary" (click)="close()">Cancel</button>
                <button type="button" class="btn btn-danger" [disabled]="!reason.trim()" (click)="proceedToConfirm()">
                  Review Report
                </button>
              } @else {
                <button type="button" class="btn btn-outline-secondary" [disabled]="submitting" (click)="step = 'compose'">
                  Back
                </button>
                <button type="button" class="btn btn-danger" [disabled]="submitting" (click)="confirmSubmit()">
                  {{ submitting ? 'Submitting...' : 'Confirm & Submit Report' }}
                </button>
              }
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class ReportModalComponent {
  private reportService = inject(ReportService);

  @Input() open = false;
  @Input() targetUserId = '';
  @Input() targetUsername = '';
  @Input() postId?: string | null = null;
  @Input() postTitle?: string | null = null;
  @Output() closed = new EventEmitter<void>();

  reason = '';
  step: 'compose' | 'confirm' = 'compose';
  submitting = false;
  submittedSuccess = false;
  errorMessage = '';

  proceedToConfirm() {
    if (!this.reason.trim()) {
      this.errorMessage = 'Please provide a reason.';
      return;
    }
    this.errorMessage = '';
    this.step = 'confirm';
  }

  confirmSubmit() {
    if (!this.targetUserId || !this.reason.trim()) return;
    this.submitting = true;
    this.errorMessage = '';
    this.reportService
      .submitReport({
        reportedUserId: this.targetUserId,
        reportedPostId: this.postId ?? null,
        reason: this.reason.trim(),
      })
      .subscribe({
        next: () => {
          this.submitting = false;
          this.submittedSuccess = true;
        },
        error: (err) => {
          this.submitting = false;
          this.errorMessage = err.error?.message || 'Failed to submit report.';
        },
      });
  }

  close() {
    this.reason = '';
    this.step = 'compose';
    this.submitting = false;
    this.submittedSuccess = false;
    this.errorMessage = '';
    this.closed.emit();
  }
}
