import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  Clock,
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { apiRequest, formatInr } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { ErrorState, PageLoader } from '../../components/ui/States';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

interface ProviderDetail {
  id: string;
  businessName: string;
  slug: string;
  tagline?: string | null;
  bio: string;
  experienceYears: number;
  city: string;
  locality: string;
  pincode: string;
  isVerified: boolean;
  isFeatured: boolean;
  averageRating: number | string;
  totalReviews: number;
  totalBookings: number;
  isSaved: boolean;
  user: { id: string; fullName: string; avatarUrl?: string | null };
  primaryCategory: { id: string; name: string; slug: string };
  serviceAreas: Array<{ id: string; city: string; locality: string; pincode: string }>;
  availabilities: Array<{ dayOfWeek: number; startTime: string; endTime: string; isAvailable: boolean }>;
  services: Array<{
    id: string;
    title: string;
    description: string;
    priceInr: number | string;
    priceType: string;
    durationMinutes: number;
  }>;
  reviews: Array<{
    id: string;
    rating: number;
    comment: string;
    createdAt: string;
    customer: { fullName: string };
  }>;
}

interface Address {
  id: string;
  label: string;
  line1: string;
  locality: string;
  city: string;
  pincode: string;
}

export function ProviderPublicProfilePage() {
  const { idOrSlug } = useParams<{ idOrSlug: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const [bookingService, setBookingService] = useState<ProviderDetail['services'][number] | null>(null);
  const [addressId, setAddressId] = useState('');
  const [scheduledDate, setScheduledDate] = useState(tomorrow);
  const [scheduledStart, setScheduledStart] = useState('10:00');
  const [notes, setNotes] = useState('');

  const [reportOpen, setReportOpen] = useState(false);
  const [reportSubject, setReportSubject] = useState('');
  const [reportDesc, setReportDesc] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['provider-detail', idOrSlug],
    queryFn: () => apiRequest<{ success: true; data: ProviderDetail }>(`/providers/${idOrSlug}`),
    enabled: Boolean(idOrSlug),
  });

  const { data: addressesRes } = useQuery({
    queryKey: ['my-addresses'],
    queryFn: () => apiRequest<{ success: true; data: Address[] }>('/users/addresses'),
    enabled: user?.role === 'CUSTOMER',
  });

  const saveMutation = useMutation({
    mutationFn: (providerId: string) =>
      apiRequest<{ success: true; data: { saved: boolean } }>(`/users/favourites/${providerId}`, {
        method: 'POST',
      }),
    onSuccess: (res) => {
      showToast(res.data.saved ? 'Saved to favourites' : 'Removed from favourites', 'success');
      void queryClient.invalidateQueries({ queryKey: ['provider-detail', idOrSlug] });
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  const bookMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ success: true; data: { id: string; bookingReference: string } }>('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          serviceId: bookingService!.id,
          addressId: addressId || addressesRes?.data[0]?.id,
          scheduledDate,
          scheduledStart,
          notes: notes || undefined,
        }),
      }),
    onSuccess: (res) => {
      showToast(`Booking ${res.data.bookingReference} created!`, 'success');
      setBookingService(null);
      navigate(`/customer/bookings/${res.data.id}`);
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  const startChatMutation = useMutation({
    mutationFn: (recipientUserId: string) =>
      apiRequest<{ success: true; data: { id: string } }>('/messages/conversations', {
        method: 'POST',
        body: JSON.stringify({ recipientUserId }),
      }),
    onSuccess: () => {
      navigate('/customer/messages');
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  const reportMutation = useMutation({
    mutationFn: () =>
      apiRequest('/complaints', {
        method: 'POST',
        body: JSON.stringify({
          subject: reportSubject,
          description: reportDesc,
          reportedUserId: data?.data.user.id,
          category: 'BEHAVIOR',
        }),
      }),
    onSuccess: () => {
      showToast('Report submitted to admin team', 'success');
      setReportOpen(false);
      setReportSubject('');
      setReportDesc('');
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <PageLoader label="Loading provider profile..." />
        <Footer />
      </div>
    );
  }

  if (isError || !data?.data) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="mx-auto max-w-3xl px-4 py-12 w-full">
          <ErrorState message="Provider profile not found." onRetry={() => void refetch()} />
        </div>
        <Footer />
      </div>
    );
  }

  const provider = data.data;
  const addresses = addressesRes?.data ?? [];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 w-full flex-1 space-y-8">
        {/* Header Card */}
        <div className="rounded-2xl border border-[var(--ll-border)] bg-white p-6 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="info">{provider.primaryCategory.name}</Badge>
                {provider.isVerified && (
                  <Badge variant="success">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified Professional
                  </Badge>
                )}
                {provider.isFeatured && (
                  <Badge variant="navy">
                    <Sparkles className="w-3.5 h-3.5" /> Sponsored
                  </Badge>
                )}
              </div>
              <h1 className="mt-3 text-2xl sm:text-3xl font-bold text-[var(--ll-primary)]">
                {provider.businessName}
              </h1>
              {provider.tagline && (
                <p className="mt-1 text-base text-[var(--ll-text-muted)]">{provider.tagline}</p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[var(--ll-secondary)]" />
                  {provider.locality}, {provider.city} ({provider.pincode})
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-600">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  {Number(provider.averageRating).toFixed(1)} ({provider.totalReviews} reviews)
                </span>
                <span>{provider.experienceYears}+ years experience</span>
                <span>{provider.totalBookings} bookings</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {user?.role === 'CUSTOMER' && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => saveMutation.mutate(provider.id)}
                    loading={saveMutation.isPending}
                  >
                    <Heart
                      className={`w-4 h-4 ${provider.isSaved ? 'fill-red-500 text-red-500' : ''}`}
                    />
                    {provider.isSaved ? 'Saved' : 'Save'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => startChatMutation.mutate(provider.user.id)}
                    loading={startChatMutation.isPending}
                  >
                    <MessageSquare className="w-4 h-4" />
                    Message
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setReportOpen(true)}>
                    <Flag className="w-4 h-4" />
                    Report
                  </Button>
                </>
              )}
            </div>
          </div>

          <p className="mt-5 pt-5 border-t border-slate-100 text-sm text-slate-700 leading-relaxed">
            {provider.bio}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Services List */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-xl font-bold text-[var(--ll-primary)]">Available Services</h2>
            {provider.services.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--ll-border)] bg-white p-8 text-center text-sm text-[var(--ll-text-muted)]">
                No active services listed yet.
              </div>
            ) : (
              provider.services.map((svc) => (
                <div
                  key={svc.id}
                  className="rounded-xl border border-[var(--ll-border)] bg-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <h3 className="text-base font-semibold text-[var(--ll-primary)]">{svc.title}</h3>
                    <p className="mt-1 text-sm text-[var(--ll-text-muted)]">{svc.description}</p>
                    <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {svc.durationMinutes} mins
                      </span>
                      <span>{svc.priceType} pricing</span>
                    </div>
                  </div>
                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <span className="text-lg font-bold text-[var(--ll-primary)]">
                      {formatInr(svc.priceInr)}
                    </span>
                    {user?.role === 'CUSTOMER' ? (
                      <Button size="sm" onClick={() => setBookingService(svc)}>
                        <Calendar className="w-4 h-4" />
                        Book Now
                      </Button>
                    ) : !user ? (
                      <Link to="/login">
                        <Button size="sm" variant="outline">
                          Sign in to Book
                        </Button>
                      </Link>
                    ) : null}
                  </div>
                </div>
              ))
            )}

            {/* Reviews */}
            <div className="pt-4 space-y-4">
              <h2 className="text-xl font-bold text-[var(--ll-primary)]">
                Customer Reviews ({provider.reviews.length})
              </h2>
              {provider.reviews.length === 0 ? (
                <div className="rounded-xl border border-[var(--ll-border)] bg-white p-6 text-sm text-[var(--ll-text-muted)]">
                  No reviews yet. Reviews can only be submitted after completed bookings.
                </div>
              ) : (
                provider.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-[var(--ll-border)] bg-white p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[var(--ll-primary)]">
                        {rev.customer.fullName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {rev.rating}/5
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">{rev.comment}</p>
                    <p className="text-xs text-slate-400">
                      {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Sidebar: Service Areas & Working Hours */}
          <div className="space-y-6">
            <div className="rounded-xl border border-[var(--ll-border)] bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold text-[var(--ll-primary)] mb-3">Service Areas</h3>
              <div className="flex flex-wrap gap-2">
                {provider.serviceAreas.map((area) => (
                  <Badge key={area.id} variant="neutral">
                    {area.locality}, {area.city} ({area.pincode})
                  </Badge>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--ll-border)] bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold text-[var(--ll-primary)] mb-3">Working Hours</h3>
              <div className="space-y-2 text-sm">
                {provider.availabilities.length === 0 ? (
                  <p className="text-[var(--ll-text-muted)]">Schedule available on request.</p>
                ) : (
                  provider.availabilities.map((slot) => (
                    <div key={slot.dayOfWeek} className="flex items-center justify-between">
                      <span className="text-slate-600">{DAYS[slot.dayOfWeek]}</span>
                      <span className="font-medium text-[var(--ll-text)]">
                        {slot.isAvailable ? `${slot.startTime} – ${slot.endTime}` : 'Closed'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      <Modal
        isOpen={Boolean(bookingService)}
        onClose={() => setBookingService(null)}
        title={`Book: ${bookingService?.title ?? ''}`}
      >
        {addresses.length === 0 ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Please add a service address in your Customer Dashboard before booking.
            </p>
            <Link to="/customer/addresses">
              <Button className="w-full">Add Service Address</Button>
            </Link>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              bookMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="rounded-lg bg-slate-50 p-3 flex items-center justify-between text-sm">
              <span className="text-slate-600">Authoritative Service Price</span>
              <span className="font-bold text-[var(--ll-primary)]">
                {formatInr(bookingService?.priceInr ?? 0)}
              </span>
            </div>

            <Select
              label="Service Address"
              value={addressId || addresses[0]?.id || ''}
              onChange={(e) => setAddressId(e.target.value)}
              required
            >
              {addresses.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}: {a.line1}, {a.locality} ({a.pincode})
                </option>
              ))}
            </Select>

            <div className="grid grid-cols-2 gap-3">
              <Input
                type="date"
                label="Preferred Date"
                min={new Date().toISOString().split('T')[0]}
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                required
              />
              <Input
                type="time"
                label="Start Time"
                value={scheduledStart}
                onChange={(e) => setScheduledStart(e.target.value)}
                required
              />
            </div>

            <Textarea
              label="Notes for Provider (optional)"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Landmark, issue details, parking info..."
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setBookingService(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={bookMutation.isPending}>
                Confirm Booking Request
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Report Modal */}
      <Modal isOpen={reportOpen} onClose={() => setReportOpen(false)} title="Report Provider">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            reportMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label="Subject"
            value={reportSubject}
            onChange={(e) => setReportSubject(e.target.value)}
            required
            placeholder="Brief summary of the issue"
          />
          <Textarea
            label="Details"
            rows={4}
            value={reportDesc}
            onChange={(e) => setReportDesc(e.target.value)}
            required
            placeholder="Describe what happened..."
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={reportMutation.isPending}>
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>

      <Footer />
    </div>
  );
}
