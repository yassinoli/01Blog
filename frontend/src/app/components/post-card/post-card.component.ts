import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AppComment, Post, ProfileService } from '../../pages/profile/profile.service';
import { AuthService } from '../../services/auth.service';
import { WebSocketService } from '../../services/websocket.service';

@Component({
  selector: 'app-post-card',
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe],
  template: `
    <article class="blog-card p-3 p-md-4 mb-3">
      <div class="d-flex align-items-center justify-content-between gap-2 mb-3">
        <a [routerLink]="['/profile', post.authorId]" class="d-flex align-items-center gap-2 text-decoration-none text-reset">
          @if (authorAvatarUrl) {
            <img [src]="authorAvatarUrl" [alt]="post.authorUsername" class="avatar-circle" />
          } @else {
            <span class="avatar-circle">{{ post.authorUsername[0] }}</span>
          }
          <div>
            <div class="fw-semibold lh-sm">
              @if (post.authorFirstName || post.authorLastName) {
                {{ post.authorFirstName }} {{ post.authorLastName }}
              } @else {
                &#64;{{ post.authorUsername }}
              }
            </div>
            <div class="small text-muted-custom">
              &#64;{{ post.authorUsername }} · {{ post.createdAt | date: 'medium' }}
            </div>
          </div>
        </a>

        <div class="d-flex align-items-center gap-2">
          @if (isOwner) {
            <button type="button" class="btn btn-sm btn-outline-secondary" (click)="startEdit()">
              Edit
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger" (click)="confirmDelete()">
              Delete
            </button>
          } @else {
            <button type="button" class="btn btn-sm btn-outline-warning" (click)="reportRequested.emit(post)">
              Report
            </button>
          }
        </div>
      </div>

      @if (editing) {
        <div class="p-3 rounded border bg-body-tertiary mb-3">
          <div class="mb-2">
            <label class="form-label small fw-semibold">Title</label>
            <input type="text" class="form-control" [(ngModel)]="editTitle" placeholder="Post title" />
          </div>
          <div class="mb-2">
            <label class="form-label small fw-semibold">Content</label>
            <textarea class="form-control" rows="3" [(ngModel)]="editContent" placeholder="Share your thoughts..."></textarea>
          </div>
          <div class="mb-2">
            <label class="form-label small fw-semibold">Replace media (image or video)</label>
            <input type="file" class="form-control form-control-sm" accept="image/*,video/*" (change)="onEditMediaSelected($event)" />
          </div>
          @if (editMediaPreview) {
            <div class="mb-2">
              @if (editMediaPreviewType === 'VIDEO') {
                <video [src]="editMediaPreview" controls class="w-100 rounded" style="max-height: 280px;"></video>
              } @else {
                <img [src]="editMediaPreview" alt="Preview" class="img-fluid rounded" style="max-height: 280px;" />
              }
            </div>
          } @else if (post.imageUrl && !removeExistingMedia) {
            <div class="form-check mb-2">
              <input class="form-check-input" type="checkbox" id="removeMedia-{{ post.id }}" [(ngModel)]="removeExistingMedia" />
              <label class="form-check-label small" for="removeMedia-{{ post.id }}">Remove existing media</label>
            </div>
          }
          <div class="d-flex gap-2 justify-content-end">
            <button type="button" class="btn btn-sm btn-outline-secondary" (click)="cancelEdit()">Cancel</button>
            <button
              type="button"
              class="btn btn-sm btn-accent"
              [disabled]="savingEdit || !editTitle.trim() || !editContent.trim()"
              (click)="saveEdit()"
            >
              {{ savingEdit ? 'Saving...' : 'Save Changes' }}
            </button>
          </div>
        </div>
      } @else {
        <h3 class="h5 fw-bold mb-2">{{ post.title }}</h3>
        <p class="mb-3" style="white-space: pre-wrap;">{{ post.content }}</p>

        @if (mediaUrl) {
          <div class="mb-3">
            @if (isVideo) {
              <video [src]="mediaUrl" controls class="w-100 rounded border bg-black" style="max-height: 460px;"></video>
            } @else {
              <img [src]="mediaUrl" [alt]="post.title" class="img-fluid rounded border w-100 object-fit-cover" style="max-height: 460px;" />
            }
          </div>
        }
      }

      <div class="d-flex flex-wrap align-items-center gap-2 pt-2 border-top">
        <button
          type="button"
          class="btn btn-sm"
          [class.btn-accent]="post.likedByMe"
          [class.btn-outline-secondary]="!post.likedByMe"
          (click)="toggleLike()"
        >
          {{ post.likedByMe ? '♥ Liked' : '♡ Like' }} ({{ post.likesCount ?? 0 }})
        </button>

        <button type="button" class="btn btn-sm btn-outline-secondary" (click)="toggleComments()">
          💬 Comments ({{ commentsCount }})
        </button>
      </div>

      @if (showComments) {
        <div class="mt-3 pt-3 border-top">
          @if (loadingComments) {
            <p class="small text-muted-custom mb-2">Loading comments...</p>
          } @else if (comments.length === 0) {
            <p class="small text-muted-custom mb-2">No comments yet. Start the discussion!</p>
          } @else {
            <div class="d-flex flex-column gap-2 mb-3">
              @for (comment of comments; track comment.id) {
                <div class="p-2 px-3 rounded border bg-body-tertiary">
                  <div class="d-flex justify-content-between align-items-center gap-2">
                    <a [routerLink]="['/profile', comment.authorId]" class="fw-semibold small text-decoration-none">
                      &#64;{{ comment.authorUsername }}
                    </a>
                    <div class="d-flex align-items-center gap-2">
                      <span class="text-muted-custom" style="font-size: 0.75rem;">
                        {{ comment.createdAt | date: 'short' }}
                      </span>
                      @if (canDeleteComment(comment)) {
                        <button
                          type="button"
                          class="btn btn-link btn-sm text-danger p-0 text-decoration-none"
                          (click)="deleteComment(comment)"
                        >
                          Delete
                        </button>
                      }
                    </div>
                  </div>
                  <p class="mb-0 small mt-1" style="white-space: pre-wrap;">{{ comment.content }}</p>
                </div>
              }
            </div>
          }

          <div class="input-group input-group-sm">
            <input
              type="text"
              class="form-control"
              [(ngModel)]="newCommentText"
              placeholder="Write a comment..."
              (keyup.enter)="addComment()"
            />
            <button
              type="button"
              class="btn btn-accent"
              [disabled]="!newCommentText.trim()"
              (click)="addComment()"
            >
              Send
            </button>
          </div>
        </div>
      }
    </article>
  `,
})
export class PostCardComponent implements OnInit, OnDestroy {
  private profileService = inject(ProfileService);
  private authService = inject(AuthService);
  private wsService = inject(WebSocketService);

  @Input({ required: true }) post!: Post;
  @Output() deleted = new EventEmitter<string>();
  @Output() updated = new EventEmitter<Post>();
  @Output() reportRequested = new EventEmitter<Post>();

  comments: AppComment[] = [];
  showComments = false;
  loadingComments = false;
  newCommentText = '';

  editing = false;
  editTitle = '';
  editContent = '';
  editMediaFile: File | null = null;
  editMediaPreview: string | null = null;
  editMediaPreviewType: 'IMAGE' | 'VIDEO' = 'IMAGE';
  removeExistingMedia = false;
  savingEdit = false;

  private wsSub?: Subscription;

  ngOnInit() {
    this.wsSub = this.wsService.comments$.subscribe((evt) => {
      if (evt.postId !== this.post.id) return;
      const exists = this.comments.some((c) => c.id === evt.id);
      if (!exists) {
        this.comments = [
          ...this.comments,
          {
            id: evt.id,
            content: evt.content,
            createdAt: evt.createdAt,
            authorId: evt.authorId,
            authorUsername: evt.authorUsername,
            authorProfileImageUrl: evt.authorProfileImageUrl,
          },
        ];
        this.post.commentsCount = (this.post.commentsCount ?? 0) + 1;
      }
    });
  }

  ngOnDestroy() {
    this.wsSub?.unsubscribe();
    if (this.editMediaPreview) {
      URL.revokeObjectURL(this.editMediaPreview);
    }
  }

  get isOwner(): boolean {
    return this.post.authorId === this.authService.getCurrentUserId();
  }

  get authorAvatarUrl(): string | null {
    return this.profileService.getImageUrl(this.post.authorProfileImageUrl);
  }

  get mediaUrl(): string | null {
    return this.profileService.getMediaUrl(this.post.imageUrl);
  }

  get isVideo(): boolean {
    if (this.post.mediaType === 'VIDEO') return true;
    const url = (this.post.imageUrl ?? '').toLowerCase();
    return url.endsWith('.mp4') || url.endsWith('.webm') || url.endsWith('.ogg') || url.endsWith('.mov');
  }

  get commentsCount(): number {
    if (this.showComments || this.comments.length > 0) {
      return Math.max(this.comments.length, this.post.commentsCount ?? 0);
    }
    return this.post.commentsCount ?? 0;
  }

  toggleLike() {
    if (this.post.likedByMe) {
      this.profileService.unlikePost(this.post.id).subscribe({
        next: () => {
          this.post.likedByMe = false;
          this.post.likesCount = Math.max(0, (this.post.likesCount ?? 1) - 1);
        },
      });
    } else {
      this.profileService.likePost(this.post.id).subscribe({
        next: () => {
          this.post.likedByMe = true;
          this.post.likesCount = (this.post.likesCount ?? 0) + 1;
        },
      });
    }
  }

  toggleComments() {
    this.showComments = !this.showComments;
    if (this.showComments && this.comments.length === 0) {
      this.loadingComments = true;
      this.profileService.getComments(this.post.id).subscribe({
        next: (list) => {
          this.comments = list;
          this.post.commentsCount = list.length;
          this.loadingComments = false;
        },
        error: () => {
          this.loadingComments = false;
        },
      });
    }
  }

  addComment() {
    const content = this.newCommentText.trim();
    if (!content) return;
    this.profileService.addComment(this.post.id, content).subscribe({
      next: (created) => {
        if (!this.comments.some((c) => c.id === created.id)) {
          this.comments = [...this.comments, created];
          this.post.commentsCount = this.comments.length;
        }
        this.newCommentText = '';
      },
    });
  }

  canDeleteComment(comment: AppComment): boolean {
    const currentId = this.authService.getCurrentUserId();
    return comment.authorId === currentId || this.isOwner || this.authService.isAdmin();
  }

  deleteComment(comment: AppComment) {
    this.profileService.deleteComment(comment.id).subscribe({
      next: () => {
        this.comments = this.comments.filter((c) => c.id !== comment.id);
        this.post.commentsCount = this.comments.length;
      },
    });
  }

  startEdit() {
    this.editing = true;
    this.editTitle = this.post.title;
    this.editContent = this.post.content;
    this.editMediaFile = null;
    this.editMediaPreview = null;
    this.removeExistingMedia = false;
  }

  cancelEdit() {
    this.editing = false;
    if (this.editMediaPreview) {
      URL.revokeObjectURL(this.editMediaPreview);
      this.editMediaPreview = null;
    }
  }

  onEditMediaSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (this.editMediaPreview) {
      URL.revokeObjectURL(this.editMediaPreview);
    }
    this.editMediaFile = file;
    this.editMediaPreviewType = file.type.startsWith('video/') ? 'VIDEO' : 'IMAGE';
    this.editMediaPreview = URL.createObjectURL(file);
  }

  saveEdit() {
    const title = this.editTitle.trim();
    const content = this.editContent.trim();
    if (!title || !content) return;
    this.savingEdit = true;
    this.profileService
      .updatePost(this.post.id, title, content, this.editMediaFile, this.removeExistingMedia)
      .subscribe({
        next: (updated) => {
          Object.assign(this.post, updated);
          this.savingEdit = false;
          this.cancelEdit();
          this.updated.emit(updated);
        },
        error: () => {
          this.savingEdit = false;
        },
      });
  }

  confirmDelete() {
    if (!confirm('Delete this post?')) return;
    this.profileService.deletePost(this.post.id).subscribe({
      next: () => this.deleted.emit(this.post.id),
    });
  }
}
