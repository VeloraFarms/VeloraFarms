// Instant placeholder while a product page streams in (navigating between products).
export default function ProductLoading() {
  return (
    <main aria-busy="true" className="flex-1">
      <span className="sr-only">Loading product</span>
      <div className="container-main animate-pulse pb-[clamp(2.5rem,4.5vw,4.5rem)] pt-[clamp(1.25rem,2.5vw,2rem)]">
        <div className="h-5 w-56 rounded bg-cream-200" />
        <div className="mt-5 grid gap-8 lg:grid-cols-2 lg:gap-14 3xl:gap-20">
          <div>
            <div className="aspect-square w-full rounded-2xl bg-cream-100" />
            <div className="mt-3 grid grid-cols-4 gap-2 sm:gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="aspect-square rounded-xl bg-cream-100" />
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <div className="h-4 w-48 rounded bg-cream-200" />
            <div className="h-12 w-4/5 rounded bg-cream-200" />
            <div className="h-10 w-32 rounded bg-cream-200" />
            <div className="h-20 w-full rounded bg-cream-100" />
            <div className="mt-4 h-14 w-full rounded-full bg-cream-200" />
          </div>
        </div>
      </div>
    </main>
  );
}
