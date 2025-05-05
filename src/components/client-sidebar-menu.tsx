// src/components/client-sidebar-menu.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, BookOpen } from 'lucide-react';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';

export function ClientSidebarMenu() {
  const pathname = usePathname();

  const menuItems = [
    { href: '/', label: 'Інформаційна панель', icon: Home, tooltip: 'Інформаційна панель' },
    { href: '/clients', label: 'Клієнти', icon: Users, tooltip: 'Клієнти' },
    { href: '/classes', label: 'Заняття', icon: BookOpen, tooltip: 'Заняття' },
  ];

  return (
    <SidebarMenu>
      {menuItems.map((item) => {
        const isActive = pathname === item.href;
        const Icon = item.icon; // Assign component to a variable starting with uppercase

        return (
          <SidebarMenuItem key={item.href}>
            <Link href={item.href} passHref>
              <SidebarMenuButton tooltip={item.tooltip} isActive={isActive}>
                <Icon /> {/* Render the icon component */}
                <span>{item.label}</span>
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
