// test-utils.ts – shared helpers for regression tests
import axios, { AxiosInstance } from 'axios';
import fs from 'fs';
import path from 'path';

// Base URL – read from env or default to localhost dev server
export const API_URL = process.env.API_URL || 'http://127.0.0.1:3001';

export const apiClient = (token?: string): AxiosInstance => {
  const instance = axios.create({ baseURL: API_URL });
  if (token) {
    instance.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }
  return instance;
};

export const createTestUser = async (email: string, password: string, role: string = 'citizen') => {
  const phone = `+1555${Math.floor(Date.now() % 10000000)}${Math.floor(Math.random() * 1000)}`;
  const { execSync } = require('child_process');
  const path = require('path');
  const scriptPath = path.join(__dirname, 'insert_user.py');
  try {
    execSync(`python "${scriptPath}" "${email}" "${password}" "${phone}" "${role}"`, {
      cwd: path.join(__dirname, '../../backend')
    });
    return { email, role };
  } catch (e) {
    console.error("Failed to insert user via python:", e);
    return null;
  }
};

export const login = async (email: string, password: string) => {
  const res = await axios.post(`${API_URL}/auth/login`, { email, password });
  return res.data.token as string;
};

export const createComplaint = async (token: string, payload: any) => {
  const client = apiClient(token);
  const res = await client.post('/complaints', payload);
  return res.data;
};

export const uploadImage = async (token: string, filePath: string) => {
  const client = apiClient(token);
  const form = new FormData();
  const file = fs.createReadStream(filePath);
  // @ts-ignore – Node's FormData typings can be tricky
  form.append('file', file);
  const res = await client.post('/complaints/upload-image', form, {
    headers: { ...(form as any).getHeaders?.() || {} },
  });
  return res.data;
};

export const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
