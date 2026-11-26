import { Link } from 'react-router-dom';
import { ArrowLeft, LayoutDashboard } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { Button } from '../components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center space-y-5">
      <BrandLogo size="lg" showSubtitle />
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-[#167D8D]">Error 404</p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0B2239]">Page Not Found</h1>
        <p className="max-w-md text-sm text-slate-600 leading-relaxed">
          The route you requested does not exist in AirPilot AI. Return to the live air quality dashboard or landing page.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link to="/dashboard">
          <Button>
            <LayoutDashboard className="h-4 w-4" />
            Go to Dashboard
          </Button>
        </Link>
        <Link to="/">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Landing Page
          </Button>
        </Link>
      </div>
    </div>
  );
}
