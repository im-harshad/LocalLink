import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal } from 'lucide-react';
import { INITIAL_MAHARASHTRA_LOCATIONS } from '@locallink/shared';
import { apiRequest } from '../../lib/api';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { ProviderCard, type ProviderSummary } from '../../components/shared/ProviderCard';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, SkeletonCard } from '../../components/ui/States';

interface Category {
  id: string;
  name: string;
  slug: string;
}

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') ?? '');
  const [city, setCity] = useState(searchParams.get('city') ?? '');
  const [pincode, setPincode] = useState(searchParams.get('pincode') ?? '');
  const [category, setCategory] = useState(searchParams.get('category') ?? '');
  const [verifiedOnly, setVerifiedOnly] = useState(searchParams.get('verifiedOnly') === 'true');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') ?? 'featured');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setQ(searchParams.get('q') ?? '');
    setCity(searchParams.get('city') ?? '');
    setPincode(searchParams.get('pincode') ?? '');
    setCategory(searchParams.get('category') ?? '');
    setVerifiedOnly(searchParams.get('verifiedOnly') === 'true');
    setSortBy(searchParams.get('sortBy') ?? 'featured');
    setPage(1);
  }, [searchParams]);

  const { data: categoriesRes } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiRequest<{ success: true; data: Category[] }>('/categories'),
  });

  const queryString = new URLSearchParams({
    page: String(page),
    limit: '12',
    ...(q ? { q } : {}),
    ...(city ? { city } : {}),
    ...(pincode ? { pincode } : {}),
    ...(category ? { category } : {}),
    ...(verifiedOnly ? { verifiedOnly: 'true' } : {}),
    sortBy,
  }).toString();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['providers-search', queryString],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: ProviderSummary[];
        meta: { page: number; totalPages: number; total: number };
      }>(`/providers?${queryString}`),
  });

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    const next = new URLSearchParams();
    if (q) next.set('q', q);
    if (city) next.set('city', city);
    if (pincode) next.set('pincode', pincode);
    if (category) next.set('category', category);
    if (verifiedOnly) next.set('verifiedOnly', 'true');
    if (sortBy) next.set('sortBy', sortBy);
    setSearchParams(next);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 w-full flex-1">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--ll-primary)]">
            Explore Local Service Providers
          </h1>
          <p className="text-sm text-[var(--ll-text-muted)] mt-1">
            Filter by category, city across India, pincode, and verified status.
          </p>
        </div>

        <form
          onSubmit={applyFilters}
          className="mb-8 rounded-2xl border border-[var(--ll-border)] bg-white p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Keyword</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="AC repair, plumber, sofa..."
                className="w-full rounded-lg border border-[var(--ll-border)] pl-9 pr-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">City</label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-lg border border-[var(--ll-border)] px-3 py-2 text-sm bg-white"
            >
              <option value="">All Cities</option>
              {INITIAL_MAHARASHTRA_LOCATIONS.map((loc) => (
                <option key={loc.city} value={loc.city}>
                  {loc.city}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Pincode</label>
            <input
              type="text"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="e.g. 421201"
              className="w-full rounded-lg border border-[var(--ll-border)] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-[var(--ll-border)] px-3 py-2 text-sm bg-white"
            >
              <option value="">All Categories</option>
              {(categoriesRes?.data ?? []).map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Button type="submit" className="w-full">
              <SlidersHorizontal className="w-4 h-4" />
              Apply
            </Button>
          </div>

          <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="rounded border-slate-300 text-[var(--ll-secondary)]"
              />
              Verified Providers Only
            </label>

            <div className="flex items-center gap-2 text-sm">
              <span className="text-slate-500">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-lg border border-[var(--ll-border)] px-2.5 py-1.5 text-sm bg-white"
              >
                <option value="featured">Recommended</option>
                <option value="rating">Highest Rated</option>
                <option value="bookings">Most Booked</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </div>
        </form>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : (data?.data ?? []).length === 0 ? (
          <EmptyState
            title="No providers matched your filters"
            description="Try clearing your pincode or selecting another nearby city such as Dombivli, Kalyan, or Thane."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setQ('');
                  setCity('');
                  setPincode('');
                  setCategory('');
                  setVerifiedOnly(false);
                  setSearchParams({});
                }}
              >
                Reset Filters
              </Button>
            }
          />
        ) : (
          <>
            <p className="text-xs text-[var(--ll-text-muted)] mb-4">
              Showing {data?.data.length} of {data?.meta.total} professionals
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {data!.data.map((p) => (
                <ProviderCard key={p.id} provider={p} />
              ))}
            </div>

            {data!.meta.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <span className="text-sm text-slate-600">
                  Page {page} of {data!.meta.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= data!.meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      <Footer />
    </div>
  );
}
