import {
  Component,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  computed,
  inject,
  signal,
} from '@angular/core';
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
    @if (postState(); as p) {
      <article class="blog-card p-3 p-md-4 mb-3">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <a [routerLink]="['/profile', p.authorId]" class="d-flex align-items-center gap-2 text-decoration-none text-reset min-w-0">
            @if (authorAvatarUrl()) {
              <img [src]="authorAvatarUrl()" [alt]="p.authorUsername" class="avatar-circle" />
            } @else {
              <span class="avatar-circle">{{ authorInitial() }}</span>
            }
            <div class="text-break">
              <div class="fw-semibold lh-sm">
                @if (p.authorFirstName || p.authorLastName) {
                  {{ p.authorFirstName }} {{ p.authorLastName }}
                } @else {
                  &#64;{{ p.authorUsername }}
                }
              </div>
              <div class="small text-muted-custom">
                &#64;{{ p.authorUsername }} · {{ p.createdAt | date: 'medium' }}
              </div>
            </div>
          </a>

          <div class="d-flex align-items-center gap-2">
            @if (isOwner()) {
              @if (confirmingDelete()) {
                <span class="small text-danger fw-semibold">Delete?</span>
                <button
                  type="button"
                  class="btn btn-sm btn-danger"
                  [disabled]="deleting()"
                  (click)="executeDelete()"
                >
                  {{ deleting() ? 'Deleting...' : 'Confirm' }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary"
                  [disabled]="deleting()"
                  (click)="confirmingDelete.set(false)"
                >
                  Cancel
                </button>
              } @else {
                <button type="button" class="btn btn-sm btn-outline-secondary" (click)="startEdit()">
                  Edit
                </button>
                <button type="button" class="btn btn-sm btn-outline-danger" (click)="confirmingDelete.set(true)">
                  Delete
                </button>
              }
            } @else {
              <button type="button" class="btn btn-sm btn-outline-warning" (click)="reportRequested.emit(p)">
                Report
              </button>
            }
          </div>
        </div>

        @if (actionError()) {
          <div class="alert alert-danger py-2 small mb-3">{{ actionError() }}</div>
        }

        @if (editing()) {
          <div class="p-3 rounded border bg-body-tertiary mb-3">
            <div class="mb-2">
              <label class="form-label small fw-semibold">Title</label>
              <input
                type="text"
                class="form-control"
                [ngModel]="editTitle()"
                (ngModelChange)="editTitle.set($event)"
                placeholder="Post title"
              />
            </div>
            <div class="mb-2">
              <label class="form-label small fw-semibold">Content</label>
              <textarea
                class="form-control"
                rows="3"
                [ngModel]="editContent()"
                (ngModelChange)="editContent.set($event)"
                placeholder="Share your thoughts..."
              ></textarea>
            </div>
            <div class="mb-2">
              <label class="form-label small fw-semibold">Replace media (image or video)</label>
              <input
                type="file"
                class="form-control form-control-sm"
                accept="image/*,video/*"
                (change)="onEditMediaSelected($event)"
              />
            </div>
            @if (editMediaPreview()) {
              <div class="mb-2">
                @if (editMediaPreviewType() === 'VIDEO') {
                  <video [src]="editMediaPreview()" controls class="w-100 rounded" style="max-height: 280px;"></video>
                } @else {
                  <img [src]="editMediaPreview()" alt="Preview" class="img-fluid rounded" style="max-height: 280px;" />
                }
              </div>
            } @else if (p.imageUrl && !removeExistingMedia()) {
              <div class="form-check mb-2">
                <input
                  class="form-check-input"
                  type="checkbox"
                  id="removeMedia-{{ p.id }}"
                  [ngModel]="removeExistingMedia()"
                  (ngModelChange)="removeExistingMedia.set($event)"
                />
                <label class="form-check-label small" for="removeMedia-{{ p.id }}">Remove existing media</label>
              </div>
            }
            @if (editError()) {
              <div class="alert alert-danger py-2 small mb-2">{{ editError() }}</div>
            }
            <div class="d-flex gap-2 justify-content-end">
              <button type="button" class="btn btn-sm btn-outline-secondary" [disabled]="savingEdit()" (click)="cancelEdit()">
                Cancel
              </button>
              <button
                type="button"
                class="btn btn-sm btn-accent"
                [disabled]="savingEdit() || !editTitle().trim() || !editContent().trim()"
                (click)="saveEdit()"
              >
                {{ savingEdit() ? 'Saving...' : 'Save Changes' }}
              </button>
            </div>
          </div>
        } @else {
          <h3 class="h5 fw-bold mb-2 text-break">{{ p.title }}</h3>
          <p class="mb-3 text-break" style="white-space: pre-wrap;">{{ p.content }}</p>

          @if (mediaUrl()) {
            <div class="mb-3">
              @if (isVideo()) {
                <video [src]="mediaUrl()" controls class="w-100 rounded border bg-black" style="max-height: 460px;"></video>
              } @else {
                <img [src]="mediaUrl()" [alt]="p.title" class="img-fluid rounded border w-100 object-fit-cover" style="max-height: 460px;" />
              }
            </div>
          }
        }

        <div class="d-flex flex-wrap align-items-center gap-2 pt-2 border-top">
          <button
            type="button"
            class="btn btn-sm"
            [class.btn-accent]="p.likedByMe"
            [class.btn-outline-secondary]="!p.likedByMe"
            [disabled]="liking()"
            (click)="toggleLike()"
          >
            {{ p.likedByMe ? '♥ Liked' : '♡ Like' }} ({{ p.likesCount ?? 0 }})
          </button>

          <button type="button" class="btn btn-sm btn-outline-secondary" (click)="toggleComments()">
            💬 Comments ({{ commentsCount() }})
          </button>
        </div>

        @if (showComments()) {
          <div class="mt-3 pt-3 border-top">
            @if (loadingComments()) {
              <p class="small text-muted-custom mb-2">Loading comments...</p>
            } @else if (comments().length === 0) {
              <p class="small text-muted-custom mb-2">No comments yet. Start the discussion!</p>
            } @else {
              <div class="d-flex flex-column gap-2 mb-3">
                @for (comment of comments(); track comment.id) {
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
                    <p class="mb-0 small mt-1 text-break" style="white-space: pre-wrap;">{{ comment.content }}</p>
                  </div>
                }
              </div>
            }

            <div class="input-group input-group-sm">
              <input
                type="text"
                class="form-control"
                [ngModel]="newCommentText()"
                (ngModelChange)="newCommentText.set($event)"
                placeholder="Write a comment..."
                [disabled]="submittingComment()"
                (keyup.enter)="addComment()"
              />
              <button
                type="button"
                class="btn btn-accent"
                [disabled]="submittingComment() || !newCommentText().trim()"
                (click)="addComment()"
              >
                {{ submittingComment() ? 'Sending...' : 'Send' }}
              </button>
            </div>
          </div>
        }
      </article>
    }
  `,
})
export class PostCardComponent implements OnInit, OnDestroy {
  private profileService = inject(ProfileService);
  private authService = inject(AuthService);
  private wsService = inject(WebSocketService);

  postState = signal<Post | null>(null);
  private currentPostId: string | null = null;
  private seenWsCommentIds = new Set<string>();

  @Input({ required: true })
  set post(value: Post) {
    if (value.id !== this.currentPostId) {
      this.currentPostId = value.id;
      this.comments.set([]);
      this.commentsLoaded.set(false);
      this.showComments.set(false);
      this.loadingComments.set(false);
      this.newCommentText.set('');
      this.confirmingDelete.set(false);
      this.actionError.set('');
      this.seenWsCommentIds.clear();
      this.cancelEdit();
    }
    this.postState.set(value);
  }

  get post(): Post {
    return this.postState()!;
  }

  @Output() deleted = new EventEmitter<string>();
  @Output() updated = new EventEmitter<Post>();
  @Output() reportRequested = new EventEmitter<Post>();

  comments = signal<AppComment[]>([]);
  commentsLoaded = signal(false);
  showComments = signal(false);
  loadingComments = signal(false);
  newCommentText = signal('');
  submittingComment = signal(false);
  liking = signal(false);

  editing = signal(false);
  editTitle = signal('');
  editContent = signal('');
  editMediaFile = signal<File | null>(null);
  editMediaPreview = signal<string | null>(null);
  editMediaPreviewType = signal<'IMAGE' | 'VIDEO'>('IMAGE');
  removeExistingMedia = signal(false);
  savingEdit = signal(false);
  editError = signal('');

  confirmingDelete = signal(false);
  deleting = signal(false);
  actionError = signal('');

  isOwner = computed(() => {
    const p = this.postState();
    return !!p && p.authorId === this.authService.getCurrentUserId();
  });

  authorInitial = computed(() => {
    const username = this.postState()?.authorUsername ?? '';
    return username ? username[0].toUpperCase() : '?';
  });

  authorAvatarUrl = computed(() => this.profileService.getImageUrl(this.postState()?.authorProfileImageUrl));

  mediaUrl = computed(() => this.profileService.getMediaUrl(this.postState()?.imageUrl));

  isVideo = computed(() => {
    const p = this.postState();
    if (!p) return false;
    if (p.mediaType === 'VIDEO') return true;
    const url = (p.imageUrl ?? '').toLowerCase();
    return url.endsWith('.mp4') || url.endsWith('.webm') || url.endsWith('.ogg') || url.endsWith('.mov');
  });

  commentsCount = computed(() => {
    const p = this.postState();
    if (!p) return 0;
    if (this.commentsLoaded()) {
      return this.comments().length;
    }
    return p.commentsCount ?? 0;
  });

  private wsSub?: Subscription;

  ngOnInit() {
    this.wsSub = this.wsService.comments$.subscribe((evt) => {
      const p = this.postState();
      if (!p || evt.postId !== p.id) return;

      if (this.commentsLoaded()) {
        const exists = this.comments().some((c) => c.id === evt.id);
        if (!exists) {
          this.comments.update((list) => [
            ...list,
            {
              id: evt.id,
              content: evt.content,
              createdAt: evt.createdAt,
              authorId: evt.authorId,
              authorUsername: evt.authorUsername,
              authorProfileImageUrl: evt.authorProfileImageUrl,
            },
          ]);
          this.postState.update((curr) =>
            curr ? { ...curr, commentsCount: (curr.commentsCount ?? 0) + 1 } : curr
          );
        }
      } else if (!this.seenWsCommentIds.has(evt.id)) {
        this.seenWsCommentIds.add(evt.id);
        this.postState.update((curr) =>
          curr ? { ...curr, commentsCount: (curr.commentsCount ?? 0) + 1 } : curr
        );
      }
    });
  }

  ngOnDestroy() {
    this.wsSub?.unsubscribe();
    const preview = this.editMediaPreview();
    if (preview) {
      URL.revokeObjectURL(preview);
    }
  }

  toggleLike() {
    const p = this.postState();
    if (!p || this.liking()) return;
    this.liking.set(true);
    this.actionError.set('');

    if (p.likedByMe) {
      this.profileService.unlikePost(p.id).subscribe({
        next: () => {
          this.postState.update((curr) =>
            curr
              ? { ...curr, likedByMe: false, likesCount: Math.max(0, (curr.likesCount ?? 1) - 1) }
              : curr
          );
          const next = this.postState();
          if (next) this.updated.emit(next);
          this.liking.set(false);
        },
        error: () => {
          this.liking.set(false);
          this.actionError.set('Could not update like status.');
        },
      });
    } else {
      this.profileService.likePost(p.id).subscribe({
        next: () => {
          this.postState.update((curr) =>
            curr ? { ...curr, likedByMe: true, likesCount: (curr.likesCount ?? 0) + 1 } : curr
          );
          const next = this.postState();
          if (next) this.updated.emit(next);
          this.liking.set(false);
        },
        error: () => {
          this.liking.set(false);
          this.actionError.set('Could not update like status.');
        },
      });
    }
  }

  toggleComments() {
    const p = this.postState();
    if (!p) return;
    const nextShow = !this.showComments();
    this.showComments.set(nextShow);
    if (nextShow && !this.commentsLoaded()) {
      this.loadingComments.set(true);
      this.profileService.getComments(p.id).subscribe({
        next: (list) => {
          this.comments.set(list);
          this.commentsLoaded.set(true);
          this.postState.update((curr) => (curr ? { ...curr, commentsCount: list.length } : curr));
          this.loadingComments.set(false);
        },
        error: () => {
          this.loadingComments.set(false);
          this.actionError.set('Failed to load comments.');
        },
      });
    }
  }

  addComment() {
    const p = this.postState();
    const content = this.newCommentText().trim();
    if (!p || !content || this.submittingComment()) return;

    this.submittingComment.set(true);
    this.actionError.set('');
    this.profileService.addComment(p.id, content).subscribe({
      next: (created) => {
        if (!this.comments().some((c) => c.id === created.id)) {
          this.comments.update((list) => [...list, created]);
          this.commentsLoaded.set(true);
          this.postState.update((curr) =>
            curr ? { ...curr, commentsCount: this.comments().length } : curr
          );
        }
        this.newCommentText.set('');
        this.submittingComment.set(false);
      },
      error: (err) => {
        this.submittingComment.set(false);
        this.actionError.set(err.error?.message || 'Failed to add comment.');
      },
    });
  }

  canDeleteComment(comment: AppComment): boolean {
    const currentId = this.authService.getCurrentUserId();
    return comment.authorId === currentId || this.isOwner() || this.authService.isAdmin();
  }

  deleteComment(comment: AppComment) {
    this.actionError.set('');
    this.profileService.deleteComment(comment.id).subscribe({
      next: () => {
        this.comments.update((list) => list.filter((c) => c.id !== comment.id));
        this.postState.update((curr) =>
          curr ? { ...curr, commentsCount: this.comments().length } : curr
        );
      },
      error: () => {
        this.actionError.set('Failed to delete comment.');
      },
    });
  }

  startEdit() {
    const p = this.postState();
    if (!p) return;
    this.editing.set(true);
    this.editTitle.set(p.title);
    this.editContent.set(p.content);
    this.editMediaFile.set(null);
    this.revokeEditPreview();
    this.removeExistingMedia.set(false);
    this.editError.set('');
  }

  cancelEdit() {
    this.editing.set(false);
    this.editMediaFile.set(null);
    this.editError.set('');
    this.revokeEditPreview();
  }

  onEditMediaSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.revokeEditPreview();
    this.editMediaFile.set(file);
    this.editMediaPreviewType.set(file.type.startsWith('video/') ? 'VIDEO' : 'IMAGE');
    this.editMediaPreview.set(URL.createObjectURL(file));
    input.value = '';
  }

  saveEdit() {
    const p = this.postState();
    const title = this.editTitle().trim();
    const content = this.editContent().trim();
    if (!p || !title || !content || this.savingEdit()) return;

    this.savingEdit.set(true);
    this.editError.set('');
    this.profileService
      .updatePost(p.id, title, content, this.editMediaFile(), this.removeExistingMedia())
      .subscribe({
        next: (updated) => {
          this.postState.set(updated);
          this.savingEdit.set(false);
          this.cancelEdit();
          this.updated.emit(updated);
        },
        error: (err) => {
          this.savingEdit.set(false);
          this.editError.set(err.error?.message || 'Could not update post.');
        },
      });
  }

  executeDelete() {
    const p = this.postState();
    if (!p || this.deleting()) return;
    this.deleting.set(true);
    this.actionError.set('');
    this.profileService.deletePost(p.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.confirmingDelete.set(false);
        this.deleted.emit(p.id);
      },
      error: (err) => {
        this.deleting.set(false);
        this.confirmingDelete.set(false);
        this.actionError.set(err.error?.message || 'Failed to delete post.');
      },
    });
  }

  private revokeEditPreview() {
    const preview = this.editMediaPreview();
    if (preview) {
      URL.revokeObjectURL(preview);
      this.editMediaPreview.set(null);
    }
  }
}
