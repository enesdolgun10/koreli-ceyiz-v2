"use client";

import { useRouter } from "next/navigation";
import { saveOrder } from "@/lib/admin/actions";
import { orderSchema, type OrderInput } from "@/lib/admin/schemas";
import { ORDER_STATUS, orderStatuses, type OrderStatus } from "@/lib/shop";
import { Field, SaveBar, Toggle } from "./fields";
import { useAdminForm } from "./use-form";

type Props = {
  id: number;
  initial: OrderInput;
  email: string;
  /** Sunucuda e-posta ayarı var mı. */
  mailReady: boolean;
  /** Kargo e-postası daha önce gittiyse tarihi. */
  mailedAt: string | null;
};

export function OrderForm({ id, initial, email, mailReady, mailedAt }: Props) {
  const router = useRouter();
  const { values, set, errors, pending, submit } = useAdminForm<OrderInput>({
    initial,
    schema: orderSchema,
    save: (input) => saveOrder(id, input, initial.status),
    onSaved: () => router.push("/admin/siparisler"),
  });
  const cancelling = values.status === "iptal" && initial.status !== "iptal";
  const changeStatus = (status: OrderStatus) => {
    set("status", status);
    set("notify", mailReady && (status === "iptal" || !mailedAt));
  };
  return (
    <form onSubmit={submit} noValidate className="grid gap-6">
      <Field label="Durum" error={errors.status} hint="Müşteri kendi sipariş sayfasında bunu görür.">
        <select className="alan" value={values.status} onChange={(event) => changeStatus(event.target.value as OrderStatus)}>
          {orderStatuses.map((status) => (
            <option key={status} value={status}>
              {ORDER_STATUS[status].label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Kargo takibi" error={errors.tracking} hint="Kargo firmasının gönderdiği linki yapıştırın, müşteriye düğme olarak görünür. Link yoksa firma adını ve takip numarasını yazın.">
        <input className="alan" value={values.tracking} onChange={(event) => set("tracking", event.target.value)} />
      </Field>
      {values.status === "kargoda" &&
        (mailReady ? (
          <Toggle
            label="Müşteriye e-posta gönder"
            hint={mailedAt ? `${mailedAt} tarihinde gönderildi. Yeniden göndermek için işaretleyin.` : `Kaydedince ${email} adresine "Siparişiniz kargoya verildi" yazısı ve takip linki gider.`}
            checked={values.notify}
            onChange={(checked) => set("notify", checked)}
          />
        ) : (
          <p className="text-sm text-gri">Kargo e-postası henüz ayarlanmadı. Müşteriye WhatsApp&apos;tan haber verin.</p>
        ))}
      {cancelling &&
        (mailReady ? (
          <>
            <Toggle
              label="Müşteriye e-posta gönder"
              hint={`Kaydedince ${email} adresine "Siparişiniz iptal edildi" yazısı gider. ${initial.status === "yeni" ? "Havale yapmaması söylenir." : "Ödemesinin en geç 14 gün içinde iade edileceği yazılır."}`}
              checked={values.notify}
              onChange={(checked) => set("notify", checked)}
            />
            {values.notify && (
              <Field label="İptal nedeni" error={errors.reason} hint="Müşteriye giden e-postada görünür. Boş bırakabilirsiniz.">
                <input className="alan" placeholder="Ürün tükendi" value={values.reason} onChange={(event) => set("reason", event.target.value)} />
              </Field>
            )}
          </>
        ) : (
          <p className="text-sm text-gri">E-posta henüz ayarlanmadı. İptali müşteriye WhatsApp&apos;tan haber verin.</p>
        ))}
      <Field label="Kendinize not" error={errors.note} hint="Müşteri görmez.">
        <textarea className="alan min-h-24 py-3" value={values.note} onChange={(event) => set("note", event.target.value)} />
      </Field>
      <SaveBar pending={pending} label="Siparişi kaydet" />
    </form>
  );
}
