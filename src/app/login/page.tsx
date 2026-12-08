'use client';

import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import LoginPage from '@/components/auth/LoginPage';

export default function Login() {
  const { user, loading } = useAuth();
  const router = useRouter();

  // Straight to the right page: going via '/' would flash the dashboard before the
  // forced password change.
  useEffect(() => {
    if (!loading && user) {
      router.replace(user.isTempPassword ? '/change-password' : '/');
    }
  }, [loading, user, router]);

  if (loading || user) {
    return null;
  }

  return <LoginPage />;
}
