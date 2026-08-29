import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768; // Standard tablet/desktop breakpoint

  return (
    <View className="flex-1 bg-[#050508] flex-row">
      {/* Desktop Sidebar */}
      {isDesktop && <Sidebar />}

      {/* Main Content Area */}
      <View className="flex-1 relative">
        <View className="flex-1 overflow-hidden">
          {children}
        </View>
        
        {/* Mobile Bottom Nav */}
        {!isDesktop && <BottomNav />}
      </View>
    </View>
  );
}
