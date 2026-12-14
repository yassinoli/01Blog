import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { HomeComponent } from './home.component';
import { AuthService } from '../../services/auth.service';
import { WebSocketService, WsCommentEvent, WsNotificationEvent } from '../../services/websocket.service';

class MockWebSocketService {
  notifications$ = new Subject<WsNotificationEvent>();
  comments$ = new Subject<WsCommentEvent>();
  connect = vi.fn();
  disconnect = vi.fn();
}

describe('HomeComponent', () => {
  let httpMock: HttpTestingController;
  let authService: AuthService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: WebSocketService, useValue: new MockWebSocketService() },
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

  it('should render feed posts and discovered users after async load', async () => {
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable();

    const feedReq = httpMock.expectOne('http://localhost:8080/api/posts/feed?page=0&size=10');
    feedReq.flush([
      {
        id: 'p1',
        title: 'First Feed Post',
        content: 'Hello from feed',
        createdAt: '2026-12-14T10:00:00Z',
        authorId: 'u2',
        authorUsername: 'bob',
        authorFirstName: 'Bob',
        authorLastName: 'Lee',
        likesCount: 0,
        commentsCount: 0,
        likedByMe: false,
      },
    ]);

    const usersReq = httpMock.expectOne('http://localhost:8080/api/users');
    usersReq.flush([
      {
        id: 'u1',
        firstName: 'Alice',
        lastName: 'Smith',
        username: 'alice',
        email: 'alice@01blog.com',
        bio: '',
      },
      {
        id: 'u2',
        firstName: 'Bob',
        lastName: 'Lee',
        username: 'bob',
        email: 'bob@01blog.com',
        bio: '',
      },
    ]);

    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('First Feed Post');
    expect(compiled.textContent).toContain('Bob Lee');
    expect(compiled.textContent).not.toContain('Loading posts...');
  });

  it('should switch to Explore All and render explore posts', async () => {
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable();

    httpMock.expectOne('http://localhost:8080/api/posts/feed?page=0&size=10').flush([]);
    httpMock.expectOne('http://localhost:8080/api/users').flush([]);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const exploreBtn = Array.from(compiled.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Explore All'
    )!;
    exploreBtn.click();
    await fixture.whenStable();

    const exploreReq = httpMock.expectOne('http://localhost:8080/api/posts?page=0&size=10');
    exploreReq.flush([
      {
        id: 'p99',
        title: 'Explore Discovery',
        content: 'Public post content',
        createdAt: '2026-12-14T11:00:00Z',
        authorId: 'u3',
        authorUsername: 'charlie',
        likesCount: 5,
        commentsCount: 2,
        likedByMe: false,
      },
    ]);
    await fixture.whenStable();

    expect(compiled.textContent).toContain('Explore Discovery');
  });
});
