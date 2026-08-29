import { api } from './api';
import { 
  LoginResponse, 
  ForgotPasswordResponse, 
  VerifyOTPResponse, 
  ResetPasswordResponse 
} from '../types/auth';

export const authService = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    // Standard auth endpoint
    const response = await api.post<LoginResponse>('/auth/login', { email, password });
    return response.data;
  },

  register: async (
    name: string, 
    email: string, 
    phone: string, 
    password: string, 
    ward: string
  ): Promise<ForgotPasswordResponse> => {
    const response = await api.post<ForgotPasswordResponse>('/auth/register', { 
      full_name: name, 
      email, 
      phone, 
      password, 
      ward 
    });
    return response.data;
  },

  verifyRegisterOTP: async (email: string, otp: string): Promise<{ message: string }> => {
    const response = await api.post<{ message: string }>('/auth/register/verify-otp', { 
      email, 
      otp 
    });
    return response.data;
  },

  resendRegisterOTP: async (email: string): Promise<{ message: string }> => {
    const response = await api.post<{ message: string }>('/auth/register/resend-otp', { 
      email 
    });
    return response.data;
  },

  forgotPassword: async (email: string): Promise<ForgotPasswordResponse> => {
    const response = await api.post<ForgotPasswordResponse>('/auth/forgot-password', { email });
    return response.data;
  },

  verifyOTP: async (email: string, otp: string, purpose: string = 'reset'): Promise<VerifyOTPResponse> => {
    // Note: Alias 'identifier' is used in the FastAPI schema as `email`
    const response = await api.post<VerifyOTPResponse>('/auth/verify-otp', { 
      identifier: email, 
      otp, 
      purpose 
    });
    return response.data;
  },

  resetPassword: async (email: string, otp: string, newPassword: string): Promise<ResetPasswordResponse> => {
    const response = await api.post<ResetPasswordResponse>('/auth/reset-password', { 
      email, 
      otp, 
      newPassword 
    });
    return response.data;
  }
};
