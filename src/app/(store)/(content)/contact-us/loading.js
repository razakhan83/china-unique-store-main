// Mirrors the Contact page layout so nothing jumps when it arrives.
export default function Loading() {
  const bar = 'animate-pulse rounded bg-muted';
  return (
    <div className="container mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 sm:pt-10" aria-hidden>
      <div className={`${bar} mb-6 h-4 w-32`} />
      <div className="border-b border-border pb-6">
        <div className={`${bar} h-8 w-44`} />
        <div className={`${bar} mt-3 h-4 w-full max-w-md`} />
      </div>
      <div className="grid gap-10 pt-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <div className={`${bar} h-12 w-full sm:w-60`} />
          <div className="mt-6 border-t border-border">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex min-h-14 items-center border-b border-border">
                <div className={`${bar} h-4 w-2/3`} />
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-3">
          <div className={`${bar} h-4 w-28`} />
          <div className={`${bar} h-4 w-full`} />
          <div className={`${bar} h-4 w-3/4`} />
        </div>
      </div>
    </div>
  );
}
