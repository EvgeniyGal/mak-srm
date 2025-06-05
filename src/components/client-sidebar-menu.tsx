
// src/components/client-sidebar-menu.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, BookOpen, BookUser, UserCheck, CreditCard } from 'lucide-react'; // Import CreditCard icon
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
    { href: '/teachers', label: 'Викладачі', icon: BookUser, tooltip: 'Викладачі' },
    { href: '/attendance', label: 'Відвідуваність', icon: UserCheck, tooltip: 'Відвідуваність' },
    { href: '/payments', label: 'Платежі', icon: CreditCard, tooltip: 'Платежі' }, // Added Payments link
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
