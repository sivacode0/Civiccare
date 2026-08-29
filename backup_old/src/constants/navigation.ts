import { Home, PlusCircle, Activity, Bot, Bell, User, Shield, Map as MapIcon } from 'lucide-react-native';

export const NAV_ITEMS = [
  { label: 'Dashboard', icon: Home, path: '/' },
  { label: 'Report', icon: PlusCircle, path: '/submit' },
  { label: 'Complaints', icon: Activity, path: '/complaints' },
  { label: 'AI Assistant', icon: Bot, path: '/ai' },
  { label: 'Map', icon: MapIcon, path: '/map' },
  { label: 'Profile', icon: User, path: '/profile' },
];
