import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';

export function ErrorState({
  title = 'Unable to load environmental data',
  message = 'A network or upstream provider issue occurred.',
  onRetry,
}) {
  return (
    <Card className="border-red-200/90 bg-red-50/50">
      <CardContent className="flex flex-col items-start gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
            <AlertTriangle className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#0B2239]">{title}</p>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">{message}</p>
          </div>
        </div>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
