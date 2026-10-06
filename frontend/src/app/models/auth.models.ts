export interface User {
  id: number;
  username: string;
  email: string;
  fullName?: string;
  bio?: string;
  profilePicture?: string;
  role: string;
  enabled?: boolean;
  banned?: boolean;
  createdAt?: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  fullName?: string;
  bio?: string;
}

export interface LoginRequest {
  usernameOrEmail: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: string;
  message: string;
}

export interface ApiError {
  status: number;
  error: string;
  message: string;
  validationErrors?: Record<string, string>;
}
