
// src/components/client-sidebar-menu.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, BookOpen, BookUser, UserCheck, CreditCard } from 'lucide-react';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';

export function ClientSidebarMenu() {
  const pathname = usePathname();

  const menuItems = [
    { href: '/', label: 'Dashboard', icon: Home, tooltip: 'Dashboard' },
    { href: '/clients', label: 'Clients', icon: Users, tooltip: 'Clients' },
    { href: '/classes', label: 'Classes', icon: BookOpen, tooltip: 'Classes' },
    { href: '/teachers', label: 'Teachers', icon: BookUser, tooltip: 'Teachers' },
    { href: '/attendance', label: 'Attendance', icon: UserCheck, tooltip: 'Attendance' },
    { href: '/payments', label: 'Payments', icon: CreditCard, tooltip: 'Payments' },
  ];

  return (
    <SidebarMenu>
      {menuItems.map((item) => {
        const isActive = pathname === item.href;
        const Icon = item.icon; // Assign component to a variable starting with uppercase

        return (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton asChild tooltip={item.tooltip} isActive={isActive}>
              <Link href={item.href}>
                <Icon /> {/* Render the icon component */}
                <span>{item.label}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
