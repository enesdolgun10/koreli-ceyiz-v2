"use client";

import { useRouter } from "next/navigation";
import { saveOrder } from "@/lib/admin/actions";
import { orderSchema, type OrderInput } from "@/lib/admin/schemas";
import { ORDER_STATUS, orderStatuses, type OrderStatus } from "@/lib/shop";
import { Field, SaveBar } from "./fields";
import { useAdminForm } from "./use-form";

export function OrderForm({ id, initial }: { id: number; initial: OrderInput }) {
  const router = useRouter();
  const { values, set, errors, pending, submit } = useAdminForm<OrderInput>({
    initial,
    schema: orderSchema,
    save: (input) => saveOrder(id, input),
    onSaved: () => router.push("/admin/siparisler"),
  });
  return (
    <form onSubmit={submit} noValidate className="grid gap-6">
      <Field label="Durum" error={errors.status} hint="Müşteri kendi sipariş sayfasında bunu görür.">
        <select className="alan" value={values.status} onChange={(event) => set("status", event.target.value as OrderStatus)}>
          {orderStatuses.map((status) => (
            <option key={status} value={status}>
              {ORDER_STATUS[status].label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Kargo takibi" error={errors.tracking} hint="Kargo firması ve takip numarası. Müşteri de görür.">
        <input className="alan" value={values.tracking} onChange={(event) => set("tracking", event.target.value)} />
      </Field>
      <Field label="Kendinize not" error={errors.note} hint="Müşteri görmez.">
        <textarea className="alan min-h-24 py-3" value={values.note} onChange={(event) => set("note", event.target.value)} />
      </Field>
      <SaveBar pending={pending} label="Siparişi kaydet" />
    </form>
  );
}
