'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  LayoutDashboard,
  ClipboardCheck,
  Store,
  Truck,
  Users,
  BarChart3,
  User,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import DashboardSection from './sections/DashboardSection';
import ApprovalsSection from './sections/ApprovalsSection';
import ShopsMallsSection from './sections/ShopsMallsSection';
import DeliverersSection from './sections/DeliverersSection';
import UsersSection from './sections/UsersSection';
import ReportsSection from './sections/ReportsSection';
import ProfileSection from './sections/ProfileSection';
import AdminsSection from './sections/AdminsSection';

type TabType = 'dashboard' | 'approvals' | 'shops' | 'deliverers' | 'users' | 'reports' | 'admins' | 'profile';

const tabs = [
  { id: 'dashboard' as TabType, label: 'Dashboard', icon: LayoutDashboard },
  { id: 'approvals' as TabType, label: 'Approvals', icon: ClipboardCheck },
  { id: 'shops' as TabType, label: 'Shops & Malls', icon: Store },
  { id: 'deliverers' as TabType, label: 'Deliverers', icon: Truck },
  { id: 'users' as TabType, label: 'Users', icon: Users },
  { id: 'reports' as TabType, label: 'Reports', icon: BarChart3 },
  { id: 'admins' as TabType, label: 'Admins', icon: ShieldCheck }, // super admin only
  { id: 'profile' as TabType, label: 'Profile', icon: User },
];

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  // Approvals is the landing tab while Dashboard is still a placeholder.
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  if (!user || !user.id) {
    return null;
  }

  const initial = user.username?.charAt(0).toUpperCase() || 'A';
  // Hiding the tab is only for convenience: the API refuses admin management to everyone else.
  const visibleTabs = tabs.filter((tab) => tab.id !== 'admins' || user.isSuperAdmin);

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* The logo image has a lot of built-in padding, hence the large height and negative margin. */}
            <div className="flex items-center overflow-hidden h-16">
              <img
                src="/logo.png"
                alt="eMALL Logo"
                className="h-10 sm:h-14 lg:h-60 w-auto -ml-2 sm:-ml-4 lg:-ml-16"
              />
            </div>

            {/* Navigation tabs (desktop) - 7 tabs need the lg breakpoint to fit */}
            <nav className="hidden lg:flex lg:space-x-2">
              {visibleTabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-2 rounded-full text-sm font-medium transition-colors ${
                      activeTab === tab.id ? 'bg-gray-200 text-gray-900' : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <Icon className="h-4 w-4" />
                      <span>{tab.label}</span>
                    </div>
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen((open) => !open)}
                className="lg:hidden inline-flex items-center justify-center rounded-md p-2 text-gray-600 hover:bg-gray-100 transition-colors"
                aria-label="Toggle navigation menu"
                aria-expanded={isMobileMenuOpen}
              >
                {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>

              <Avatar className="h-8 w-8 border-2 border-gray-300 rounded-full" title={user.username}>
                <AvatarFallback className="bg-green-100 text-green-600 rounded-full">{initial}</AvatarFallback>
              </Avatar>

              <Button variant="outline" size="sm" onClick={logout} className="hidden sm:flex items-center">
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile navigation overlay */}
      {isMobileMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/20 lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <nav className="fixed top-16 inset-x-0 z-50 lg:hidden border-t bg-white shadow-lg px-4 py-3 space-y-1">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === tab.id ? 'bg-gray-200 text-gray-900' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
            <button
              onClick={logout}
              className="sm:hidden w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50"
            >
              <LogOut className="h-5 w-5" />
              <span>Sign Out</span>
            </button>
          </nav>
        </>
      )}

      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {activeTab === 'dashboard' && <DashboardSection onNavigate={setActiveTab} />}
        {activeTab === 'approvals' && <ApprovalsSection />}
        {activeTab === 'shops' && <ShopsMallsSection />}
        {activeTab === 'deliverers' && <DeliverersSection />}
        {activeTab === 'users' && <UsersSection />}
        {activeTab === 'reports' && <ReportsSection />}
        {activeTab === 'admins' && user.isSuperAdmin && <AdminsSection />}
        {activeTab === 'profile' && <ProfileSection />}
      </main>
    </div>
  );
}
