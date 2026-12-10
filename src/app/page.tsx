'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import LoginPage from '@/components/auth/LoginPage';
import AdminDashboard from '@/components/admin/AdminDashboard';

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();
  // A temporary password must be changed before the dashboard is shown at all.
  const mustChangePassword = !!user?.isTempPassword;

  useEffect(() => {
    if (mustChangePassword) router.replace('/change-password');
  }, [mustChangePassword, router]);

  if (loading || mustChangePassword) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-pulse text-gray-500">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return <AdminDashboard />;
}
