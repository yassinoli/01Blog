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
  title: string;
  content: string;
  imageUrl?: string;
  createdAt: string;
  authorId: string;
  authorUsername: string;
  authorProfileImageUrl?: string;
  likesCount?: number;
  likedByMe?: boolean;
  comments?: AppComment[];
  showComments?: boolean;
  newCommentText?: string;
}

export interface AppComment {
  id: string;
  content: string;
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

  getAllPosts() {
    return this.http.get<Post[]>(this.postsUrl);
  }

  getFeedPosts() {
    return this.http.get<Post[]>(`${this.postsUrl}/feed`);
  }

  updatePost(postId: string, title: string, content: string) {
    return this.http.put<Post>(`${this.postsUrl}/${postId}`, { title, content });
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

  private likesUrl = 'http://localhost:8080/api/likes';

  likePost(postId: string) {
    return this.http.post<{ liked: boolean }>(this.likesUrl, { postId });
  }

  unlikePost(postId: string) {
    return this.http.delete(`${this.likesUrl}?postId=${postId}`);
  }

  isLiked(postId: string) {
    return this.http.get<{ liked: boolean }>(`${this.likesUrl}/is-liked?postId=${postId}`);
  }

  likeCount(postId: string) {
    return this.http.get<{ count: number }>(`${this.likesUrl}/count/${postId}`);
  }

  getImageUrl(profileImageUrl?: string | null): string | null {
    if (!profileImageUrl) return null;
    return `http://localhost:8080${profileImageUrl}`;
  }

  private postsUrl = 'http://localhost:8080/api/posts';

  getPostsByUser(userId: string) {
    return this.http.get<Post[]>(`${this.postsUrl}/user/${userId}`);
  }

  createPost(title: string, content: string, image?: File | null) {
    const formData = new FormData();
    formData.append('post', new Blob([JSON.stringify({ title, content })], { type: 'application/json' }));
    if (image) {
      formData.append('image', image);
    }
    return this.http.post<Post>(this.postsUrl, formData);
  }

  deletePost(postId: string) {
    return this.http.delete(`${this.postsUrl}/${postId}`);
  }

  private commentsUrl = 'http://localhost:8080/api/comments';

  getComments(postId: string) {
    return this.http.get<AppComment[]>(`${this.commentsUrl}/post/${postId}`);
  }

  addComment(postId: string, content: string) {
    return this.http.post<AppComment>(this.commentsUrl, { postId, content });
  }

  deleteComment(commentId: string) {
    return this.http.delete(`${this.commentsUrl}/${commentId}`);
  }


}
