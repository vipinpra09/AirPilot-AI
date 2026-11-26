export function PageHeader({ title, subtitle, actions, eyebrow }) {
  return (
    <div className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200/70 pb-4">
      <div className="space-y-1">
        {eyebrow && (
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#167D8D]">{eyebrow}</p>
        )}
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B2239]">{title}</h1>
        {subtitle && <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
