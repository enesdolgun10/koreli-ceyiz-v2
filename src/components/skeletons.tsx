export function GridSkeleton() {
  return (
    <div className="sayfa py-28" aria-busy="true" aria-label="Yükleniyor">
      <div className="h-14 w-2/3 max-w-lg bg-krem" />
      <div className="mt-20 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-7 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="aspect-3/4 bg-krem" />
        ))}
      </div>
    </div>
  );
}

export function ProductSkeleton() {
  return (
    <div className="sayfa grid gap-10 py-20 lg:grid-cols-[1.1fr_1fr] lg:gap-20" aria-busy="true" aria-label="Yükleniyor">
      <div className="aspect-3/4 bg-krem" />
      <div className="pt-10">
        <div className="h-12 w-4/5 bg-krem" />
        <div className="mt-8 h-8 w-40 bg-krem" />
      </div>
    </div>
  );
}
