'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { KeyRound, LogOut } from 'lucide-react';

// Shows what AdminLogin returns (adminID, username, email) - there is no
// "get admin profile" endpoint, so this reads the stored session only.
export default function ProfileSection() {
  const { user, logout } = useAuth();
  const router = useRouter();

  if (!user) return null;

  const fields = [
    { label: 'Username', value: user.username },
    { label: 'Email', value: user.email || 'N/A' },
    { label: 'Role', value: user.type || 'Admin' },
    { label: 'Admin ID', value: String(user.id) },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Profile</h1>

      <Card className="bg-white rounded-lg border shadow-sm">
        <CardHeader className="flex flex-row items-center gap-4">
          <Avatar className="h-14 w-14 border-2 border-gray-300 rounded-full">
            <AvatarFallback className="bg-green-100 text-green-600 text-xl rounded-full">
              {user.username?.charAt(0).toUpperCase() || 'A'}
            </AvatarFallback>
          </Avatar>
          <CardTitle className="text-xl text-gray-900">{user.username}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="divide-y">
            {fields.map((f) => (
              <div key={f.label} className="flex justify-between py-3 text-sm">
                <dt className="text-gray-500">{f.label}</dt>
                <dd className="text-gray-900 font-medium">{f.value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap gap-2 pt-6">
            <Button variant="outline" onClick={() => router.push('/change-password')} className="flex items-center">
              <KeyRound className="mr-2 h-4 w-4" />
              Change Password
            </Button>
            <Button variant="outline" onClick={logout} className="flex items-center text-red-600 hover:text-red-700">
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
