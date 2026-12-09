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
  role?: string;
  banned?: boolean;
  createdAt?: string;
}

export interface Post {
  id: string;
  title: string;
  content: string;
  imageUrl?: string | null;
  mediaType?: 'IMAGE' | 'VIDEO' | null;
  hidden?: boolean;
  createdAt: string;
  authorId: string;
  authorUsername: string;
  authorFirstName?: string;
  authorLastName?: string;
  authorProfileImageUrl?: string | null;
  likesCount?: number;
  commentsCount?: number;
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
  authorProfileImageUrl?: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  private http = inject(HttpClient);
  private usersUrl = 'http://localhost:8080/api/users';
  private postsUrl = 'http://localhost:8080/api/posts';
  private likesUrl = 'http://localhost:8080/api/likes';
  private commentsUrl = 'http://localhost:8080/api/comments';
  private followsUrl = 'http://localhost:8080/api/follows';

  getProfile(id: string): Observable<Profile> {
    return this.http.get<Profile>(`${this.usersUrl}/${id}`);
  }

  searchUsers(query = ''): Observable<Profile[]> {
    const q = query.trim();
    return this.http.get<Profile[]>(q ? `${this.usersUrl}?q=${encodeURIComponent(q)}` : this.usersUrl);
  }

  updateProfile(
    id: string,
    data: { firstName: string; lastName: string; bio: string },
    image?: File | null
  ): Observable<Profile> {
    const formData = new FormData();
    formData.append('user', new Blob([JSON.stringify(data)], { type: 'application/json' }));
    if (image) {
      formData.append('image', image);
    }
    return this.http.put<Profile>(`${this.usersUrl}/${id}`, formData);
  }

  getAllPosts(page = 0, size = 20): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.postsUrl}?page=${page}&size=${size}`);
  }

  getFeedPosts(page = 0, size = 20): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.postsUrl}/feed?page=${page}&size=${size}`);
  }

  getPostsByUser(userId: string): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.postsUrl}/user/${userId}`);
  }

  getLikedPosts(userId: string): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.postsUrl}/liked/${userId}`);
  }

  createPost(title: string, content: string, media?: File | null): Observable<Post> {
    const formData = new FormData();
    formData.append('post', new Blob([JSON.stringify({ title, content })], { type: 'application/json' }));
    if (media) {
      formData.append('media', media);
    }
    return this.http.post<Post>(this.postsUrl, formData);
  }

  updatePost(
    postId: string,
    title: string,
    content: string,
    media?: File | null,
    removeMedia = false
  ): Observable<Post> {
    const formData = new FormData();
    formData.append('post', new Blob([JSON.stringify({ title, content, removeMedia })], { type: 'application/json' }));
    if (media) {
      formData.append('media', media);
    }
    return this.http.put<Post>(`${this.postsUrl}/${postId}`, formData);
  }

  deletePost(postId: string): Observable<void> {
    return this.http.delete<void>(`${this.postsUrl}/${postId}`);
  }

  follow(followerId: string, followingId: string): Observable<{ following: boolean }> {
    return this.http.post<{ following: boolean }>(this.followsUrl, { followerId, followingId });
  }

  unfollow(followerId: string, followingId: string): Observable<{ following: boolean }> {
    return this.http.delete<{ following: boolean }>(
      `${this.followsUrl}?followerId=${followerId}&followingId=${followingId}`
    );
  }

  isFollowing(followerId: string, followingId: string): Observable<{ following: boolean }> {
    return this.http.get<{ following: boolean }>(
      `${this.followsUrl}/is-following?followerId=${followerId}&followingId=${followingId}`
    );
  }

  followersCount(userId: string): Observable<{ count: number }> {
    return this.http.get<{ count: number }>(`${this.followsUrl}/count/followers/${userId}`);
  }

  followingCount(userId: string): Observable<{ count: number }> {
    return this.http.get<{ count: number }>(`${this.followsUrl}/count/following/${userId}`);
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

  getMediaUrl(mediaUrl?: string | null): string | null {
    if (!mediaUrl) return null;
    if (mediaUrl.startsWith('http')) return mediaUrl;
    return `http://localhost:8080${mediaUrl}`;
  }

  getImageUrl(profileImageUrl?: string | null): string | null {
    return this.getMediaUrl(profileImageUrl);
  }

  getComments(postId: string): Observable<AppComment[]> {
    return this.http.get<AppComment[]>(`${this.commentsUrl}/post/${postId}`);
  }

  addComment(postId: string, content: string): Observable<AppComment> {
    return this.http.post<AppComment>(this.commentsUrl, { postId, content });
  }

  deleteComment(commentId: string): Observable<void> {
    return this.http.delete<void>(`${this.commentsUrl}/${commentId}`);
  }
}
