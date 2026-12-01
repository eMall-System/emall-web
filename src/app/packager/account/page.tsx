"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Detail, PageHeader } from "@/components/AppShell";
import { useRoleSession } from "@/components/RoleGuard";
import { ChangePasswordForm } from "@/components/auth/password";
import { useAuth } from "@/contexts/AuthContext";
import { authAPI } from "@/lib/api";
import { useShopName } from "@/lib/useShop";

export default function PackagerAccountPage() {
  const { profile } = useRoleSession("Packager");
  const shopName = useShopName(profile.shopId);
  const { signOut } = useAuth();
  const router = useRouter();

  return (
    <>
      <PageHeader title="Account" subtitle="Your details are managed by your shop. Ask your branch to update them." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Your details</CardTitle>
          </CardHeader>
          <CardContent>
            <Detail label="Name" value={profile.fullNames} />
            <Detail label="Username" value={profile.username} />
            <Detail label="Email" value={profile.email} />
            <Detail label="Phone" value={profile.phone} />
            <Detail label="Shop" value={shopName} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
            <CardDescription>You&apos;ll be signed out everywhere and asked to sign in again.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChangePasswordForm
              submit={(cur, next) => authAPI.changePackagerPassword(profile.email, cur, next)}
              onDone={async () => {
                await signOut();
                toast.success("Password changed. Sign in with your new password.");
                router.replace("/login?as=packager");
              }}
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
