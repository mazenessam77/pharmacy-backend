'use client';

import { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/shared/ProtectedRoute';
import Navbar from '@/components/shared/Navbar';
import Sidebar, { SidebarLink } from '@/components/shared/Sidebar';
import { LayoutDashboard, ShoppingBag, Package, MessageCircle, Settings, AlertTriangle } from 'lucide-react';
import { useNotificationStore } from '@/store/notificationStore';
import { connectSocket, disconnectSocket } from '@/lib/socket';

const links: SidebarLink[] = [
  { href: '/pharmacy/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/pharmacy/orders', label: 'Orders', icon: ShoppingBag },
  { href: '/pharmacy/inventory', label: 'Inventory', icon: Package },
  { href: '/pharmacy/side-effects', label: 'Side Effects', icon: AlertTriangle },
  { href: '/pharmacy/chat', label: 'Messages', icon: MessageCircle },
  { href: '/pharmacy/settings', label: 'Settings', icon: Settings },
];

export default function PharmacyLayout({ children }: { children: React.ReactNode }) {
  const { fetch: fetchNotifications } = useNotificationStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    connectSocket();
    fetchNotifications();
    return () => { disconnectSocket(); };
  }, [fetchNotifications]);

  return (
    <ProtectedRoute roles={['pharmacy']}>
      <div className="min-h-screen bg-neutral-50">
        <Navbar onMenuToggle={() => setSidebarOpen(true)} />
        <div className="flex">
          <Sidebar
            links={links}
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
          />
          <main className="flex-1 min-w-0 px-4 py-6 sm:px-6 md:px-8 md:py-8 min-h-[calc(100vh-3.5rem)]">{children}</main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
