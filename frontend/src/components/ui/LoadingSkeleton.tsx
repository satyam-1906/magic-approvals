export function CardGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="h-44 animate-pulse rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5"
        >
          <div className="h-8 w-12 rounded-lg bg-[var(--surface-subtle)]" />
          <div className="mt-4 h-4 w-3/4 rounded bg-[var(--surface-subtle)]" />
          <div className="mt-2 h-3 w-1/2 rounded bg-[var(--surface-subtle)]" />
          <div className="mt-6 h-3 w-full rounded bg-[var(--surface-subtle)]" />
        </div>
      ))}
    </div>
  );
}

export function DossierSkeleton() {
  return (
    <div className="space-y-5 animate-pulse" aria-busy="true">
      <div className="h-40 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6">
        <div className="h-4 w-32 rounded bg-[var(--surface-subtle)]" />
        <div className="mt-3 h-7 w-2/3 rounded bg-[var(--surface-subtle)]" />
        <div className="mt-6 grid grid-cols-4 gap-4">
          <div className="h-8 rounded bg-[var(--surface-subtle)]" />
          <div className="h-8 rounded bg-[var(--surface-subtle)]" />
          <div className="h-8 rounded bg-[var(--surface-subtle)]" />
          <div className="h-8 rounded bg-[var(--surface-subtle)]" />
        </div>
      </div>
      <div className="h-64 rounded-2xl border border-[var(--line)] bg-[var(--surface)]" />
    </div>
  );
}
