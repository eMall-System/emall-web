'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { authAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

const changePasswordSchema = z
  .object({
    email: z.string().min(1, 'Username is required'),
    currPass: z.string().min(1, 'Current password is required'),
    newPass: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
        'Password must include uppercase, lowercase, number, and special character',
      ),
    confirmPass: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((d) => d.newPass === d.confirmPass, {
    message: "Passwords don't match",
    path: ['confirmPass'],
  })
  .refine((d) => d.newPass !== d.currPass, {
    message: 'New password must be different from the current one',
    path: ['newPass'],
  });

type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

export default function ChangePasswordForm() {
  const [showCurrPass, setShowCurrPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const { user, logout } = useAuth();
  const router = useRouter();
  const isTemp = !!user?.isTempPassword;

  const form = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      email: user?.username || '',
      currPass: '',
      newPass: '',
      confirmPass: '',
    },
  });

  const handleChangePassword = async (data: ChangePasswordFormData) => {
    try {
      const response = await authAPI.adminChangePassword(data.email, data.currPass, data.newPass);

      if (response.statusCode === 200) {
        // The API ends every session of this admin on a password change, so the current token
        // is already dead. Sign out and go straight to login, instead of showing the dashboard
        // until its first request fails.
        toast.success('Password updated. Please sign in with your new password.');
        router.replace('/login');
        logout();
      } else {
        toast.error(response.message || 'Failed to update password.');
      }
    } catch (error: any) {
      console.error('Change password error:', error);
      toast.error(error.message || 'Failed to update password.');
    }
  };

  return (
    <form onSubmit={form.handleSubmit(handleChangePassword)} className="space-y-4">
      <div>
        <Label htmlFor="email">Username</Label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            id="email"
            type="text"
            placeholder="Enter your username"
            className="pl-10"
            {...form.register('email')}
            aria-invalid={!!form.formState.errors.email}
          />
          {form.formState.errors.email && (
            <p className="text-red-500 text-xs mt-1">{form.formState.errors.email.message}</p>
          )}
        </div>
      </div>
      <div>
        {/* A newly added or reset admin signs in with the emailed temporary password, so call it that. */}
        <Label htmlFor="currPass">{isTemp ? 'Temporary Password' : 'Current Password'}</Label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            id="currPass"
            type={showCurrPass ? 'text' : 'password'}
            placeholder={isTemp ? 'Enter the temporary password from your email' : 'Enter current password'}
            className="pl-10 pr-10"
            {...form.register('currPass')}
            aria-invalid={!!form.formState.errors.currPass}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute right-0 top-0 h-full px-3"
            onClick={() => setShowCurrPass(!showCurrPass)}
            aria-label={showCurrPass ? 'Hide password' : 'Show password'}
          >
            {showCurrPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
        {form.formState.errors.currPass && (
          <p className="text-red-500 text-xs mt-1">{form.formState.errors.currPass.message}</p>
        )}
      </div>
      <div>
        <Label htmlFor="newPass">New Password</Label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            id="newPass"
            type={showNewPass ? 'text' : 'password'}
            placeholder="Enter new password"
            className="pl-10 pr-10"
            {...form.register('newPass')}
            aria-invalid={!!form.formState.errors.newPass}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute right-0 top-0 h-full px-3"
            onClick={() => setShowNewPass(!showNewPass)}
            aria-label={showNewPass ? 'Hide password' : 'Show password'}
          >
            {showNewPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
        {form.formState.errors.newPass && (
          <p className="text-red-500 text-xs mt-1">{form.formState.errors.newPass.message}</p>
        )}
      </div>
      <div>
        <Label htmlFor="confirmPass">Confirm New Password</Label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            id="confirmPass"
            type={showConfirmPass ? 'text' : 'password'}
            placeholder="Re-enter new password"
            className="pl-10 pr-10"
            {...form.register('confirmPass')}
            aria-invalid={!!form.formState.errors.confirmPass}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="absolute right-0 top-0 h-full px-3"
            onClick={() => setShowConfirmPass(!showConfirmPass)}
            aria-label={showConfirmPass ? 'Hide password' : 'Show password'}
          >
            {showConfirmPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
        {form.formState.errors.confirmPass && (
          <p className="text-red-500 text-xs mt-1">{form.formState.errors.confirmPass.message}</p>
        )}
      </div>
      <Button
        type="submit"
        className="w-full bg-green-600 hover:bg-green-700"
        disabled={form.formState.isSubmitting}
      >
        {form.formState.isSubmitting ? 'Updating...' : 'Update Password'}
      </Button>
    </form>
  );
}
