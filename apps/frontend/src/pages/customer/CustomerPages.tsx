import { useState } from 'react';
import { Link, Outlet, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Calendar,
  Heart,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Search,
  Star,
  User,
} from 'lucide-react';
import { INITIAL_MAHARASHTRA_LOCATIONS } from '@locallink/shared';
import { apiRequest, formatInr } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DashboardShell, type SidebarItem } from '../../components/layout/DashboardShell';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Badge, statusBadgeVariant } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { ProviderCard, type ProviderSummary } from '../../components/shared/ProviderCard';
import { EmptyState, PageLoader } from '../../components/ui/States';

const CUSTOMER_NAV: SidebarItem[] = [
  { label: 'Overview', to: '/customer', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { label: 'Explore Services', to: '/explore', icon: <Search className="w-4 h-4" /> },
  { label: 'My Bookings', to: '/customer/bookings', icon: <Calendar className="w-4 h-4" /> },
  { label: 'Messages', to: '/customer/messages', icon: <MessageSquare className="w-4 h-4" /> },
  { label: 'Notifications', to: '/customer/notifications', icon: <Bell className="w-4 h-4" /> },
  { label: 'Saved Providers', to: '/customer/saved', icon: <Heart className="w-4 h-4" /> },
  { label: 'My Reviews', to: '/customer/reviews', icon: <Star className="w-4 h-4" /> },
  { label: 'Addresses', to: '/customer/addresses', icon: <MapPin className="w-4 h-4" /> },
  { label: 'Profile & Settings', to: '/customer/profile', icon: <User className="w-4 h-4" /> },
];

export function CustomerLayout() {
  return (
    <DashboardShell title="Customer Dashboard" roleLabel="Customer Account" items={CUSTOMER_NAV}>
      <Outlet />
    </DashboardShell>
  );
}

interface BookingItem {
  id: string;
  bookingReference: string;
  scheduledDate: string;
  scheduledStart: string;
  scheduledEnd: string;
  status: string;
  priceSnapshotInr: string | number;
  notes?: string | null;
  service: { id: string; title: string };
  provider: { id: string; businessName: string; slug: string; city: string; locality: string };
  address: { label: string; line1: string; locality: string; city: string; pincode: string };
  review?: { id: string; rating: number } | null;
}

export function CustomerOverviewPage() {
  const { user } = useAuth();
  const { data: bookingsRes, isLoading } = useQuery({
    queryKey: ['customer-bookings'],
    queryFn: () => apiRequest<{ success: true; data: BookingItem[] }>('/bookings?limit=20'),
  });

  if (isLoading) return <PageLoader />;
  const bookings = bookingsRes?.data ?? [];
  const activeCount = bookings.filter((b) => ['PENDING', 'ACCEPTED', 'CONFIRMED', 'IN_PROGRESS'].includes(b.status)).length;
  const completedCount = bookings.filter((b) => b.status === 'COMPLETED').length;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[var(--ll-primary)] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Welcome, {user?.fullName}</h2>
          <p className="text-sm text-slate-300 mt-1">
            Preferred city: {user?.customerProfile?.preferredCity ?? 'Dombivli'}
          </p>
        </div>
        <Link to="/explore">
          <Button>Book a New Service</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardBody>
            <p className="text-xs font-medium text-[var(--ll-text-muted)]">Total Bookings</p>
            <p className="text-2xl font-bold text-[var(--ll-primary)] mt-1">{bookings.length}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs font-medium text-[var(--ll-text-muted)]">Active Requests</p>
            <p className="text-2xl font-bold text-[var(--ll-secondary)] mt-1">{activeCount}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs font-medium text-[var(--ll-text-muted)]">Completed Services</p>
            <p className="text-2xl font-bold text-[var(--ll-success)] mt-1">{completedCount}</p>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Recent Bookings"
          action={
            <Link to="/customer/bookings" className="text-sm font-medium text-[var(--ll-secondary)]">
              View all
            </Link>
          }
        />
        <CardBody>
          {bookings.length === 0 ? (
            <EmptyState
              title="No bookings yet"
              description="Discover verified local professionals and book your first service."
              action={
                <Link to="/explore">
                  <Button size="sm">Explore Services</Button>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {bookings.slice(0, 5).map((b) => (
                <div key={b.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Link
                      to={`/customer/bookings/${b.id}`}
                      className="text-sm font-semibold text-[var(--ll-primary)] hover:underline"
                    >
                      {b.service.title} — {b.provider.businessName}
                    </Link>
                    <p className="text-xs text-[var(--ll-text-muted)]">
                      {b.bookingReference} • {new Date(b.scheduledDate).toLocaleDateString('en-IN')} at{' '}
                      {b.scheduledStart}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold">{formatInr(b.priceSnapshotInr)}</span>
                    <Badge variant={statusBadgeVariant(b.status)}>{b.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

export function CustomerBookingsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['customer-bookings'],
    queryFn: () => apiRequest<{ success: true; data: BookingItem[] }>('/bookings?limit=50'),
  });

  if (isLoading) return <PageLoader />;
  const bookings = data?.data ?? [];

  if (bookings.length === 0) {
    return (
      <EmptyState
        title="No bookings found"
        description="Your service bookings and status history will appear here."
        action={
          <Link to="/explore">
            <Button>Browse Services</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-3">
      {bookings.map((b) => (
        <Card key={b.id}>
          <CardBody className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-slate-500">{b.bookingReference}</span>
                <Badge variant={statusBadgeVariant(b.status)}>{b.status}</Badge>
              </div>
              <h3 className="text-base font-semibold text-[var(--ll-primary)] mt-1">
                {b.service.title}
              </h3>
              <p className="text-sm text-[var(--ll-text-muted)]">
                {b.provider.businessName} • {new Date(b.scheduledDate).toLocaleDateString('en-IN')} ({b.scheduledStart}–{b.scheduledEnd})
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-base font-bold text-[var(--ll-primary)]">
                {formatInr(b.priceSnapshotInr)}
              </span>
              <Link to={`/customer/bookings/${b.id}`}>
                <Button variant="outline" size="sm">
                  View Details
                </Button>
              </Link>
            </div>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}

export function CustomerBookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [reviewOpen, setReviewOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['booking-detail', id],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: BookingItem & {
          statusHistory: Array<{ id: string; toStatus: string; reason?: string; createdAt: string }>;
        };
      }>(`/bookings/${id}`),
    enabled: Boolean(id),
  });

  const cancelMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/bookings/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'CANCELLED', reason: 'Cancelled by customer' }),
      }),
    onSuccess: () => {
      showToast('Booking cancelled', 'info');
      void queryClient.invalidateQueries({ queryKey: ['booking-detail', id] });
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  const reviewMutation = useMutation({
    mutationFn: () =>
      apiRequest('/reviews', {
        method: 'POST',
        body: JSON.stringify({ bookingId: id, rating, comment }),
      }),
    onSuccess: () => {
      showToast('Review submitted!', 'success');
      setReviewOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['booking-detail', id] });
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  if (isLoading) return <PageLoader />;
  const booking = data?.data;
  if (!booking) return <EmptyState title="Booking not found" description="Invalid booking ID." />;

  const canCancel = ['PENDING', 'ACCEPTED', 'CONFIRMED', 'IN_PROGRESS'].includes(booking.status);
  const canReview = booking.status === 'COMPLETED' && !booking.review;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title={`Booking ${booking.bookingReference}`}
          description={booking.service.title}
          action={<Badge variant={statusBadgeVariant(booking.status)}>{booking.status}</Badge>}
        />
        <CardBody className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-[var(--ll-text-muted)]">Provider</p>
              <Link
                to={`/providers/${booking.provider.slug}`}
                className="font-semibold text-[var(--ll-secondary)] hover:underline"
              >
                {booking.provider.businessName}
              </Link>
            </div>
            <div>
              <p className="text-xs text-[var(--ll-text-muted)]">Schedule</p>
              <p className="font-medium">
                {new Date(booking.scheduledDate).toLocaleDateString('en-IN')} at{' '}
                {booking.scheduledStart} – {booking.scheduledEnd}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--ll-text-muted)]">Service Address</p>
              <p className="font-medium">
                {booking.address.line1}, {booking.address.locality}, {booking.address.city} (
                {booking.address.pincode})
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--ll-text-muted)]">Locked Price Snapshot</p>
              <p className="text-lg font-bold text-[var(--ll-primary)]">
                {formatInr(booking.priceSnapshotInr)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-100">
            <Link to="/customer/messages">
              <Button variant="outline" size="sm">
                <MessageSquare className="w-4 h-4" /> Message Provider
              </Button>
            </Link>
            {canReview && (
              <Button size="sm" onClick={() => setReviewOpen(true)}>
                <Star className="w-4 h-4" /> Write Review
              </Button>
            )}
            {canCancel && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => cancelMutation.mutate()}
                loading={cancelMutation.isPending}
              >
                Cancel Booking
              </Button>
            )}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Status Timeline" />
        <CardBody className="space-y-3">
          {booking.statusHistory.map((h) => (
            <div key={h.id} className="flex items-start justify-between text-sm border-b border-slate-100 pb-2 last:border-0">
              <div>
                <Badge variant={statusBadgeVariant(h.toStatus)}>{h.toStatus}</Badge>
                {h.reason && <p className="text-xs text-slate-600 mt-1">{h.reason}</p>}
              </div>
              <span className="text-xs text-slate-400">
                {new Date(h.createdAt).toLocaleString('en-IN')}
              </span>
            </div>
          ))}
        </CardBody>
      </Card>

      <Modal isOpen={reviewOpen} onClose={() => setReviewOpen(false)} title="Review Completed Service">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            reviewMutation.mutate();
          }}
          className="space-y-4"
        >
          <Select label="Rating" value={String(rating)} onChange={(e) => setRating(Number(e.target.value))}>
            <option value="5">5 — Excellent</option>
            <option value="4">4 — Good</option>
            <option value="3">3 — Average</option>
            <option value="2">2 — Below Average</option>
            <option value="1">1 — Poor</option>
          </Select>
          <Textarea
            label="Your Review (min 10 characters)"
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReviewOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={reviewMutation.isPending}>
              Submit Review
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function CustomerSavedProvidersPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['customer-favourites'],
    queryFn: () =>
      apiRequest<{ success: true; data: Array<{ id: string; provider: ProviderSummary }> }>(
        '/users/favourites',
      ),
  });
  if (isLoading) return <PageLoader />;
  const items = data?.data ?? [];
  if (items.length === 0) {
    return (
      <EmptyState
        title="No saved providers"
        description="Save your favourite local professionals for quick re-booking."
      />
    );
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((fav) => (
        <ProviderCard key={fav.id} provider={fav.provider} />
      ))}
    </div>
  );
}

export function CustomerReviewsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['my-reviews'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: Array<{
          id: string;
          rating: number;
          comment: string;
          createdAt: string;
          provider: { businessName: string; slug: string };
        }>;
      }>('/reviews/mine'),
  });
  if (isLoading) return <PageLoader />;
  const reviews = data?.data ?? [];
  if (reviews.length === 0) {
    return (
      <EmptyState
        title="No reviews written yet"
        description="You can review a provider once your booking is marked completed."
      />
    );
  }
  return (
    <div className="space-y-3">
      {reviews.map((r) => (
        <Card key={r.id}>
          <CardBody>
            <div className="flex items-center justify-between">
              <Link to={`/providers/${r.provider.slug}`} className="font-semibold text-[var(--ll-primary)]">
                {r.provider.businessName}
              </Link>
              <span className="text-sm font-bold text-amber-600">{r.rating}/5 ★</span>
            </div>
            <p className="text-sm text-slate-700 mt-2">{r.comment}</p>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}

export function CustomerAddressesPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    label: 'Home',
    line1: '',
    locality: 'Dombivli East',
    city: 'Dombivli',
    pincode: '421201',
    isDefault: true,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['my-addresses'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: Array<{
          id: string;
          label: string;
          line1: string;
          locality: string;
          city: string;
          pincode: string;
          isDefault: boolean;
        }>;
      }>('/users/addresses'),
  });

  const addMutation = useMutation({
    mutationFn: () =>
      apiRequest('/users/addresses', { method: 'POST', body: JSON.stringify(form) }),
    onSuccess: () => {
      showToast('Address saved', 'success');
      setForm({ ...form, line1: '' });
      void queryClient.invalidateQueries({ queryKey: ['my-addresses'] });
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  const delMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/users/addresses/${id}`, { method: 'DELETE' }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['my-addresses'] }),
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader title="Add New Address" />
        <CardBody>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addMutation.mutate();
            }}
            className="space-y-3"
          >
            <Input
              label="Label"
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              required
            />
            <Input
              label="Address Line 1"
              value={form.line1}
              onChange={(e) => setForm({ ...form, line1: e.target.value })}
              required
            />
            <div className="grid grid-cols-3 gap-2">
              <Select
                label="City"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              >
                {INITIAL_MAHARASHTRA_LOCATIONS.map((l) => (
                  <option key={l.city} value={l.city}>
                    {l.city}
                  </option>
                ))}
              </Select>
              <Input
                label="Locality"
                value={form.locality}
                onChange={(e) => setForm({ ...form, locality: e.target.value })}
                required
              />
              <Input
                label="Pincode"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                required
              />
            </div>
            <Button type="submit" loading={addMutation.isPending}>
              Save Address
            </Button>
          </form>
        </CardBody>
      </Card>

      <div className="space-y-3">
        {(data?.data ?? []).map((addr) => (
          <Card key={addr.id}>
            <CardBody className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{addr.label}</span>
                  {addr.isDefault && <Badge variant="info">Default</Badge>}
                </div>
                <p className="text-sm text-slate-600 mt-1">
                  {addr.line1}, {addr.locality}, {addr.city} – {addr.pincode}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => delMutation.mutate(addr.id)}>
                Delete
              </Button>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function CustomerProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [preferredCity, setPreferredCity] = useState(
    user?.customerProfile?.preferredCity ?? 'Dombivli',
  );

  const mutation = useMutation({
    mutationFn: () =>
      apiRequest('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ fullName, phone, preferredCity }),
      }),
    onSuccess: async () => {
      await refreshUser();
      showToast('Profile updated', 'success');
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  return (
    <Card className="max-w-xl">
      <CardHeader title="My Profile & Preferences" />
      <CardBody>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
          className="space-y-4"
        >
          <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          <Input label="Mobile Number" value={phone} onChange={(e) => setPhone(e.target.value)} required />
          <Select
            label="Preferred City"
            value={preferredCity}
            onChange={(e) => setPreferredCity(e.target.value)}
          >
            {INITIAL_MAHARASHTRA_LOCATIONS.map((l) => (
              <option key={l.city} value={l.city}>
                {l.city}
              </option>
            ))}
          </Select>
          <Button type="submit" loading={mutation.isPending}>
            Save Changes
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}
