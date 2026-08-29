import { User } from './user';

export interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  onboardingCompleted: boolean;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface RegisterResponse {
  token: string;
  user: User;
}

export interface ForgotPasswordResponse {
  message: string;
}

export interface VerifyOTPResponse {
  success: boolean;
  message: string;
}

export interface ResetPasswordResponse {
  message: string;
}
