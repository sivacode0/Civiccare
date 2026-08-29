import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Link, usePathname } from 'expo-router';
import { NAV_ITEMS } from '../constants/navigation';

export function BottomNav() {
  const pathname = usePathname();
  
  // For mobile, maybe we only want a subset of items to fit nicely
  const mobileItems = NAV_ITEMS.slice(0, 5);

  return (
    <View className="flex-row items-center justify-around bg-[#0A0A0F] border-t border-white/10 pb-6 pt-3 px-2">
      {mobileItems.map((item) => {
        const isActive = pathname === item.path;
        return (
          <Link href={item.path} key={item.path} asChild>
            <Pressable className="items-center justify-center gap-1 min-w-[64px]">
              <item.icon size={22} color={isActive ? '#3b82f6' : '#64748b'} />
              <Text className={`text-[10px] font-medium ${isActive ? 'text-blue-500' : 'text-slate-500'}`}>
                {item.label}
              </Text>
            </Pressable>
          </Link>
        );
      })}
    </View>
  );
}
