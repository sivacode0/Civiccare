import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

const getApiBaseUrl = () => {
  const envApiUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envApiUrl) return envApiUrl;

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    return `http://${window.location.hostname}:3001`;
  }

  const hostUri = Constants.expoConfig?.hostUri || '';
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:3001`;
    }
  }

  // Fallback
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3001';
  }
  return 'http://127.0.0.1:3001';
};

export const API_BASE_URL = getApiBaseUrl();

// ─────────────────────────────────────────────────────────────────────────────
// CLIENT-SIDE SIMULATOR / MOCK DATABASE (Active fallback if server is offline)
// ─────────────────────────────────────────────────────────────────────────────

const MOCK_USERS_KEY = 'civiccare_sim_users';
const MOCK_COMPLAINTS_KEY = 'civiccare_sim_complaints';
const MOCK_NOTIFICATIONS_KEY = 'civiccare_sim_notifications';
const simulatedResetStore = new Map<string, { otp: string; expiresAt: number; attempts: number; verified: boolean }>();

const INITIAL_COMPLAINTS: any[] = [];
const INITIAL_NOTIFICATIONS: any[] = [];

async function initializeSimulatedDatabase() {
  const users = await AsyncStorage.getItem(MOCK_USERS_KEY);
  if (!users) {
    await AsyncStorage.setItem(MOCK_USERS_KEY, JSON.stringify([]));
  }

  const complaints = await AsyncStorage.getItem(MOCK_COMPLAINTS_KEY);
  if (!complaints) {
    await AsyncStorage.setItem(MOCK_COMPLAINTS_KEY, JSON.stringify([]));
  }

  const notifications = await AsyncStorage.getItem(MOCK_NOTIFICATIONS_KEY);
  if (!notifications) {
    await AsyncStorage.setItem(MOCK_NOTIFICATIONS_KEY, JSON.stringify([]));
  }
}

// Perform initialization
initializeSimulatedDatabase();

async function handleSimulatedRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
  await initializeSimulatedDatabase();
  const url = endpoint.split('?')[0];
  const queryParams = new URLSearchParams(endpoint.split('?')[1] || '');
  const method = options.method || 'GET';
  const body = options.body ? JSON.parse(options.body as string) : null;

  // 0. Forgot Password Flow Simulation
  if (url === '/auth/forgot-password' && method === 'POST') {
    const users = JSON.parse((await AsyncStorage.getItem(MOCK_USERS_KEY)) || '[]');
    const matched = users.find((u: any) => u.email.trim().toLowerCase() === body.email.trim().toLowerCase());
    if (!matched) {
      throw new Error('Account does not exist. Please register first.');
    }
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    simulatedResetStore.set(body.email.trim().toLowerCase(), {
      otp,
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0,
      verified: false
    });
    console.log(`\n=========================================`);
    console.log(`🔐 [SIMULATOR] PASSWORD RESET OTP GENERATED`);
    console.log(`📧 User: ${body.email}`);
    console.log(`🔑 OTP: ${otp}`);
    console.log(`=========================================\n`);
    return { message: 'OTP has been sent successfully.' };
  }

  if (url === '/auth/verify-otp' && method === 'POST') {
    const email = body.identifier || body.email;
    const purpose = body.purpose;
    const otp = body.otp;
    if (!email || !otp || !purpose) {
      throw new Error('Missing required fields');
    }
    if (purpose === 'reset') {
      const emailKey = email.trim().toLowerCase();
      const resetData = simulatedResetStore.get(emailKey);
      if (!resetData) {
        throw new Error('No OTP request found or OTP expired');
      }
      if (resetData.attempts >= 5) {
        simulatedResetStore.delete(emailKey);
        throw new Error('Maximum verification attempts reached. Please request a new OTP.');
      }
      resetData.attempts += 1;
      if (Date.now() > resetData.expiresAt) {
        simulatedResetStore.delete(emailKey);
        throw new Error('OTP has expired. Please request a new OTP.');
      }
      if (resetData.otp !== otp.toString().trim()) {
        throw new Error('Invalid OTP.');
      }
      resetData.verified = true;
      return { success: true, message: 'OTP verified successfully.' };
    }
  }

  if (url === '/auth/reset-password' && method === 'POST') {
    const email = body.email;
    const otp = body.otp;
    const newPassword = body.newPassword;
    if (!email || !otp || !newPassword) {
      throw new Error('Missing required fields.');
    }
    const emailKey = email.trim().toLowerCase();
    const resetData = simulatedResetStore.get(emailKey);
    if (!resetData) {
      throw new Error('Invalid or expired OTP.');
    }
    if (Date.now() > resetData.expiresAt) {
      simulatedResetStore.delete(emailKey);
      throw new Error('OTP has expired. Please request a new OTP.');
    }
    if (resetData.otp !== String(otp).trim()) {
      throw new Error('Invalid OTP.');
    }
    if (!resetData.verified) {
      throw new Error('OTP has not been verified.');
    }

    const pwdRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!pwdRegex.test(newPassword)) {
      throw new Error('Password must be at least 8 characters long, contain 1 uppercase, 1 lowercase, 1 number, and 1 special character.');
    }

    const users = JSON.parse((await AsyncStorage.getItem(MOCK_USERS_KEY)) || '[]');
    const idx = users.findIndex((u: any) => u.email.trim().toLowerCase() === emailKey);
    if (idx === -1) {
      throw new Error('User not found.');
    }
    users[idx].password = newPassword;
    await AsyncStorage.setItem(MOCK_USERS_KEY, JSON.stringify(users));

    simulatedResetStore.delete(emailKey);
    return { message: 'Password reset successful.' };
  }

  // 1. Auth Login
  if (url === '/auth/login' && method === 'POST') {
    const users = JSON.parse((await AsyncStorage.getItem(MOCK_USERS_KEY)) || '[]');
    const matched = users.find((u: any) => u.email === body.email && u.password === body.password);
    if (!matched) throw new Error('Invalid email or password combination');
    return {
      token: `sim-jwt-${matched.id}-${Date.now()}`,
      user: {
        id: matched.id,
        name: matched.name,
        email: matched.email,
        phone: matched.phone,
        ward: matched.ward,
        role: matched.role
      }
    };
  }

  // 2. Auth Signup
  if (url === '/auth/signup' && method === 'POST') {
    const users = JSON.parse((await AsyncStorage.getItem(MOCK_USERS_KEY)) || '[]');
    if (users.some((u: any) => u.email === body.email)) {
      throw new Error('Email address already registered');
    }
    const newUser = {
      id: `user-${Math.random().toString(36).substring(2, 9)}`,
      name: body.name,
      email: body.email,
      phone: body.phone,
      password: body.password,
      ward: body.ward,
      role: 'citizen'
    };
    users.push(newUser);
    await AsyncStorage.setItem(MOCK_USERS_KEY, JSON.stringify(users));
    return {
      token: `sim-jwt-${newUser.id}-${Date.now()}`,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        ward: newUser.ward,
        role: newUser.role
      }
    };
  }

  // 3. Oauth Placeholders
  if ((url === '/auth/google' || url === '/auth/yahoo') && method === 'GET') {
    return {
      token: `sim-oauth-${Date.now()}`,
      user: {
        id: 'user-oauth',
        name: 'Social Citizen',
        email: 'social@civiccare.org',
        phone: '',
        ward: 'Ward 7',
        role: 'citizen'
      }
    };
  }

  // 4. Update Profile
  if (url.startsWith('/users/') && method === 'PUT') {
    const id = url.split('/')[2];
    const users = JSON.parse((await AsyncStorage.getItem(MOCK_USERS_KEY)) || '[]');
    const idx = users.findIndex((u: any) => u.id === id || u.id === 'user-citizen' || u.id === 'user-admin');
    if (idx === -1) throw new Error('User not found');
    users[idx] = { ...users[idx], ...body };
    await AsyncStorage.setItem(MOCK_USERS_KEY, JSON.stringify(users));
    return {
      id: users[idx].id,
      name: users[idx].name,
      email: users[idx].email,
      phone: users[idx].phone,
      ward: users[idx].ward,
      role: users[idx].role
    };
  }

  // 5. Get Complaints
  if (url === '/complaints' && method === 'GET') {
    const complaints = JSON.parse((await AsyncStorage.getItem(MOCK_COMPLAINTS_KEY)) || '[]');
    const userId = queryParams.get('userId');
    if (userId) {
      // Return user complaints, plus anonymous complaints
      return complaints.filter((c: any) => c.userId === userId || c.anonymous === true);
    }
    return complaints;
  }

  // 6. Get Single Complaint
  if (url.startsWith('/complaints/') && method === 'GET') {
    const id = url.split('/')[2];
    const complaints = JSON.parse((await AsyncStorage.getItem(MOCK_COMPLAINTS_KEY)) || '[]');
    const matched = complaints.find((c: any) => c.id === id);
    if (!matched) throw new Error('Complaint not found');
    return matched;
  }

  // 7. Update Complaint Status (for admin portal)
  if (url.startsWith('/complaints/') && method === 'PUT') {
    const id = url.split('/')[2];
    const complaints = JSON.parse((await AsyncStorage.getItem(MOCK_COMPLAINTS_KEY)) || '[]');
    const idx = complaints.findIndex((c: any) => c.id === id);
    if (idx === -1) throw new Error('Complaint not found');
    
    const oldStatus = complaints[idx].status;
    const newStatus = body.status || oldStatus;
    
    complaints[idx] = { 
      ...complaints[idx], 
      ...body,
      timeline: [
        ...(complaints[idx].timeline || []),
        { stage: `Status updated to: ${newStatus}`, time: new Date().toLocaleTimeString(), done: true }
      ],
      updates: [
        { time: new Date().toLocaleString(), message: body.message || `Status updated from ${oldStatus} to ${newStatus}.` },
        ...(complaints[idx].updates || [])
      ]
    };
    
    await AsyncStorage.setItem(MOCK_COMPLAINTS_KEY, JSON.stringify(complaints));

    // Also trigger notification
    const notifications = JSON.parse((await AsyncStorage.getItem(MOCK_NOTIFICATIONS_KEY)) || '[]');
    notifications.unshift({
      id: `notif-${Math.random()}`,
      title: `Status Update: ${complaints[idx].title}`,
      body: `Your complaint status has changed to ${newStatus}. Note: ${body.message || 'No additional details.'}`,
      type: 'status_update',
      createdAt: new Date().toISOString(),
      read: false
    });
    await AsyncStorage.setItem(MOCK_NOTIFICATIONS_KEY, JSON.stringify(notifications));

    return complaints[idx];
  }

  // 8. Submit Complaint
  if (url === '/complaints' && method === 'POST') {
    const complaints = JSON.parse((await AsyncStorage.getItem(MOCK_COMPLAINTS_KEY)) || '[]');
    
    // Auto severity determination based on category
    const criticalCategories = ['Electricity', 'Water', 'Sewage'];
    const determinedPriority = criticalCategories.includes(body.category) ? 'High' : 'Medium';
    
    const newComplaint = {
      id: `comp-${Math.random().toString(36).substring(2, 9)}`,
      title: body.title,
      category: body.category,
      description: body.description,
      location: body.location,
      latitude: body.latitude || '13.0827',
      longitude: body.longitude || '80.2707',
      city: body.city || 'Chennai',
      state: body.state || 'Tamil Nadu',
      pincode: body.pincode || '600001',
      ward: body.ward || 'Ward 7',
      anonymous: body.anonymous || false,
      status: 'Pending',
      priority: determinedPriority,
      assignedTo: `${body.category} Department Team`,
      createdAt: new Date().toISOString(),
      imageUri: body.imageUri || 'https://images.unsplash.com/photo-1594434641242-f5353ee5c50a?w=600&auto=format&fit=crop&q=80',
      userId: body.userId,
      timeline: [
        { stage: 'Report Lodged', time: 'Just now', done: true },
        { stage: 'Department Allocation', time: 'Pending Allocation', done: false },
        { stage: 'Resolution SLA', time: 'Within 48 Hours', done: false }
      ],
      updates: []
    };
    
    complaints.unshift(newComplaint);
    await AsyncStorage.setItem(MOCK_COMPLAINTS_KEY, JSON.stringify(complaints));
    return newComplaint;
  }

  // 9. Stats Dashboard
  if (url === '/stats' && method === 'GET') {
    const complaints = JSON.parse((await AsyncStorage.getItem(MOCK_COMPLAINTS_KEY)) || '[]');
    const total = complaints.length;
    const resolved = complaints.filter((c: any) => c.status === 'Resolved').length;
    const inProgress = complaints.filter((c: any) => c.status === 'In Progress').length;
    const pending = complaints.filter((c: any) => c.status === 'Pending').length;
    return {
      totalComplaints: total,
      resolved,
      inProgress,
      pending
    };
  }



  // 12. Notifications Get
  if (url === '/notifications' && method === 'GET') {
    const notifications = JSON.parse((await AsyncStorage.getItem(MOCK_NOTIFICATIONS_KEY)) || '[]');
    return notifications;
  }

  // 13. Notifications Mark Read
  if (url.startsWith('/notifications/') && method === 'PUT') {
    const id = url.split('/')[2];
    const notifications = JSON.parse((await AsyncStorage.getItem(MOCK_NOTIFICATIONS_KEY)) || '[]');
    const idx = notifications.findIndex((n: any) => n.id === id);
    if (idx !== -1) {
      notifications[idx].read = true;
      await AsyncStorage.setItem(MOCK_NOTIFICATIONS_KEY, JSON.stringify(notifications));
    }
    return { success: true };
  }

  throw new Error(`Simulated API handler for endpoint '${endpoint}' is not implemented.`);
}

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const token = Platform.OS === 'web'
    ? await AsyncStorage.getItem('auth_token')
    : await SecureStore.getItemAsync('auth_token');
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      let errorMsg = response.statusText;
      try {
        const errData = await response.json();
        errorMsg = errData.message || errData.error || errorMsg;
      } catch (e) {}
      throw new Error(errorMsg);
    }

    if (response.status === 204) return null;
    return response.json();
  } catch (err: any) {
    // Removed offline simulation fallback to enforce cross-platform shared database architecture
    throw err;
  }
}
