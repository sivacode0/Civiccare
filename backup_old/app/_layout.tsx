import '../global.css';
import { Slot } from 'expo-router';
import { Layout } from '../src/components/Layout';
import { AuthProvider } from '../src/context/AuthContext';

export default function RootLayout() {
  return (
    <AuthProvider>
      <Layout>
        <Slot />
      </Layout>
    </AuthProvider>
  );
}
