import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  BarChart3,
  CreditCard,
  LayoutDashboard,
  MessageSquareWarning,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { API_BASE_URL, apiRequest, formatInr } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { DashboardShell, type SidebarItem } from '../../components/layout/DashboardShell';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Badge, statusBadgeVariant } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { PageLoader } from '../../components/ui/States';

const ADMIN_NAV: SidebarItem[] = [
  { label: 'Dashboard', to: '/admin', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { label: 'Providers', to: '/admin/providers', icon: <Store className="w-4 h-4" /> },
  { label: 'Provider Verification', to: '/admin/verifications', icon: <ShieldCheck className="w-4 h-4" /> },
  { label: 'Subscriptions & Plans', to: '/admin/subscriptions', icon: <CreditCard className="w-4 h-4" /> },
  { label: 'Complaints & Reports', to: '/admin/complaints', icon: <AlertTriangle className="w-4 h-4" /> },
  { label: 'Review Moderation', to: '/admin/reviews', icon: <MessageSquareWarning className="w-4 h-4" /> },
  { label: 'Suspended Accounts', to: '/admin/suspensions', icon: <ShieldAlert className="w-4 h-4" /> },
  { label: 'Promotions & Coupons', to: '/admin/coupons', icon: <Tag className="w-4 h-4" /> },
  { label: 'Featured Listings', to: '/admin/featured', icon: <Sparkles className="w-4 h-4" /> },
  { label: 'Revenue Analytics', to: '/admin/revenue', icon: <BarChart3 className="w-4 h-4" /> },
  { label: 'Settings', to: '/admin/settings', icon: <Settings className="w-4 h-4" /> },
];

export function AdminLayout() {
  return (
    <DashboardShell title="Administration Console" roleLabel="Platform Admin" items={ADMIN_NAV}>
      <Outlet />
    </DashboardShell>
  );
}

export function AdminDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: {
          stats: Record<string, number>;
          charts: {
            monthlyTrends: Array<{
              month: string;
              customers: number;
              providers: number;
              bookings: number;
              revenue: number;
            }>;
            planDistribution: Array<{ name: string; count: number }>;
          };
          recentApplications: Array<{
            id: string;
            status: string;
            provider: { businessName: string; city: string };
          }>;
          recentComplaints: Array<{
            id: string;
            complaintNumber: string;
            subject: string;
            status: string;
          }>;
        };
      }>('/admin/dashboard'),
  });

  if (isLoading) return <PageLoader />;
  const d = data?.data;
  if (!d) return null;

  const statCards = [
    { label: 'Total Customers', value: d.stats.totalCustomers },
    { label: 'Total Providers', value: d.stats.totalProviders },
    { label: 'Verified Providers', value: d.stats.verifiedProviders },
    { label: 'Pending Verifications', value: d.stats.pendingVerifications },
    { label: 'Active Subscriptions', value: d.stats.activeSubscriptions },
    { label: 'Expired Subscriptions', value: d.stats.expiredSubscriptions },
    { label: 'Total Bookings', value: d.stats.totalBookings },
    { label: 'Subscription Revenue', value: formatInr(d.stats.subscriptionRevenueInr) },
    { label: 'Featured Revenue', value: formatInr(d.stats.featuredRevenueInr) },
    { label: 'Pending Complaints', value: d.stats.pendingComplaints },
    { label: 'Reported Reviews', value: d.stats.reportedReviews },
    { label: 'Suspended Accounts', value: d.stats.suspendedAccounts },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <Card key={s.label}>
            <CardBody>
              <p className="text-xs text-[var(--ll-text-muted)]">{s.label}</p>
              <p className="text-xl font-bold text-[var(--ll-primary)] mt-1">{s.value}</p>
            </CardBody>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Monthly Registrations & Bookings" />
          <CardBody className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={d.charts.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Bar dataKey="customers" fill="#2563EB" name="Customers" radius={[4, 4, 0, 0]} />
                <Bar dataKey="providers" fill="#172B4D" name="Providers" radius={[4, 4, 0, 0]} />
                <Bar dataKey="bookings" fill="#16A34A" name="Bookings" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Subscription Revenue Trend (INR)" />
          <CardBody className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={d.charts.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#4F8CFF" name="Revenue (INR)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Recent Verification Applications" />
          <CardBody className="divide-y divide-slate-100">
            {d.recentApplications.map((a) => (
              <div key={a.id} className="py-2.5 flex items-center justify-between text-sm">
                <span>
                  {a.provider.businessName} ({a.provider.city})
                </span>
                <Badge variant={statusBadgeVariant(a.status)}>{a.status}</Badge>
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Recent Complaints" />
          <CardBody className="divide-y divide-slate-100">
            {d.recentComplaints.map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between text-sm">
                <span className="truncate pr-2">
                  {c.complaintNumber}: {c.subject}
                </span>
                <Badge variant={statusBadgeVariant(c.status)}>{c.status}</Badge>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

export function AdminProvidersPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-providers'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: Array<{
          id: string;
          businessName: string;
          city: string;
          locality: string;
          isVerified: boolean;
          verificationStatus: string;
          user: { email: string; accountStatus: string };
          primaryCategory: { name: string };
        }>;
      }>('/admin/providers?limit=50'),
  });

  if (isLoading) return <PageLoader />;

  return (
    <Card>
      <CardHeader title="Registered Service Providers" />
      <CardBody className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500">
              <th className="py-2">Business</th>
              <th className="py-2">Category</th>
              <th className="py-2">Location</th>
              <th className="py-2">Verification</th>
              <th className="py-2">Account</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data?.data ?? []).map((p) => (
              <tr key={p.id}>
                <td className="py-2.5 font-medium">{p.businessName}</td>
                <td className="py-2.5">{p.primaryCategory.name}</td>
                <td className="py-2.5">
                  {p.locality}, {p.city}
                </td>
                <td className="py-2.5">
                  <Badge variant={statusBadgeVariant(p.verificationStatus)}>
                    {p.verificationStatus}
                  </Badge>
                </td>
                <td className="py-2.5">
                  <Badge variant={statusBadgeVariant(p.user.accountStatus)}>
                    {p.user.accountStatus}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardBody>
    </Card>
  );
}

export function AdminVerificationsPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [decisionTarget, setDecisionTarget] = useState<{ id: string; status: 'APPROVED' | 'REJECTED' | 'INFO_REQUESTED' } | null>(null);
  const [feedback, setFeedback] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-verifications'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: Array<{
          id: string;
          status: string;
          feedback?: string | null;
          submittedAt: string;
          documents: Array<{ id: string; documentType: string; originalName: string }>;
          provider: {
            businessName: string;
            city: string;
            locality: string;
            user: { email: string; fullName: string };
          };
        }>;
      }>('/admin/verifications'),
  });

  const decisionMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/admin/verifications/${decisionTarget!.id}/decision`, {
        method: 'PATCH',
        body: JSON.stringify({ status: decisionTarget!.status, feedback }),
      }),
    onSuccess: () => {
      showToast('Verification decision recorded', 'success');
      setDecisionTarget(null);
      setFeedback('');
      void queryClient.invalidateQueries({ queryKey: ['admin-verifications'] });
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-4">
      {(data?.data ?? []).map((v) => (
        <Card key={v.id}>
          <CardBody className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[var(--ll-primary)]">
                  {v.provider.businessName}
                </h3>
                <p className="text-xs text-slate-500">
                  {v.provider.user.fullName} ({v.provider.user.email}) • {v.provider.locality},{' '}
                  {v.provider.city}
                </p>
              </div>
              <Badge variant={statusBadgeVariant(v.status)}>{v.status}</Badge>
            </div>

            <div className="flex flex-wrap gap-2">
              {v.documents.map((doc) => (
                <a
                  key={doc.id}
                  href={`${API_BASE_URL}/admin/verifications/${v.id}/documents/${doc.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[var(--ll-secondary)] hover:underline"
                >
                  View {doc.documentType}: {doc.originalName}
                </a>
              ))}
            </div>

            {v.status !== 'APPROVED' && (
              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  size="sm"
                  onClick={() => setDecisionTarget({ id: v.id, status: 'APPROVED' })}
                >
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setDecisionTarget({ id: v.id, status: 'INFO_REQUESTED' })}
                >
                  Request Info
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => setDecisionTarget({ id: v.id, status: 'REJECTED' })}
                >
                  Reject
                </Button>
              </div>
            )}
          </CardBody>
        </Card>
      ))}

      <Modal
        isOpen={Boolean(decisionTarget)}
        onClose={() => setDecisionTarget(null)}
        title={`Confirm ${decisionTarget?.status ?? ''}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            decisionMutation.mutate();
          }}
          className="space-y-4"
        >
          <Textarea
            label="Admin Feedback / Reason"
            rows={3}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            required={decisionTarget?.status !== 'APPROVED'}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDecisionTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={decisionMutation.isPending}>
              Confirm Decision
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AdminSubscriptionsPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: plansRes, isLoading: plansLoading } = useQuery({
    queryKey: ['admin-plans'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: Array<{
          id: string;
          code: string;
          name: string;
          monthlyPriceInr: string | number;
          yearlyPriceInr: string | number;
          maxServices: number;
          isActive: boolean;
        }>;
      }>('/admin/plans'),
  });

  const { data: subsRes, isLoading: subsLoading } = useQuery({
    queryKey: ['admin-subscriptions'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: Array<{
          id: string;
          status: string;
          billingCycle: string;
          endDate?: string | null;
          plan: { name: string };
          provider: { businessName: string };
        }>;
      }>('/admin/subscriptions'),
  });

  const togglePlanMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiRequest(`/admin/plans/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      }),
    onSuccess: () => {
      showToast('Plan updated', 'success');
      void queryClient.invalidateQueries({ queryKey: ['admin-plans'] });
    },
  });

  if (plansLoading || subsLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Configurable Subscription Plans" />
        <CardBody className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(plansRes?.data ?? []).map((p) => (
            <div key={p.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-bold">{p.name} ({p.code})</h4>
                <Badge variant={p.isActive ? 'success' : 'neutral'}>
                  {p.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <p className="text-sm">
                Monthly: <strong>{formatInr(p.monthlyPriceInr)}</strong> • Yearly:{' '}
                <strong>{formatInr(p.yearlyPriceInr)}</strong>
              </p>
              <p className="text-xs text-slate-500">Max services: {p.maxServices}</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => togglePlanMutation.mutate({ id: p.id, isActive: !p.isActive })}
              >
                {p.isActive ? 'Deactivate' : 'Activate'}
              </Button>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Provider Subscriptions" />
        <CardBody className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2">Provider</th>
                <th className="py-2">Plan</th>
                <th className="py-2">Cycle</th>
                <th className="py-2">Status</th>
                <th className="py-2">Expiry</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(subsRes?.data ?? []).map((s) => (
                <tr key={s.id}>
                  <td className="py-2.5 font-medium">{s.provider.businessName}</td>
                  <td className="py-2.5">{s.plan.name}</td>
                  <td className="py-2.5">{s.billingCycle}</td>
                  <td className="py-2.5">
                    <Badge variant={statusBadgeVariant(s.status)}>{s.status}</Badge>
                  </td>
                  <td className="py-2.5 text-slate-500">
                    {s.endDate ? new Date(s.endDate).toLocaleDateString('en-IN') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>
    </div>
  );
}

export function AdminComplaintsPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState('UNDER_REVIEW');
  const [note, setNote] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-complaints'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: Array<{
          id: string;
          complaintNumber: string;
          subject: string;
          description: string;
          status: string;
          filedBy: { fullName: string; email: string };
        }>;
      }>('/admin/complaints'),
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/admin/complaints/${selectedId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note }),
      }),
    onSuccess: () => {
      showToast('Complaint updated', 'success');
      setSelectedId(null);
      setNote('');
      void queryClient.invalidateQueries({ queryKey: ['admin-complaints'] });
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-4">
      {(data?.data ?? []).map((c) => (
        <Card key={c.id}>
          <CardBody className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-slate-500">{c.complaintNumber}</span>
              <Badge variant={statusBadgeVariant(c.status)}>{c.status}</Badge>
            </div>
            <h3 className="font-semibold text-[var(--ll-primary)]">{c.subject}</h3>
            <p className="text-sm text-slate-600">{c.description}</p>
            <p className="text-xs text-slate-400">Filed by: {c.filedBy.fullName}</p>
            <Button size="sm" variant="outline" onClick={() => setSelectedId(c.id)}>
              Update / Add Note
            </Button>
          </CardBody>
        </Card>
      ))}

      <Modal isOpen={Boolean(selectedId)} onClose={() => setSelectedId(null)} title="Update Complaint">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate();
          }}
          className="space-y-4"
        >
          <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="OPEN">OPEN</option>
            <option value="UNDER_REVIEW">UNDER_REVIEW</option>
            <option value="RESOLVED">RESOLVED</option>
            <option value="REJECTED">REJECTED</option>
          </Select>
          <Textarea label="Internal Note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} required />
          <Button type="submit" loading={updateMutation.isPending}>
            Save Update
          </Button>
        </form>
      </Modal>
    </div>
  );
}

export function AdminReviewsPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: Array<{
          id: string;
          rating: number;
          comment: string;
          isRemoved: boolean;
          customer: { fullName: string };
          provider: { businessName: string };
          reports: Array<{ id: string }>;
        }>;
      }>('/admin/reviews'),
  });

  const moderateMutation = useMutation({
    mutationFn: ({ id, isRemoved }: { id: string; isRemoved: boolean }) =>
      apiRequest(`/admin/reviews/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({
          isRemoved,
          reason: isRemoved ? 'Violated marketplace policy' : 'Restored after review',
        }),
      }),
    onSuccess: () => {
      showToast('Review moderation updated', 'success');
      void queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
    },
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-3">
      {(data?.data ?? []).map((r) => (
        <Card key={r.id}>
          <CardBody className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">
                {r.customer.fullName} → {r.provider.businessName} ({r.rating}/5 ★)
              </p>
              <p className="text-sm text-slate-600 mt-1">{r.comment}</p>
              <p className="text-xs text-slate-400 mt-1">Reports: {r.reports.length}</p>
            </div>
            <Button
              size="sm"
              variant={r.isRemoved ? 'outline' : 'danger'}
              onClick={() => moderateMutation.mutate({ id: r.id, isRemoved: !r.isRemoved })}
            >
              {r.isRemoved ? 'Restore Review' : 'Remove Review'}
            </Button>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}

export function AdminSuspensionsPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [targetUserId, setTargetUserId] = useState('');
  const [action, setAction] = useState<'SUSPEND' | 'RESTRICT' | 'DEACTIVATE' | 'RESTORE'>('SUSPEND');
  const [reason, setReason] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-suspensions'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: {
          users: Array<{ id: string; fullName: string; email: string; role: string; accountStatus: string }>;
          suspensions: Array<{
            id: string;
            action: string;
            reason: string;
            createdAt: string;
            user: { fullName: string; email: string };
          }>;
        };
      }>('/admin/suspensions'),
  });

  const suspendMutation = useMutation({
    mutationFn: () =>
      apiRequest('/admin/suspensions', {
        method: 'POST',
        body: JSON.stringify({
          userId: targetUserId || data?.data.users[0]?.id,
          action,
          reason,
        }),
      }),
    onSuccess: () => {
      showToast('Account status updated', 'success');
      setReason('');
      void queryClient.invalidateQueries({ queryKey: ['admin-suspensions'] });
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader title="Account Moderation Action" />
        <CardBody>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              suspendMutation.mutate();
            }}
            className="space-y-4"
          >
            <Select
              label="Select Account"
              value={targetUserId || data?.data.users[0]?.id || ''}
              onChange={(e) => setTargetUserId(e.target.value)}
            >
              {(data?.data.users ?? []).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} ({u.role}) — {u.accountStatus}
                </option>
              ))}
            </Select>
            <Select
              label="Action"
              value={action}
              onChange={(e) => setAction(e.target.value as typeof action)}
            >
              <option value="RESTRICT">Restrict Temporarily</option>
              <option value="SUSPEND">Suspend Account</option>
              <option value="DEACTIVATE">Permanently Deactivate</option>
              <option value="RESTORE">Restore to Active</option>
            </Select>
            <Textarea
              label="Mandatory Reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
            <Button type="submit" variant="danger" loading={suspendMutation.isPending}>
              Apply Account Action
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Suspension History" />
        <CardBody className="space-y-3">
          {(data?.data.suspensions ?? []).map((s) => (
            <div key={s.id} className="border-b border-slate-100 pb-2 text-sm">
              <div className="flex justify-between">
                <span className="font-medium">{s.user.fullName}</span>
                <Badge variant={statusBadgeVariant(s.action)}>{s.action}</Badge>
              </div>
              <p className="text-xs text-slate-600 mt-1">{s.reason}</p>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}

export function AdminCouponsPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [discountValue, setDiscountValue] = useState('15');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: Array<{
          id: string;
          code: string;
          discountType: string;
          discountValue: string | number;
          usedCount: number;
          isActive: boolean;
        }>;
      }>('/admin/coupons'),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code: code.toUpperCase(),
          discountType: 'PERCENTAGE',
          discountValue: Number(discountValue),
          startsAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
          eligiblePlanCodes: ['PRO', 'PREMIUM'],
          isActive: true,
        }),
      }),
    onSuccess: () => {
      showToast('Coupon created', 'success');
      setCode('');
      void queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader title="Create Promotional Coupon" />
        <CardBody>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
            className="space-y-4"
          >
            <Input label="Coupon Code" value={code} onChange={(e) => setCode(e.target.value)} required />
            <Input
              type="number"
              label="Percentage Discount (%)"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              required
            />
            <Button type="submit" loading={createMutation.isPending}>
              Create Coupon
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Active & Past Coupons" />
        <CardBody className="space-y-2.5">
          {(data?.data ?? []).map((c) => (
            <div key={c.id} className="flex items-center justify-between border-b border-slate-100 pb-2 text-sm">
              <div>
                <span className="font-mono font-bold">{c.code}</span>
                <p className="text-xs text-slate-500">
                  {c.discountValue}% off • Used {c.usedCount} times
                </p>
              </div>
              <Badge variant={c.isActive ? 'success' : 'neutral'}>
                {c.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}

export function AdminFeaturedPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-featured'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: Array<{
          id: string;
          title: string;
          priceInr: string | number;
          isApproved: boolean;
          isActive: boolean;
          provider: { businessName: string; city: string };
        }>;
      }>('/admin/featured-listings'),
  });
  if (isLoading) return <PageLoader />;
  return (
    <Card>
      <CardHeader title="Featured & Sponsored Listings" />
      <CardBody className="space-y-3">
        {(data?.data ?? []).length === 0 ? (
          <p className="text-sm text-slate-500">No featured listing campaigns created yet.</p>
        ) : (
          data!.data.map((f) => (
            <div key={f.id} className="flex items-center justify-between border-b border-slate-100 pb-2 text-sm">
              <div>
                <p className="font-semibold">{f.title}</p>
                <p className="text-xs text-slate-500">
                  {f.provider.businessName} ({f.provider.city}) • {formatInr(f.priceInr)}
                </p>
              </div>
              <Badge variant={f.isActive && f.isApproved ? 'success' : 'neutral'}>
                {f.isActive && f.isApproved ? 'Active Sponsored' : 'Inactive'}
              </Badge>
            </div>
          ))
        )}
      </CardBody>
    </Card>
  );
}

export function AdminRevenuePage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-revenue'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: {
          summary: {
            grossRevenueInr: number;
            totalRefundsInr: number;
            netRevenueInr: number;
            successfulPayments: number;
            failedPayments: number;
            activePaidSubscribers: number;
            conversionRatePct: number;
          };
          planWiseRevenue: Array<{ plan: string; revenue: number }>;
        };
      }>('/admin/revenue'),
  });

  if (isLoading) return <PageLoader />;
  const s = data?.data.summary;
  if (!s) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardBody>
            <p className="text-xs text-slate-500">Gross Revenue</p>
            <p className="text-2xl font-bold text-[var(--ll-primary)]">{formatInr(s.grossRevenueInr)}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs text-slate-500">Refunds</p>
            <p className="text-2xl font-bold text-[var(--ll-danger)]">{formatInr(s.totalRefundsInr)}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs text-slate-500">Net Revenue</p>
            <p className="text-2xl font-bold text-[var(--ll-success)]">{formatInr(s.netRevenueInr)}</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <p className="text-xs text-slate-500">Paid Conversion</p>
            <p className="text-2xl font-bold text-[var(--ll-secondary)]">{s.conversionRatePct}%</p>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Plan-Wise Revenue Breakdown" />
        <CardBody className="space-y-2">
          {data!.data.planWiseRevenue.map((row) => (
            <div key={row.plan} className="flex justify-between text-sm border-b border-slate-100 pb-2">
              <span className="font-medium">{row.plan}</span>
              <span className="font-bold">{formatInr(row.revenue)}</span>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}

export function AdminSettingsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () =>
      apiRequest<{
        success: true;
        data: Array<{
          id: string;
          action: string;
          entityType: string;
          createdAt: string;
          admin: { fullName: string };
        }>;
      }>('/admin/audit-logs'),
  });

  if (isLoading) return <PageLoader />;
  return (
    <Card>
      <CardHeader title="Immutable Admin Audit Trail" />
      <CardBody className="space-y-2.5">
        {(data?.data ?? []).map((log) => (
          <div key={log.id} className="flex items-center justify-between border-b border-slate-100 pb-2 text-sm">
            <div>
              <span className="font-semibold">{log.action}</span>{' '}
              <span className="text-slate-500">on {log.entityType}</span>
              <p className="text-xs text-slate-400">By {log.admin.fullName}</p>
            </div>
            <span className="text-xs text-slate-400">
              {new Date(log.createdAt).toLocaleString('en-IN')}
            </span>
          </div>
        ))}
      </CardBody>
    </Card>
  );
}
