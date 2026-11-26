import { Clock, Database, Radio } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { formatTimestamp } from '../../lib/aqiUtils';

export function DataSourceBadge({ primary }) {
  if (!primary) return null;
  const isMeasured = primary.dataType === 'measured';
  const isStale = primary.freshness?.isStale;

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <Badge tone={isMeasured ? 'success' : 'teal'}>
        {isMeasured ? <Radio className="h-3 w-3" /> : <Database className="h-3 w-3" />}
        {isMeasured ? 'Measured Station' : 'Modeled Forecast / Fallback'}
      </Badge>
      <Badge tone="neutral">Standard: Indian CPCB NAQI</Badge>
      <Badge tone={isStale ? 'warning' : 'mint'}>
        <Clock className="h-3 w-3" />
        {primary.freshness?.label || formatTimestamp(primary.measuredAt)}
      </Badge>
    </div>
  );
}
