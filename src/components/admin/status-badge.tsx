import { ORDER_STATUS, type OrderStatus } from "@/lib/shop";

const colors: Record<OrderStatus, string> = {
  yeni: "bg-[#fff0d6] text-[#7a4d00]",
  odendi: "bg-[#dff3e8] text-[#0e5c3a]",
  kargoda: "bg-[#e1ecf8] text-[#1c4a78]",
  teslim: "bg-antrasit/8 text-antrasit",
  iptal: "bg-[#fbe3e3] text-[#8f1d1d]",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`inline-block px-2.5 py-1 text-sm font-medium ${colors[status]}`}>{ORDER_STATUS[status].label}</span>;
}
