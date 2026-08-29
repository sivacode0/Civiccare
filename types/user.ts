export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  ward: string;
  role: 'citizen' | 'admin';
  profileImage?: string;
  createdAt?: string;
}

export interface UserProfileUpdateInput {
  name?: string;
  email?: string;
  phone?: string;
  ward?: string;
}
