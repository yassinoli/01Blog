import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Profile {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  bio: string;
  profileImageUrl?: string | null;
}


export interface Post {
  id: string;
  content: string;
  imageUrl?: string;
  createdAt: string;
  authorId: string;
  authorUsername: string;
  authorProfileImageUrl?: string;
}

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/users';

  getProfile(id: string): Observable<Profile> {
    return this.http.get<Profile>(`${this.apiUrl}/${id}`);
  }

  follow(followerId: string, followingId: string): Observable<{ following: boolean }> {
    return this.http.post<{ following: boolean }>('http://localhost:8080/api/follows', { followerId, followingId });
  }

  unfollow(followerId: string, followingId: string): Observable<{ following: boolean }> {
    return this.http.delete<{ following: boolean }>(
      `http://localhost:8080/api/follows?followerId=${followerId}&followingId=${followingId}`
    );
  }

  isFollowing(followerId: string, followingId: string): Observable<{ following: boolean }> {
    return this.http.get<{ following: boolean }>(
      `http://localhost:8080/api/follows/is-following?followerId=${followerId}&followingId=${followingId}`
    );
  }

  followersCount(userId: string): Observable<{ count: number }> {
    return this.http.get<{ count: number }>(`http://localhost:8080/api/follows/count/followers/${userId}`);
  }

  followingCount(userId: string): Observable<{ count: number }> {
    return this.http.get<{ count: number }>(`http://localhost:8080/api/follows/count/following/${userId}`);
  }

  getCurrentUserId(): string | null {
    const saved = localStorage.getItem('currentUser');
    if (!saved) return null;
    try {
      return JSON.parse(saved).id ?? null;
    } catch {
      return null;
    }
  }

  getImageUrl(profileImageUrl?: string | null): string | null {
    if (!profileImageUrl) return null;
    return `http://localhost:8080${profileImageUrl}`;
  }


  getPostsByUser(userId: string) {
    return this.http.get<Post[]>(`${this.apiUrl}/api/posts/user/${userId}`);
  }

  createPost(authorId: string, text: string) {
    return this.http.post<Post>(`${this.apiUrl}/api/posts`, { authorId, text });
  }

  deletePost(postId: string) {
    return this.http.delete(`${this.apiUrl}/api/posts/${postId}`);
  }


}