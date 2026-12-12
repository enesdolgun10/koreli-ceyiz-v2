"use client";

import { saveSettings } from "@/lib/admin/actions";
import { settingsSchema, type SettingsInput } from "@/lib/admin/schemas";
import { Field, SaveBar } from "./fields";
import { useAdminForm } from "./use-form";

export function SettingsForm({ initial }: { initial: SettingsInput }) {
  const { values, set, errors, pending, submit } = useAdminForm<SettingsInput>({
    initial,
    schema: settingsSchema,
    save: saveSettings,
    onSaved: () => {},
  });
  return (
    <form onSubmit={submit} noValidate className="mt-8 grid max-w-xl gap-6">
      <Field label="Hafta içi ve cumartesi" error={errors.weekdays} hint="Örnek: 09:30 - 19:30. Google'a da bu saatler bildirilir.">
        <input className="alan" value={values.weekdays} onChange={(event) => set("weekdays", event.target.value)} aria-invalid={!!errors.weekdays} />
      </Field>
      <Field label="Pazar" error={errors.sunday} hint="Örnek: Pazar günleri kapalıyız.">
        <input className="alan" value={values.sunday} onChange={(event) => set("sunday", event.target.value)} aria-invalid={!!errors.sunday} />
      </Field>
      <SaveBar pending={pending} label="Saatleri kaydet" />
    </form>
  );
}
