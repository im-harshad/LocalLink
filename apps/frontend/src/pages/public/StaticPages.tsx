import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { useToast } from '../../context/ToastContext';

function StaticLayout({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 w-full flex-1">
        <h1 className="text-3xl font-bold text-[var(--ll-primary)]">{title}</h1>
        {subtitle && <p className="mt-2 text-base text-[var(--ll-text-muted)]">{subtitle}</p>}
        <div className="mt-8 space-y-6 text-sm sm:text-base text-slate-700 leading-relaxed">
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function AboutPage() {
  return (
    <StaticLayout
      title="About LocalLink"
      subtitle="Discover. Connect. Get Things Done."
    >
      <p>
        LocalLink is a hyperlocal service discovery and booking marketplace built for Maharashtra —
        starting with Dombivli, Kalyan, Thane, and neighbouring cities.
      </p>
      <p>
        Our mission is to help households and businesses connect with verified local professionals
        with transparent INR pricing, conflict-free scheduling, and accountable customer reviews.
      </p>
    </StaticLayout>
  );
}

export function ContactPage() {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  return (
    <StaticLayout
      title="Contact LocalLink"
      subtitle="Reach our support and provider onboarding team in Maharashtra."
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          showToast('Thank you! Your inquiry has been recorded.', 'success');
          setName('');
          setEmail('');
          setMessage('');
        }}
        className="rounded-2xl border border-[var(--ll-border)] bg-white p-6 space-y-4 max-w-xl"
      >
        <Input label="Your Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <Input type="email" label="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Textarea label="Message" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} required />
        <Button type="submit">Send Message</Button>
      </form>
    </StaticLayout>
  );
}

export function FaqPage() {
  const faqs = [
    {
      q: 'How are LocalLink providers verified?',
      a: 'Providers upload government ID and business proof privately. Our admin team reviews each document before granting the Verified badge.',
    },
    {
      q: 'How does booking pricing work?',
      a: 'Service prices are displayed in INR upfront and locked as an authoritative snapshot when your booking is created.',
    },
    {
      q: 'Who can leave a review?',
      a: 'Only customers with a completed booking for that provider can submit one verified review per booking.',
    },
    {
      q: 'How do providers upgrade to Pro or Premium?',
      a: 'Providers can compare plans and upgrade from their Provider Dashboard under Subscription Plans.',
    },
  ];
  return (
    <StaticLayout title="Help & Frequently Asked Questions">
      <div className="space-y-4">
        {faqs.map((item) => (
          <div key={item.q} className="rounded-xl border border-[var(--ll-border)] bg-white p-5">
            <h3 className="font-semibold text-[var(--ll-primary)]">{item.q}</h3>
            <p className="mt-1.5 text-sm text-[var(--ll-text-muted)]">{item.a}</p>
          </div>
        ))}
      </div>
    </StaticLayout>
  );
}

export function TermsPage() {
  return (
    <StaticLayout title="Terms & Conditions" subtitle="Last updated: December 2026">
      <p>
        By using LocalLink, customers and service providers agree to provide accurate contact,
        location, and service information, honour confirmed bookings, and comply with applicable
        Indian laws.
      </p>
      <p>
        LocalLink reserves the right to suspend or deactivate accounts that violate safety,
        verification, or review integrity policies.
      </p>
    </StaticLayout>
  );
}

export function PrivacyPage() {
  return (
    <StaticLayout title="Privacy Policy" subtitle="Your data protection commitment">
      <p>
        Verification documents uploaded by providers are stored in private, non-public storage and
        accessed solely by authorized administrators for verification review.
      </p>
      <p>
        Authentication sessions use HTTP-only cookies and Argon2id password hashing. We never sell
        personal contact information to third parties.
      </p>
    </StaticLayout>
  );
}

export function NotFoundPage() {
  return (
    <StaticLayout title="404 — Page Not Found" subtitle="The page you requested does not exist.">
      <Link to="/">
        <Button>Return Home</Button>
      </Link>
    </StaticLayout>
  );
}
