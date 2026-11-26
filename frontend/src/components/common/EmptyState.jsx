import { Card, CardContent } from '../ui/Card';

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <Card className="border-dashed border-slate-300/90 bg-white/75">
      <CardContent className="flex flex-col items-center justify-center py-10 text-center space-y-2.5">
        {Icon && (
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#167D8D]/12 text-[#167D8D]">
            <Icon className="h-5.5 w-5.5" />
          </div>
        )}
        <h3 className="text-sm font-bold text-[#0B2239]">{title}</h3>
        {description && <p className="max-w-md text-xs sm:text-sm text-slate-500 leading-relaxed">{description}</p>}
        {action && <div className="pt-2">{action}</div>}
      </CardContent>
    </Card>
  );
}
