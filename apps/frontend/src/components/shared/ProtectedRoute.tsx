import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { UserRole } from '@locallink/shared';
import { useAuth } from '../../context/AuthContext';
import { PageLoader } from '../ui/States';

export function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <PageLoader label="Verifying session..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    const home =
      user.role === 'ADMIN' ? '/admin' : user.role === 'PROVIDER' ? '/provider' : '/customer';
    return <Navigate to={home} replace />;
  }

  return <>{children}</>;
}
