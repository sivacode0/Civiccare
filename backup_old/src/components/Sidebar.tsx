import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Link, usePathname } from 'expo-router';
import { NAV_ITEMS } from '../constants/navigation';

export function Sidebar() {
  const pathname = usePathname();

  return (
    <View className="w-64 bg-[#0A0A0F] border-r border-white/5 h-full p-4 pt-8 flex-col">
      <Text className="text-white text-xl font-black mb-8 px-4">CivicCare</Text>
      
      <View className="flex-1 gap-2">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.path;
          return (
            <Link href={item.path} key={item.path} asChild>
              <Pressable className={`flex-row items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-blue-600/20' : 'hover:bg-white/5'}`}>
                <item.icon size={20} color={isActive ? '#3b82f6' : '#94a3b8'} />
                <Text className={`font-medium ${isActive ? 'text-blue-500' : 'text-slate-400'}`}>
                  {item.label}
                </Text>
              </Pressable>
            </Link>
          );
        })}
      </View>
    </View>
  );
}
