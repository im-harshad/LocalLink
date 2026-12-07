import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { formatInr } from '../../lib/api';

export interface ProviderSummary {
  id: string;
  businessName: string;
  slug: string;
  tagline?: string | null;
  city: string;
  locality: string;
  pincode: string;
  isVerified: boolean;
  isFeatured: boolean;
  averageRating: number | string;
  totalReviews: number;
  experienceYears: number;
  primaryCategory?: { name: string; slug: string };
  services?: Array<{ id: string; title: string; priceInr: number | string }>;
}

export function ProviderCard({ provider }: { provider: ProviderSummary }) {
  const minPrice = provider.services?.length
    ? Math.min(...provider.services.map((s) => Number(s.priceInr)))
    : null;

  return (
    <div className="group flex flex-col justify-between rounded-2xl border border-[var(--ll-border)] bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            {provider.primaryCategory && (
              <span className="text-xs font-medium text-[var(--ll-secondary)]">
                {provider.primaryCategory.name}
              </span>
            )}
            <Link
              to={`/providers/${provider.slug}`}
              className="mt-0.5 block text-base font-bold text-[var(--ll-primary)] group-hover:text-[var(--ll-secondary)]"
            >
              {provider.businessName}
            </Link>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            {provider.isVerified && (
              <Badge variant="success">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified
              </Badge>
            )}
            {provider.isFeatured && (
              <Badge variant="info">
                <Sparkles className="w-3 h-3" />
                Sponsored
              </Badge>
            )}
          </div>
        </div>

        {provider.tagline && (
          <p className="mt-2 text-sm text-[var(--ll-text-muted)] line-clamp-2">{provider.tagline}</p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            {provider.locality}, {provider.city} ({provider.pincode})
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-amber-600">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            {Number(provider.averageRating).toFixed(1)} ({provider.totalReviews})
          </span>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        <div>
          {minPrice !== null ? (
            <p className="text-xs text-[var(--ll-text-muted)]">
              Starting at{' '}
              <span className="text-sm font-bold text-[var(--ll-text)]">{formatInr(minPrice)}</span>
            </p>
          ) : (
            <p className="text-xs text-[var(--ll-text-muted)]">{provider.experienceYears}+ yrs exp</p>
          )}
        </div>
        <Link
          to={`/providers/${provider.slug}`}
          className="rounded-lg bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-[var(--ll-primary)] hover:bg-[var(--ll-secondary)] hover:text-white transition-colors"
        >
          View Profile
        </Link>
      </div>
    </div>
  );
}
