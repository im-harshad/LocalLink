import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Briefcase,
  Calendar,
  Clock,
  CreditCard,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  Star,
  Store,
} from 'lucide-react';
import { INITIAL_MAHARASHTRA_LOCATIONS } from '@locallink/shared';
import { apiRequest, formatInr } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { DashboardShell, type SidebarItem } from '../../components/layout/DashboardShell';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Badge, statusBadgeVariant } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, PageLoader } from '../../components/ui/States';

const PROVIDER_NAV: SidebarItem[] = [
  { label: 'Overview', to: '/provider', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { label: 'Business Profile', to: '/provider/profile', icon: <Store className="w-4 h-4" /> },
  { label: 'Manage Services', to: '/provider/services', icon: <Briefcase className="w-4 h-4" /> },
  { label: 'Bookings', to: '/provider/bookings', icon: <Calendar className="w-4 h-4" /> },
  { label: 'Availability', to: '/provider/availability', icon: <Clock className="w-4 h-4" /> },
  { label: 'Messages', to: '/provider/messages', icon: <MessageSquare className="w-4 h-4" /> },
  { label: 'Notifications', to: '/provider/notifications', icon: <Bell className="w-4 h-4" /> },
  { label: 'Reviews', to: '/provider/reviews', icon: <Star className="w-4 h-4" /> },
  { label: 'Verification', to: '/provider/verification', icon: <ShieldCheck className="w-4 h-4" /> },
  { label: 'Subscription & Billing', to: '/provider/subscription', icon: <CreditCard className="w-4 h-4" /> },
];

export function ProviderLayout() {
  return (
    <DashboardShell title="Provider Dashboard" roleLabel="Service Provider" items={PROVIDER_NAV}>
      <Outlet />
    </DashboardShell>
  );
}

interface ProviderDashboardData {
  provider: {
    id: string;
    businessName: string;
    verificationStatus: string;
    isVerified: boolean;
    city: string;
    locality: string;
    pincode: string;
    tagline?: string;
    bio: string;
    experienceYears: number;
    serviceAreas: Array<{ id: string; city: string; locality: string; pincode: string }>;
    availabilities: Array<{ dayOfWeek: number; startTime: string; endTime: string; isAvailable: boolean }>;
    verifications: Array<{ id: string; status: string; feedback?: string | null; submittedAt: string }>;
  };
  entitlements: {
    planCode: string;
    planName: string;
    status: string;
    maxServices: number;
    maxServiceAreas: number;
    analyticsAccess: boolean;
    endDate?: string | null;
  };
  stats: {
    pendingBookings: number;
    activeBookings: number;
    completedBookings: number;
    totalReviews: number;
    unreadNotifications: number;
    totalEarningsInr: number;
  };
  recentBookings: Array<{
    id: string;
    bookingReference: string;
    status: string;
    scheduledDate: string;
    scheduledStart: string;
    priceSnapshotInr: string | number;
    service: { title: string };
    customer: { fullName: string; phone: string };
  }>;
}

export function ProviderOverviewPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['provider-dashboard'],
    queryFn: () => apiRequest<{ success: true; data: ProviderDashboardData }>('/providers/me/dashboard'),
  });

  if (isLoading) return <PageLoader />;
  const d = data?.data;
  if (!d) return null;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[var(--ll-primary)] text-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">{d.provider.businessName}</h2>
          <p className="text-sm text-slate-300 mt-1">
            Plan: <span className="font-semibold text-white">{d.entitlements.planName}</span> •
            Verification:{' '}
            <span className="font-semibold text-white">{d.provider.verificationStatus}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={statusBadgeVariant(d.provider.verificationStatus)}>
            {d.provider.isVerified ? 'Verified Provider' : d.provider.verificationStatus}
          </Badge>
          <Badge variant="info">{d.entitlements.planName} Plan</Badge>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Pending Requests', value: d.stats.pendingBookings },
          { label: 'Active Bookings', value: d.stats.activeBookings },
          { label: 'Completed Jobs', value: d.stats.completedBookings },
          { label: 'Completed Value', value: formatInr(d.stats.totalEarningsInr) },
        ].map((s) => (
          <Card key={s.label}>
            <CardBody>
              <p className="text-xs text-[var(--ll-text-muted)]">{s.label}</p>
              <p className="text-2xl font-bold text-[var(--ll-primary)] mt-1">{s.value}</p>
            </CardBody>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader title="Recent Booking Requests" />
        <CardBody>
          {d.recentBookings.length === 0 ? (
            <EmptyState
              title="No bookings yet"
              description="Make sure your services and availability are up to date."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {d.recentBookings.map((b) => (
                <div key={b.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--ll-primary)]">
                      {b.service.title} — {b.customer.fullName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {b.bookingReference} • {new Date(b.scheduledDate).toLocaleDateString('en-IN')} at{' '}
                      {b.scheduledStart}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold">{formatInr(b.priceSnapshotInr)}</span>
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

export function ProviderProfilePage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['provider-dashboard'],
    queryFn: () => apiRequest<{ success: true; data: ProviderDashboardData }>('/providers/me/dashboard'),
  });

  const p = data?.data.provider;
  const [businessName, setBusinessName] = useState('');
  const [tagline, setTagline] = useState('');
  const [bio, setBio] = useState('');
  const [areaCity, setAreaCity] = useState('Dombivli');
  const [areaLocality, setAreaLocality] = useState('');
  const [areaPincode, setAreaPincode] = useState('');

  React.useEffect(() => {
    if (p) {
      setBusinessName(p.businessName);
      setTagline(p.tagline ?? '');
      setBio(p.bio);
    }
  }, [p]);

  const updateMutation = useMutation({
    mutationFn: () =>
      apiRequest('/providers/me', {
        method: 'PATCH',
        body: JSON.stringify({ businessName, tagline, bio }),
      }),
    onSuccess: () => {
      showToast('Business profile updated', 'success');
      void queryClient.invalidateQueries({ queryKey: ['provider-dashboard'] });
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  const addAreaMutation = useMutation({
    mutationFn: () =>
      apiRequest('/providers/me/service-areas', {
        method: 'POST',
        body: JSON.stringify({ city: areaCity, locality: areaLocality, pincode: areaPincode }),
      }),
    onSuccess: () => {
      showToast('Service area added', 'success');
      setAreaLocality('');
      setAreaPincode('');
      void queryClient.invalidateQueries({ queryKey: ['provider-dashboard'] });
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  if (isLoading || !p) return <PageLoader />;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader title="Business Details" />
        <CardBody>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateMutation.mutate();
            }}
            className="space-y-4"
          >
            <Input
              label="Business Name"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              required
            />
            <Input
              label="Tagline"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
            />
            <Textarea label="Bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} required />
            <Button type="submit" loading={updateMutation.isPending}>
              Save Profile
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Service Areas"
          description={`Allowed: ${data?.data.entitlements.maxServiceAreas} areas on ${data?.data.entitlements.planName} plan`}
        />
        <CardBody className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {p.serviceAreas.map((a) => (
              <Badge key={a.id} variant="info">
                {a.locality}, {a.city} ({a.pincode})
              </Badge>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addAreaMutation.mutate();
            }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3 border-t border-slate-100"
          >
            <Select value={areaCity} onChange={(e) => setAreaCity(e.target.value)}>
              {INITIAL_MAHARASHTRA_LOCATIONS.map((l) => (
                <option key={l.city} value={l.city}>
                  {l.city}
                </option>
              ))}
            </Select>
            <Input
              placeholder="Locality"
              value={areaLocality}
              onChange={(e) => setAreaLocality(e.target.value)}
              required
            />
            <Input
              placeholder="Pincode"
              value={areaPincode}
              onChange={(e) => setAreaPincode(e.target.value)}
              required
            />
            <Button type="submit" size="sm" className="sm:col-span-3" loading={addAreaMutation.isPending}>
              Add Service Area
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}

export function ProviderServicesPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    categoryId: '',
    title: '',
    description: '',
    priceInr: '499',
    durationMinutes: '60',
  });

  const { data: servicesRes, isLoading } = useQuery({
    queryKey: ['provider-services'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: Array<{
          id: string;
          title: string;
          description: string;
          priceInr: string | number;
          durationMinutes: number;
          isActive: boolean;
          category: { name: string };
        }>;
      }>('/services/mine'),
  });

  const { data: catsRes } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiRequest<{ success: true; data: Array<{ id: string; name: string }> }>('/categories'),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/services', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          categoryId: form.categoryId || catsRes?.data[0]?.id,
          priceInr: Number(form.priceInr),
          durationMinutes: Number(form.durationMinutes),
        }),
      }),
    onSuccess: () => {
      showToast('Service listing created', 'success');
      setModalOpen(false);
      setForm({ ...form, title: '', description: '' });
      void queryClient.invalidateQueries({ queryKey: ['provider-services'] });
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/services/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      showToast('Service removed', 'info');
      void queryClient.invalidateQueries({ queryKey: ['provider-services'] });
    },
  });

  if (isLoading) return <PageLoader />;
  const services = servicesRes?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-[var(--ll-primary)]">
          My Services ({services.length})
        </h2>
        <Button onClick={() => setModalOpen(true)}>Add New Service</Button>
      </div>

      {services.length === 0 ? (
        <EmptyState
          title="No services listed yet"
          description="Add your first service with upfront INR pricing so customers can book you."
          action={<Button onClick={() => setModalOpen(true)}>Create Service</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {services.map((s) => (
            <Card key={s.id}>
              <CardBody className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge variant="info">{s.category.name}</Badge>
                    <h3 className="text-base font-semibold text-[var(--ll-primary)] mt-1">{s.title}</h3>
                  </div>
                  <span className="text-base font-bold text-[var(--ll-primary)]">
                    {formatInr(s.priceInr)}
                  </span>
                </div>
                <p className="text-sm text-slate-600">{s.description}</p>
                <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
                  <span>{s.durationMinutes} mins</span>
                  <Button variant="ghost" size="sm" onClick={() => deleteMutation.mutate(s.id)}>
                    Delete
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add New Service">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <Select
            label="Category"
            value={form.categoryId || catsRes?.data[0]?.id || ''}
            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
          >
            {(catsRes?.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Input
            label="Service Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
          <Textarea
            label="Description (min 20 chars)"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              type="number"
              label="Price (INR)"
              value={form.priceInr}
              onChange={(e) => setForm({ ...form, priceInr: e.target.value })}
              required
            />
            <Input
              type="number"
              label="Duration (mins)"
              value={form.durationMinutes}
              onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Publish Service
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ProviderBookingsPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['provider-bookings'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: Array<{
          id: string;
          bookingReference: string;
          status: string;
          scheduledDate: string;
          scheduledStart: string;
          scheduledEnd: string;
          priceSnapshotInr: string | number;
          service: { title: string };
          customer: { fullName: string; phone: string };
          address: { line1: string; locality: string; city: string; pincode: string };
        }>;
      }>('/bookings?limit=50'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/bookings/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      showToast('Booking status updated', 'success');
      void queryClient.invalidateQueries({ queryKey: ['provider-bookings'] });
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  if (isLoading) return <PageLoader />;
  const bookings = data?.data ?? [];
  if (bookings.length === 0) {
    return (
      <EmptyState
        title="No booking requests"
        description="Incoming customer booking requests will appear here."
      />
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((b) => (
        <Card key={b.id}>
          <CardBody className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-slate-500">{b.bookingReference}</span>
                <Badge variant={statusBadgeVariant(b.status)}>{b.status}</Badge>
              </div>
              <h3 className="text-base font-semibold text-[var(--ll-primary)]">{b.service.title}</h3>
              <p className="text-sm text-slate-600">
                Customer: {b.customer.fullName} ({b.customer.phone})
              </p>
              <p className="text-xs text-slate-500">
                {new Date(b.scheduledDate).toLocaleDateString('en-IN')} • {b.scheduledStart}–
                {b.scheduledEnd} • {b.address.line1}, {b.address.locality} ({b.address.pincode})
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base font-bold mr-2">{formatInr(b.priceSnapshotInr)}</span>
              {b.status === 'PENDING' && (
                <>
                  <Button
                    size="sm"
                    onClick={() => statusMutation.mutate({ id: b.id, status: 'ACCEPTED' })}
                  >
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => statusMutation.mutate({ id: b.id, status: 'REJECTED' })}
                  >
                    Reject
                  </Button>
                </>
              )}
              {(b.status === 'ACCEPTED' || b.status === 'CONFIRMED') && (
                <Button
                  size="sm"
                  onClick={() => statusMutation.mutate({ id: b.id, status: 'IN_PROGRESS' })}
                >
                  Start Job
                </Button>
              )}
              {b.status === 'IN_PROGRESS' && (
                <Button
                  size="sm"
                  onClick={() => statusMutation.mutate({ id: b.id, status: 'COMPLETED' })}
                >
                  Mark Completed
                </Button>
              )}
            </div>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function ProviderAvailabilityPage() {
  const { showToast } = useToast();
  const [slots, setSlots] = useState(
    WEEKDAYS.map((_, idx) => ({
      dayOfWeek: idx,
      startTime: '09:00',
      endTime: '20:00',
      isAvailable: idx !== 0,
    })),
  );

  const mutation = useMutation({
    mutationFn: () =>
      apiRequest('/providers/me/availability', {
        method: 'PUT',
        body: JSON.stringify({ slots }),
      }),
    onSuccess: () => showToast('Working hours updated', 'success'),
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  return (
    <Card className="max-w-2xl">
      <CardHeader title="Weekly Availability Schedule" />
      <CardBody className="space-y-3">
        {slots.map((s, idx) => (
          <div
            key={s.dayOfWeek}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0"
          >
            <label className="inline-flex items-center gap-2 text-sm font-medium w-32">
              <input
                type="checkbox"
                checked={s.isAvailable}
                onChange={(e) => {
                  const next = [...slots];
                  next[idx] = { ...s, isAvailable: e.target.checked };
                  setSlots(next);
                }}
              />
              {WEEKDAYS[s.dayOfWeek]}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="time"
                value={s.startTime}
                disabled={!s.isAvailable}
                onChange={(e) => {
                  const next = [...slots];
                  next[idx] = { ...s, startTime: e.target.value };
                  setSlots(next);
                }}
                className="rounded-lg border border-[var(--ll-border)] px-2.5 py-1.5 text-sm"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="time"
                value={s.endTime}
                disabled={!s.isAvailable}
                onChange={(e) => {
                  const next = [...slots];
                  next[idx] = { ...s, endTime: e.target.value };
                  setSlots(next);
                }}
                className="rounded-lg border border-[var(--ll-border)] px-2.5 py-1.5 text-sm"
              />
            </div>
          </div>
        ))}
        <Button onClick={() => mutation.mutate()} loading={mutation.isPending}>
          Save Schedule
        </Button>
      </CardBody>
    </Card>
  );
}

export function ProviderVerificationPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [docType, setDocType] = useState('GOVERNMENT_ID');
  const [files, setFiles] = useState<FileList | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['provider-dashboard'],
    queryFn: () => apiRequest<{ success: true; data: ProviderDashboardData }>('/providers/me/dashboard'),
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!files || files.length === 0) throw new Error('Select at least one document');
      const fd = new FormData();
      fd.append('documentType', docType);
      Array.from(files).forEach((f) => fd.append('documents', f));
      return apiRequest('/providers/me/verification', { method: 'POST', body: fd });
    },
    onSuccess: () => {
      showToast('Verification documents submitted securely', 'success');
      void queryClient.invalidateQueries({ queryKey: ['provider-dashboard'] });
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  if (isLoading) return <PageLoader />;
  const p = data?.data.provider;
  if (!p) return null;

  return (
    <div className="space-y-6 max-w-2xl">
      <Card>
        <CardHeader
          title="Verification Status"
          action={<Badge variant={statusBadgeVariant(p.verificationStatus)}>{p.verificationStatus}</Badge>}
        />
        <CardBody className="space-y-3 text-sm">
          <p className="text-slate-600">
            Verification documents are stored privately and never exposed via public URLs. Only
            authorized LocalLink administrators can review them.
          </p>
          {p.verifications[0]?.feedback && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
              <strong>Admin Feedback:</strong> {p.verifications[0].feedback}
            </div>
          )}
        </CardBody>
      </Card>

      {p.verificationStatus !== 'APPROVED' && (
        <Card>
          <CardHeader title="Submit Verification Documents" />
          <CardBody>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitMutation.mutate();
              }}
              className="space-y-4"
            >
              <Select label="Document Type" value={docType} onChange={(e) => setDocType(e.target.value)}>
                <option value="GOVERNMENT_ID">Aadhaar / PAN / Government ID</option>
                <option value="BUSINESS_LICENSE">Shop Act / Udyam / Business License</option>
                <option value="TRADE_CERTIFICATE">Trade / Technical Certificate</option>
              </Select>
              <div>
                <label className="block text-sm font-medium mb-1">Upload Files (JPEG, PNG, PDF, max 5MB)</label>
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={(e) => setFiles(e.target.files)}
                  className="block w-full text-sm text-slate-600"
                />
              </div>
              <Button type="submit" loading={submitMutation.isPending}>
                Submit for Verification
              </Button>
            </form>
          </CardBody>
        </Card>
      )}
    </div>
  );
}

export function ProviderReviewsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['provider-reviews'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: Array<{
          id: string;
          rating: number;
          comment: string;
          createdAt: string;
          customer: { fullName: string };
          booking: { bookingReference: string; service: { title: string } };
        }>;
      }>('/reviews/provider'),
  });

  if (isLoading) return <PageLoader />;
  const reviews = data?.data ?? [];
  if (reviews.length === 0) {
    return (
      <EmptyState
        title="No customer reviews yet"
        description="Completed bookings allow customers to leave verified feedback."
      />
    );
  }
  return (
    <div className="space-y-3">
      {reviews.map((r) => (
        <Card key={r.id}>
          <CardBody>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--ll-primary)]">{r.customer.fullName}</span>
              <span className="text-sm font-bold text-amber-600">{r.rating}/5 ★</span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {r.booking.service.title} ({r.booking.bookingReference})
            </p>
            <p className="text-sm text-slate-700 mt-2">{r.comment}</p>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}

export function ProviderSubscriptionPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [couponCode, setCouponCode] = useState('');
  const [pendingOrder, setPendingOrder] = useState<{
    order: { gateway: string; orderId: string };
    finalAmountInr: number;
    planName: string;
  } | null>(null);

  const { data: plansRes, isLoading: plansLoading } = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: Array<{
          id: string;
          code: string;
          name: string;
          description: string;
          monthlyPriceInr: string | number;
          yearlyPriceInr: string | number;
          features: string[];
        }>;
      }>('/subscriptions/plans'),
  });

  const { data: mySubRes, isLoading: subLoading } = useQuery({
    queryKey: ['my-subscription'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: {
          entitlements: { planCode: string; planName: string; status: string; endDate?: string | null };
          payments: Array<{
            id: string;
            receiptNumber: string;
            finalAmountInr: string | number;
            status: string;
            createdAt: string;
          }>;
        };
      }>('/subscriptions/me'),
  });

  const orderMutation = useMutation({
    mutationFn: (planId: string) =>
      apiRequest<{
        success: true;
        data: {
          freeActivated: boolean;
          order?: { gateway: string; orderId: string };
          finalAmountInr?: number;
          planName?: string;
        };
      }>('/subscriptions/order', {
        method: 'POST',
        body: JSON.stringify({
          planId,
          billingCycle,
          ...(couponCode.trim() ? { couponCode: couponCode.trim().toUpperCase() } : {}),
        }),
      }),
    onSuccess: (res) => {
      if (res.data.freeActivated) {
        showToast('Switched to Free plan', 'success');
        void queryClient.invalidateQueries({ queryKey: ['my-subscription'] });
      } else if (res.data.order) {
        setPendingOrder({
          order: res.data.order,
          finalAmountInr: res.data.finalAmountInr ?? 0,
          planName: res.data.planName ?? '',
        });
      }
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  const simulateMutation = useMutation({
    mutationFn: (gatewayOrderId: string) =>
      apiRequest('/subscriptions/simulate-complete', {
        method: 'POST',
        body: JSON.stringify({ gatewayOrderId }),
      }),
    onSuccess: () => {
      showToast('Subscription activated!', 'success');
      setPendingOrder(null);
      void queryClient.invalidateQueries({ queryKey: ['my-subscription'] });
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  if (plansLoading || subLoading) return <PageLoader />;

  const entitlements = mySubRes?.data.entitlements;
  const plans = plansRes?.data ?? [];

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader
          title="Current Subscription"
          action={<Badge variant="success">{entitlements?.planName} ({entitlements?.status})</Badge>}
        />
        <CardBody className="flex flex-wrap items-center justify-between gap-4 text-sm">
          <div>
            <p className="text-slate-600">
              {entitlements?.endDate
                ? `Valid until ${new Date(entitlements.endDate).toLocaleDateString('en-IN')}`
                : 'No expiry on Free plan'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Select
              value={billingCycle}
              onChange={(e) => setBillingCycle(e.target.value as 'MONTHLY' | 'YEARLY')}
            >
              <option value="MONTHLY">Monthly Billing</option>
              <option value="YEARLY">Yearly Billing</option>
            </Select>
            <Input
              placeholder="Coupon code (e.g. WELCOME20)"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
            />
          </div>
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const price = billingCycle === 'YEARLY' ? plan.yearlyPriceInr : plan.monthlyPriceInr;
          const isCurrent = entitlements?.planCode === plan.code;
          return (
            <Card key={plan.id} className={isCurrent ? 'border-[var(--ll-secondary)] ring-1 ring-blue-500' : ''}>
              <CardBody className="flex flex-col justify-between h-full space-y-5">
                <div>
                  <h3 className="text-lg font-bold text-[var(--ll-primary)]">{plan.name}</h3>
                  <p className="text-xs text-[var(--ll-text-muted)] mt-1">{plan.description}</p>
                  <p className="mt-4 text-3xl font-extrabold text-[var(--ll-primary)]">
                    {formatInr(price)}
                    <span className="text-xs font-normal text-slate-500">
                      /{billingCycle === 'YEARLY' ? 'yr' : 'mo'}
                    </span>
                  </p>
                  <ul className="mt-4 space-y-2 text-sm text-slate-700">
                    {(Array.isArray(plan.features) ? plan.features : []).map((f) => (
                      <li key={f}>• {f}</li>
                    ))}
                  </ul>
                </div>
                <Button
                  variant={isCurrent ? 'outline' : 'primary'}
                  disabled={isCurrent}
                  loading={orderMutation.isPending}
                  onClick={() => orderMutation.mutate(plan.id)}
                >
                  {isCurrent ? 'Current Plan' : `Choose ${plan.name}`}
                </Button>
              </CardBody>
            </Card>
          );
        })}
      </div>

      {/* Billing History */}
      <Card>
        <CardHeader title="Payment & Invoice History" />
        <CardBody>
          {(mySubRes?.data.payments ?? []).length === 0 ? (
            <p className="text-sm text-slate-500">No payment records yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2">Receipt</th>
                    <th className="py-2">Amount</th>
                    <th className="py-2">Status</th>
                    <th className="py-2">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {mySubRes!.data.payments.map((pay) => (
                    <tr key={pay.id}>
                      <td className="py-2.5 font-mono text-xs">{pay.receiptNumber}</td>
                      <td className="py-2.5 font-semibold">{formatInr(pay.finalAmountInr)}</td>
                      <td className="py-2.5">
                        <Badge variant={statusBadgeVariant(pay.status)}>{pay.status}</Badge>
                      </td>
                      <td className="py-2.5 text-slate-500">
                        {new Date(pay.createdAt).toLocaleDateString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      <Modal
        isOpen={Boolean(pendingOrder)}
        onClose={() => setPendingOrder(null)}
        title={`Complete Payment — ${pendingOrder?.planName}`}
      >
        <div className="space-y-4 text-sm">
          <div className="rounded-lg bg-slate-50 p-4 space-y-1">
            <p className="text-slate-600">
              Order ID: <span className="font-mono">{pendingOrder?.order.orderId}</span>
            </p>
            <p className="text-lg font-bold text-[var(--ll-primary)]">
              Payable Amount: {formatInr(pendingOrder?.finalAmountInr ?? 0)}
            </p>
          </div>
          {pendingOrder?.order.gateway === 'simulator' ? (
            <>
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
                Local Development Payment Simulator active (Razorpay credentials not configured).
                Simulated payments are blocked in production.
              </p>
              <Button
                className="w-full"
                loading={simulateMutation.isPending}
                onClick={() => simulateMutation.mutate(pendingOrder.order.orderId)}
              >
                Simulate Verified Payment & Activate
              </Button>
            </>
          ) : (
            <p className="text-slate-600">
              Razorpay order created. Complete checkout using Razorpay Checkout SDK with keyId.
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
