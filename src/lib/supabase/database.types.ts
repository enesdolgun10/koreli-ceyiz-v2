// Şemadan üretildi (supabase gen types). Şema değişince yeniden üretin.
import type { OrderItem, OrderStatus } from "../shop";

type Timestamps = { created_at: string; updated_at: string };

type CategoryRow = Timestamps & {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  sort_order: number;
  is_active: boolean;
};

type ProductRow = Timestamps & {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  old_price: number | null;
  images: string[];
  options: string[];
  image_options: Record<string, string>;
  brand: string | null;
  /** null: adet girilmemiş, sayılmaz. */
  stock: number | null;
  /** Veritabanı stock alanından hesaplar, yazılamaz. */
  readonly in_stock: boolean;
  is_active: boolean;
  sort_order: number;
  /** Fiyatın son belirlendiği ya da doğrulandığı an; fiyat değişince veritabanı yazar. null: eski siteden. */
  price_checked_at: string | null;
};

type OrderRow = Timestamps & {
  id: number;
  token: string;
  status: OrderStatus;
  payment_method: "havale" | "kart";
  customer_name: string;
  phone: string;
  email: string;
  city: string;
  district: string;
  address: string;
  note: string | null;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  seller: Record<string, string>;
  tracking: string | null;
  admin_note: string | null;
  user_id: string | null;
  customer_cancelled_at: string | null;
  shipped_mail_at: string | null;
};

type CustomerRow = Timestamps & {
  user_id: string;
  name: string;
  phone: string;
  city: string;
  district: string;
  address: string;
};

type SettingRow = { key: string; value: string; updated_at: string };

type Table<Row, Required extends keyof Row, Rel extends unknown[] = []> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Omit<Row, Required>>;
  Update: Partial<Row>;
  Relationships: Rel;
};

export type Database = {
  __InternalSupabase: { PostgrestVersion: "17.1" };
  public: {
    Tables: {
      categories: Table<CategoryRow, "name" | "slug">;
      products: Table<
        ProductRow,
        "name" | "slug" | "price" | "category_id",
        [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ]
      >;
      settings: Table<SettingRow, "key">;
      orders: Table<OrderRow, never>;
      customers: Table<CustomerRow, "name" | "phone" | "city" | "district" | "address">;
    };
    Views: Record<never, never>;
    Functions: {
      place_order: { Args: { p: Record<string, unknown> }; Returns: string };
      get_order: { Args: { p_token: string }; Returns: CustomerOrder | null };
      cancel_order: { Args: { p_token: string }; Returns: boolean };
      my_orders: { Args: Record<never, never>; Returns: Pick<OrderRow, "id" | "token" | "status" | "total" | "items" | "created_at">[] };
      delete_my_account: { Args: Record<never, never>; Returns: boolean };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};

export type Category = CategoryRow;
export type Product = ProductRow;
export type Order = OrderRow;
/** get_order'ın döndürdüğü: mağazanın iç notu yoktur. */
export type CustomerOrder = Omit<OrderRow, "admin_note" | "updated_at" | "user_id">;
