import type { Metadata } from "next";
import { Suspense } from "react";
import { adminOrderAlertEmail, adminSettings } from "@/lib/server/admin";
import { PageHeader, Skeleton } from "../../_ui/ui";
import SettingsForm from "./SettingsForm";

export const metadata: Metadata = { title: "Site Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Site Settings" description="Contact details, social links, the announcement bar, trust badges and FAQs shown across the shop." />
      <Suspense fallback={<Skeleton rows={6} />}>
        <Form />
      </Suspense>
    </>
  );
}

async function Form() {
  const [s, alertEmail] = await Promise.all([adminSettings(), adminOrderAlertEmail()]);
  return <SettingsForm settings={s} alertEmail={alertEmail} />;
}
