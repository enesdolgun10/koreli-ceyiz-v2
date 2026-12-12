"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { ActionResult } from "@/lib/admin/actions";
import { fieldErrors, type FieldErrors } from "@/lib/admin/schemas";
import type { z } from "zod";
import { useNotify, useRunAction } from "./toast";

type Options<T> = {
  initial: T;
  schema: z.ZodType<unknown, T>;
  save: (values: T) => Promise<ActionResult>;
  onSaved: () => void;
  resetAfterSave?: boolean;
};

/** Yönetim formlarının ortak davranışı: önce tarayıcıda, sonra sunucuda doğrula; sonucu bildir. */
export function useAdminForm<T extends object>({ initial, schema, save, onSaved, resetAfterSave }: Options<T>) {
  const notify = useNotify();
  const run = useRunAction();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof T>(key: K, value: T[K] | ((current: T[K]) => T[K])) => {
    setDirty(true);
    setErrors((list) => Object.fromEntries(Object.entries(list).filter(([name]) => name !== key)));
    setValues((all) => ({ ...all, [key]: typeof value === "function" ? (value as (current: T[K]) => T[K])(all[key]) : value }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const check = schema.safeParse(values);
    if (!check.success) {
      setErrors(fieldErrors(check.error));
      notify("error", "Kaydedilmedi. İşaretli alanları düzeltin.");
      return;
    }
    setPending(true);
    const result = await run(() => save(values));
    setPending(false);
    if (!result.ok) {
      setErrors(result.fields ?? {});
      return;
    }
    setErrors({});
    setDirty(false);
    if (resetAfterSave) setValues(initial);
    onSaved();
  };

  return { values, set, errors, pending, submit };
}
