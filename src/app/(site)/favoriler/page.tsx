import type { Metadata } from "next";
import { PageHeading } from "@/components/page-heading";
import { FavoritesList } from "./favorites-list";

export const metadata: Metadata = {
  title: "Favorileriniz",
  robots: { index: false },
  alternates: { canonical: "/favoriler" },
};

export default function FavoritesPage() {
  return (
    <>
      <PageHeading crumbs={[{ name: "Favoriler", href: "/favoriler" }]} title="Favorileriniz" />
      <div className="sayfa min-h-[40svh] pb-24 lg:pb-36">
        <FavoritesList />
      </div>
    </>
  );
}
