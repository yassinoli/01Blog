import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, Subject } from 'rxjs';
import { ProfileComponent } from './profile.pages';
import { AuthService } from '../../services/auth.service';
import { WebSocketService, WsCommentEvent, WsNotificationEvent } from '../../services/websocket.service';

class MockWebSocketService {
  notifications$ = new Subject<WsNotificationEvent>();
  comments$ = new Subject<WsCommentEvent>();
  connect = vi.fn();
  disconnect = vi.fn();
}

describe('ProfileComponent', () => {
  let httpMock: HttpTestingController;
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  beforeEach(async () => {
    localStorage.clear();
    paramMap$ = new BehaviorSubject(convertToParamMap({ id: 'u2' }));

    await TestBed.configureTestingModule({
      imports: [ProfileComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { paramMap: paramMap$.asObservable() } },
        { provide: WebSocketService, useValue: new MockWebSocketService() },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    const authService = TestBed.inject(AuthService);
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

  it('should load profile block and target correct post author when reporting from Likes tab', async () => {
    const fixture = TestBed.createComponent(ProfileComponent);
    await fixture.whenStable();

    httpMock.expectOne('http://localhost:8080/api/users/u2').flush({
      id: 'u2',
      firstName: 'Bob',
      lastName: 'Lee',
      username: 'bob',
      email: 'bob@01blog.com',
      bio: 'Student bio',
      role: 'USER',
    });
    httpMock.expectOne('http://localhost:8080/api/posts/user/u2').flush([]);
    httpMock.expectOne('http://localhost:8080/api/follows/count/followers/u2').flush({ count: 3 });
    httpMock.expectOne('http://localhost:8080/api/follows/count/following/u2').flush({ count: 2 });
    httpMock.expectOne('http://localhost:8080/api/follows/is-following?followerId=u1&followingId=u2').flush({ following: false });

    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Bob Lee');
    expect(compiled.textContent).toContain('Student bio');

    const likesTab = Array.from(compiled.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Likes'
    )!;
    likesTab.click();
    await fixture.whenStable();

    httpMock.expectOne('http://localhost:8080/api/posts/liked/u2').flush([
      {
        id: 'p7',
        title: 'Liked Post By Charlie',
        content: 'Great notes!',
        createdAt: '2026-12-14T09:00:00Z',
        authorId: 'u3',
        authorUsername: 'charlie',
        likesCount: 1,
        commentsCount: 0,
        likedByMe: false,
      },
    ]);
    await fixture.whenStable();

    expect(compiled.textContent).toContain('Liked Post By Charlie');
    const reportBtn = Array.from(compiled.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Report'
    )!;
    reportBtn.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.reportTargetUserId()).toBe('u3');
    expect(fixture.componentInstance.reportTargetUsername()).toBe('charlie');
    expect(compiled.textContent).toContain('Report @charlie');
  });
});
