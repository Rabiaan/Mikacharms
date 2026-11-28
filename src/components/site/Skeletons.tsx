export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="animate-pulse rounded-none border border-[#E3DDCF] bg-[#F9F7F3] p-4">
          <div className="aspect-square w-full rounded-none bg-[#E3DDD2]" />
          <div className="mt-4 h-3 w-2/3 rounded-none bg-[#E3DDD2]" />
          <div className="mt-2 h-4 w-full rounded-none bg-[#E3DDD2]" />
          <div className="mt-4 h-4 w-1/3 rounded-none bg-[#E3DDD2]" />
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-24 sm:px-12" aria-hidden="true">
      <div className="animate-pulse space-y-6">
        <div className="h-12 w-1/2 rounded-none bg-[#E3DDD2]" />
        <div className="h-4 w-2/3 rounded-none bg-[#E3DDD2]" />
        <ProductGridSkeleton />
      </div>
    </div>
  );
}
