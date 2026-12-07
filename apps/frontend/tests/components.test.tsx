import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Button } from '../src/components/ui/Button';
import { Badge } from '../src/components/ui/Badge';
import { ProviderCard } from '../src/components/shared/ProviderCard';
import { EmptyState, ErrorState } from '../src/components/ui/States';

describe('LocalLink Design System Components', () => {
  it('renders Button with loading state disabled', () => {
    render(<Button loading>Saving</Button>);
    const btn = screen.getByRole('button', { name: /saving/i });
    expect(btn).toBeDisabled();
  });

  it('renders Badge text', () => {
    render(<Badge variant="success">Verified</Badge>);
    expect(screen.getByText('Verified')).toBeInTheDocument();
  });

  it('renders ProviderCard with Verified and Sponsored badges only when flags are true', () => {
    render(
      <MemoryRouter>
        <ProviderCard
          provider={{
            id: 'p1',
            businessName: 'Sharma CoolTech',
            slug: 'sharma-cooltech',
            city: 'Dombivli',
            locality: 'Dombivli East',
            pincode: '421201',
            isVerified: true,
            isFeatured: true,
            averageRating: 4.8,
            totalReviews: 12,
            experienceYears: 9,
            primaryCategory: { name: 'AC Repair', slug: 'ac-repair' },
            services: [{ id: 's1', title: 'AC Jet Wash', priceInr: 599 }],
          }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('Sharma CoolTech')).toBeInTheDocument();
    expect(screen.getByText('Verified')).toBeInTheDocument();
    expect(screen.getByText('Sponsored')).toBeInTheDocument();
    expect(screen.getByText('₹599')).toBeInTheDocument();
  });

  it('hides Verified badge when provider is not verified', () => {
    render(
      <MemoryRouter>
        <ProviderCard
          provider={{
            id: 'p2',
            businessName: 'Unverified Pro',
            slug: 'unverified-pro',
            city: 'Kalyan',
            locality: 'Kalyan West',
            pincode: '421301',
            isVerified: false,
            isFeatured: false,
            averageRating: 0,
            totalReviews: 0,
            experienceYears: 2,
          }}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByText('Verified')).not.toBeInTheDocument();
    expect(screen.queryByText('Sponsored')).not.toBeInTheDocument();
  });

  it('renders EmptyState and ErrorState', () => {
    render(
      <>
        <EmptyState title="Nothing here" description="Try another filter" />
        <ErrorState message="Network error" />
      </>,
    );
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    expect(screen.getByText('Network error')).toBeInTheDocument();
  });
});
