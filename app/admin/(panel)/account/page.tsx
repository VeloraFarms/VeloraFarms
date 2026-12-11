import type { Metadata } from "next";
import { Suspense } from "react";
import { adminAccount } from "@/lib/server/admin";
import { Card, CardTitle, formatDate, PageHeader, Skeleton } from "../../_ui/ui";
import PasswordForm from "./PasswordForm";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Account" description="Your admin login." />
      <Suspense fallback={<Skeleton rows={2} />}>
        <Account />
      </Suspense>
    </>
  );
}

async function Account() {
  const a = await adminAccount();
  return (
    <div className="grid max-w-5xl items-start gap-6 lg:grid-cols-2">
      <Card className="p-4 sm:p-5 lg:p-6">
        <CardTitle>Login details</CardTitle>
        <dl className="flex flex-col gap-3">
          <div>
            <dt className="text-sm text-ink-muted">Email</dt>
            <dd className="font-semibold">{a.email}</dd>
          </div>
          {a.passwordChangedAt && (
            <div>
              <dt className="text-sm text-ink-muted">Password last changed</dt>
              <dd>{formatDate(a.passwordChangedAt, true)}</dd>
            </div>
          )}
          {a.lastLoginAt && (
            <div>
              <dt className="text-sm text-ink-muted">Last login</dt>
              <dd>{formatDate(a.lastLoginAt, true)}</dd>
            </div>
          )}
        </dl>
      </Card>
      <PasswordForm />
    </div>
  );
}
