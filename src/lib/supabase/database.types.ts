// Şemadan üretildi (supabase gen types). Şema değişince yeniden üretin.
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
  in_stock: boolean;
  is_active: boolean;
  sort_order: number;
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
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};

export type Category = CategoryRow;
export type Product = ProductRow;
