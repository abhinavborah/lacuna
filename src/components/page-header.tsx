export function PageHeader({ title, children, actions }: { title: React.ReactNode; children?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <header className="relative isolate flex flex-wrap items-end justify-between gap-4 px-4 pt-7 pb-6 md:px-8 md:pt-10">
      {/* Spans the whole pane, past the centered frame on wide screens. */}
      <div aria-hidden className="page-wash absolute inset-y-0 left-1/2 -z-10 w-[100vw] -translate-x-1/2" />
      <div className="min-w-0">
        <h1 className="font-serif text-3xl leading-tight font-medium text-balance">{title}</h1>
        {children && <div className="mt-1.5 max-w-prose text-sm text-muted-foreground">{children}</div>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}
