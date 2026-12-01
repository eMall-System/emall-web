"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Detail, PageHeader } from "@/components/AppShell";
import { useRoleSession } from "@/components/RoleGuard";
import { ChangePasswordForm } from "@/components/auth/password";
import { useAuth } from "@/contexts/AuthContext";
import { authAPI } from "@/lib/api";
import { useShop } from "@/lib/useShop";

export default function BranchAccountPage() {
  const { profile } = useRoleSession("Branch Shop");
  const dto = useShop(profile.shopId).shop?.dto;
  const { signOut } = useAuth();
  const router = useRouter();

  return (
    <>
      <PageHeader title="Account" subtitle="Branch details are managed by your retailer." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Branch details</CardTitle>
          </CardHeader>
          <CardContent>
            <Detail label="Branch name" value={profile.shopName} />
            <Detail label="Username" value={profile.username} />
            <Detail label="Email" value={dto?.email ?? profile.email} />
            <Detail label="Phone" value={dto?.tellphone} />
            <Detail label="Retailer" value={dto?.retailShopName} />
            <Detail label="Mall" value={dto?.mallName} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
            <CardDescription>You&apos;ll be signed out everywhere and asked to sign in again.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChangePasswordForm
              submit={(cur, next) => authAPI.changeBranchPassword(profile.username, cur, next)}
              onDone={async () => {
                await signOut();
                toast.success("Password changed. Sign in with your new password.");
                router.replace("/login");
              }}
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
