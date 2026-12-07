import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { SocketProvider } from './context/SocketContext';
import { ProtectedRoute } from './components/shared/ProtectedRoute';

import { LandingPage } from './pages/public/LandingPage';
import { ExplorePage } from './pages/public/ExplorePage';
import { ProviderPublicProfilePage } from './pages/public/ProviderPublicProfilePage';
import {
  AboutPage,
  ContactPage,
  FaqPage,
  NotFoundPage,
  PrivacyPage,
  TermsPage,
} from './pages/public/StaticPages';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterCustomerPage,
  RegisterProviderPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from './pages/auth/AuthPages';
import { MessagesPage } from './pages/shared/MessagesPage';
import { NotificationsPage } from './pages/shared/NotificationsPage';
import {
  CustomerAddressesPage,
  CustomerBookingDetailPage,
  CustomerBookingsPage,
  CustomerLayout,
  CustomerOverviewPage,
  CustomerProfilePage,
  CustomerReviewsPage,
  CustomerSavedProvidersPage,
} from './pages/customer/CustomerPages';
import {
  ProviderAvailabilityPage,
  ProviderBookingsPage,
  ProviderLayout,
  ProviderOverviewPage,
  ProviderProfilePage,
  ProviderReviewsPage,
  ProviderServicesPage,
  ProviderSubscriptionPage,
  ProviderVerificationPage,
} from './pages/provider/ProviderPages';
import {
  AdminComplaintsPage,
  AdminCouponsPage,
  AdminDashboardPage,
  AdminFeaturedPage,
  AdminLayout,
  AdminProvidersPage,
  AdminRevenuePage,
  AdminReviewsPage,
  AdminSettingsPage,
  AdminSubscriptionsPage,
  AdminSuspensionsPage,
  AdminVerificationsPage,
} from './pages/admin/AdminPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <SocketProvider>
            <BrowserRouter>
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/explore" element={<ExplorePage />} />
                <Route path="/providers" element={<ExplorePage />} />
                <Route path="/providers/:idOrSlug" element={<ProviderPublicProfilePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/faq" element={<FaqPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />

                {/* Auth Routes */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register/customer" element={<RegisterCustomerPage />} />
                <Route path="/register/provider" element={<RegisterProviderPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/verify-email" element={<VerifyEmailPage />} />

                {/* Customer Panel */}
                <Route
                  path="/customer"
                  element={
                    <ProtectedRoute allowedRoles={['CUSTOMER']}>
                      <CustomerLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<CustomerOverviewPage />} />
                  <Route path="bookings" element={<CustomerBookingsPage />} />
                  <Route path="bookings/:id" element={<CustomerBookingDetailPage />} />
                  <Route path="messages" element={<MessagesPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="saved" element={<CustomerSavedProvidersPage />} />
                  <Route path="reviews" element={<CustomerReviewsPage />} />
                  <Route path="addresses" element={<CustomerAddressesPage />} />
                  <Route path="profile" element={<CustomerProfilePage />} />
                </Route>

                {/* Provider Panel */}
                <Route
                  path="/provider"
                  element={
                    <ProtectedRoute allowedRoles={['PROVIDER']}>
                      <ProviderLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<ProviderOverviewPage />} />
                  <Route path="profile" element={<ProviderProfilePage />} />
                  <Route path="services" element={<ProviderServicesPage />} />
                  <Route path="bookings" element={<ProviderBookingsPage />} />
                  <Route path="availability" element={<ProviderAvailabilityPage />} />
                  <Route path="messages" element={<MessagesPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="reviews" element={<ProviderReviewsPage />} />
                  <Route path="verification" element={<ProviderVerificationPage />} />
                  <Route path="subscription" element={<ProviderSubscriptionPage />} />
                </Route>

                {/* Admin Panel */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AdminLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="providers" element={<AdminProvidersPage />} />
                  <Route path="verifications" element={<AdminVerificationsPage />} />
                  <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
                  <Route path="complaints" element={<AdminComplaintsPage />} />
                  <Route path="reviews" element={<AdminReviewsPage />} />
                  <Route path="suspensions" element={<AdminSuspensionsPage />} />
                  <Route path="coupons" element={<AdminCouponsPage />} />
                  <Route path="featured" element={<AdminFeaturedPage />} />
                  <Route path="revenue" element={<AdminRevenuePage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                </Route>

                <Route path="/404" element={<NotFoundPage />} />
                <Route path="*" element={<Navigate to="/404" replace />} />
              </Routes>
            </BrowserRouter>
          </SocketProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
