"use client";

import { useRef, useTransition } from "react";
import { changeAdminPassword } from "../../_actions/auth";
import { useRunAction, useToast } from "../../_ui/Toast";
import { btn, Card, CardTitle, Field, inputCls } from "../../_ui/ui";

export default function PasswordForm() {
  const run = useRunAction();
  const toast = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();

  return (
    <Card className="p-4 sm:p-5 lg:p-6">
      <CardTitle hint="Other devices where you are logged in will be logged out.">Change password</CardTitle>
      <form
        ref={formRef}
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const next = String(fd.get("next") ?? "");
          if (next !== String(fd.get("confirm") ?? "")) return toast("The new passwords don't match.", "error");
          start(async () => {
            if (await run(() => changeAdminPassword({ current: String(fd.get("current") ?? ""), next }), "Password changed")) {
              formRef.current?.reset();
            }
          });
        }}
      >
        <Field label="Current password" htmlFor="ap-current">
          <input id="ap-current" name="current" type="password" required autoComplete="current-password" maxLength={128} className={inputCls} />
        </Field>
        <Field label="New password" htmlFor="ap-next" hint="At least 8 characters, with a letter and a number.">
          <input id="ap-next" name="next" type="password" required minLength={8} maxLength={128} autoComplete="new-password" className={inputCls} />
        </Field>
        <Field label="Confirm new password" htmlFor="ap-confirm">
          <input id="ap-confirm" name="confirm" type="password" required minLength={8} maxLength={128} autoComplete="new-password" className={inputCls} />
        </Field>
        <div>
          <button type="submit" disabled={pending} className={btn.primary}>
            {pending ? "Saving..." : "Change Password"}
          </button>
        </div>
      </form>
    </Card>
  );
}
