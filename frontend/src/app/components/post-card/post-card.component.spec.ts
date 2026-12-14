import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { PostCardComponent } from './post-card.component';
import { Post } from '../../pages/profile/profile.service';
import { AuthService } from '../../services/auth.service';
import { WebSocketService, WsCommentEvent, WsNotificationEvent } from '../../services/websocket.service';

class MockWebSocketService {
  notifications$ = new Subject<WsNotificationEvent>();
  comments$ = new Subject<WsCommentEvent>();
  connect = vi.fn();
  disconnect = vi.fn();
}

describe('PostCardComponent', () => {
  let httpMock: HttpTestingController;
  let wsService: MockWebSocketService;
  let authService: AuthService;

  const samplePost: Post = {
    id: 'p1',
    title: 'Learning Angular Signals',
    content: 'Zoneless works smoothly!',
    createdAt: '2026-12-14T10:00:00Z',
    authorId: 'u1',
    authorUsername: 'alice',
    authorFirstName: 'Alice',
    authorLastName: 'Smith',
    likesCount: 2,
    commentsCount: 1,
    likedByMe: false,
  };

  beforeEach(async () => {
    localStorage.clear();
    wsService = new MockWebSocketService();
    await TestBed.configureTestingModule({
      imports: [PostCardComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: WebSocketService, useValue: wsService },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    authService.setSession({
      token: 'tok',
      id: 'u1',
      username: 'alice',
      firstName: 'Alice',
      lastName: 'Smith',
      email: 'alice@01blog.com',
      bio: '',
      role: 'USER',
    });
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should update like state asynchronously without manual detectChanges', async () => {
    const fixture = TestBed.createComponent(PostCardComponent);
    fixture.componentRef.setInput('post', { ...samplePost });
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const likeBtn = Array.from(compiled.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Like')
    )!;
    expect(likeBtn.textContent).toContain('Like (2)');

    likeBtn.click();
    const req = httpMock.expectOne('http://localhost:8080/api/likes');
    expect(req.request.method).toBe('POST');
    req.flush({ liked: true });

    await fixture.whenStable();
    expect(likeBtn.textContent).toContain('Liked (3)');
  });

  it('should still load full comments when a WebSocket comment arrives before comments are opened', async () => {
    const fixture = TestBed.createComponent(PostCardComponent);
    fixture.componentRef.setInput('post', { ...samplePost });
    await fixture.whenStable();

    // Real-time comment arrives before user clicks Comments
    wsService.comments$.next({
      postId: 'p1',
      id: 'c2',
      content: 'Live WS comment',
      createdAt: '2026-12-14T10:05:00Z',
      authorId: 'u2',
      authorUsername: 'bob',
    });
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const commentsBtn = Array.from(compiled.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Comments')
    )!;
    expect(commentsBtn.textContent).toContain('Comments (2)');

    commentsBtn.click();
    const req = httpMock.expectOne('http://localhost:8080/api/comments/post/p1');
    req.flush([
      {
        id: 'c1',
        content: 'Existing server comment',
        createdAt: '2026-12-14T10:01:00Z',
        authorId: 'u3',
        authorUsername: 'charlie',
      },
      {
        id: 'c2',
        content: 'Live WS comment',
        createdAt: '2026-12-14T10:05:00Z',
        authorId: 'u2',
        authorUsername: 'bob',
      },
    ]);

    await fixture.whenStable();
    expect(compiled.textContent).toContain('Existing server comment');
    expect(compiled.textContent).toContain('Live WS comment');
  });

  it('should show inline delete confirmation and emit deleted on confirm', async () => {
    const fixture = TestBed.createComponent(PostCardComponent);
    fixture.componentRef.setInput('post', { ...samplePost });
    const deletedIds: string[] = [];
    fixture.componentInstance.deleted.subscribe((id) => deletedIds.push(id));
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const deleteBtn = Array.from(compiled.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Delete'
    )!;
    deleteBtn.click();
    await fixture.whenStable();

    const confirmBtn = Array.from(compiled.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Confirm'
    )!;
    expect(confirmBtn).toBeTruthy();

    confirmBtn.click();
    const req = httpMock.expectOne('http://localhost:8080/api/posts/p1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);

    await fixture.whenStable();
    expect(deletedIds).toEqual(['p1']);
  });
});
