import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BadgeIndianRupee,
  BookOpen,
  Briefcase,
  CalendarCheck2,
  Camera,
  CheckCircle2,
  ChevronDown,
  Clock,
  Code,
  Dumbbell,
  Hammer,
  Heart,
  Laptop,
  MapPin,
  MessageSquare,
  Paintbrush,
  PartyPopper,
  Refrigerator,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { INDIA_LOCATIONS } from '@locallink/shared';
import { apiRequest } from '../../lib/api';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { ProviderCard, type ProviderSummary } from '../../components/shared/ProviderCard';
import { Button } from '../../components/ui/Button';
import { SkeletonCard } from '../../components/ui/States';

interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  description?: string | null;
}

const CATEGORY_ICON_MAP: Record<string, React.ReactNode> = {
  Sparkles: <Sparkles className="w-5 h-5" />,
  Wrench: <Wrench className="w-5 h-5" />,
  Zap: <Zap className="w-5 h-5" />,
  Wind: <Wind className="w-5 h-5" />,
  Refrigerator: <Refrigerator className="w-5 h-5" />,
  Paintbrush: <Paintbrush className="w-5 h-5" />,
  Hammer: <Hammer className="w-5 h-5" />,
  ShieldAlert: <ShieldAlert className="w-5 h-5" />,
  Heart: <Heart className="w-5 h-5" />,
  Camera: <Camera className="w-5 h-5" />,
  Dumbbell: <Dumbbell className="w-5 h-5" />,
  BookOpen: <BookOpen className="w-5 h-5" />,
  Laptop: <Laptop className="w-5 h-5" />,
  Code: <Code className="w-5 h-5" />,
  PartyPopper: <PartyPopper className="w-5 h-5" />,
  Briefcase: <Briefcase className="w-5 h-5" />,
};

const QUICK_TAGS = [
  { label: 'AC Repair', query: 'AC' },
  { label: 'Plumbing', category: 'plumbing' },
  { label: 'Home Cleaning', category: 'home-cleaning' },
  { label: 'Electrician', category: 'electrical-services' },
  { label: 'Pest Control', category: 'pest-control' },
  { label: 'IT & Laptop', category: 'computer-and-it-services' },
];

const LANDING_FAQS = [
  {
    q: 'How do I know a service professional is trustworthy?',
    a: 'Every Verified badge on LocalLink is approved only after our admin team manually inspects government ID and business proof documents.',
  },
  {
    q: 'Are prices fixed before the technician arrives?',
    a: 'Yes. Every service lists transparent INR pricing upfront, and your booking locks an authoritative price snapshot at the time of request.',
  },
  {
    q: 'Where in India does LocalLink work?',
    a: 'LocalLink works across all of India — every city, town, and 6-digit pincode. Simply search by your city, locality, or pincode to find local professionals near you.',
  },
  {
    q: 'How can a local business advertise and get bookings on LocalLink?',
    a: 'Register as a Service Provider for free (₹0 plan included), list your services and service areas, submit verification documents, and optionally upgrade to Pro or Premium for priority visibility.',
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const { data: categoriesRes, isLoading: catsLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiRequest<{ success: true; data: Category[] }>('/categories'),
  });

  const { data: featuredRes, isLoading: providersLoading } = useQuery({
    queryKey: ['featured-providers'],
    queryFn: () =>
      apiRequest<{ success: true; data: ProviderSummary[] }>('/providers?limit=6&sortBy=featured'),
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (city) params.set('city', city);
    navigate(`/explore?${params.toString()}`);
  };

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      {/* Top Announcement Bar */}
      <div className="bg-[#0F1E38] text-blue-100 text-xs py-2 px-4 text-center border-b border-white/10">
        <span className="font-semibold text-white">Pan-India Local Marketplace:</span>{' '}
        Verified professionals, upfront INR pricing & instant slot booking —{' '}
        <Link to="/register/provider" className="underline text-[#4F8CFF] hover:text-white font-medium">
          List your business free today
        </Link>
      </div>

      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#172B4D] via-[#1B3560] to-[#0F1E38] text-white">
        <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#2563EB]/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#4F8CFF]/15 blur-3xl pointer-events-none" />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-blue-200 backdrop-blur border border-white/10">
                <MapPin className="h-3.5 w-3.5 text-[#4F8CFF]" />
                Serving All Cities & Pincodes Across India
              </div>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.4rem] leading-[1.12]">
                Trusted Local Experts,{' '}
                <span className="text-[#4F8CFF]">Booked in 60 Seconds.</span>
              </h1>
              <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                Discover. Connect. Get Things Done. Compare verified home & business professionals
                near your pincode with transparent INR pricing, conflict-free slots, and real-time
                chat.
              </p>

              {/* Search Bar */}
              <form
                onSubmit={handleSearch}
                className="mt-7 flex flex-col sm:flex-row gap-2.5 rounded-2xl bg-white p-2 shadow-2xl"
              >
                <div className="flex items-center gap-2 px-3 py-2 sm:w-48 border-b sm:border-b-0 sm:border-r border-slate-200">
                  <MapPin className="h-4 w-4 text-[var(--ll-secondary)] shrink-0" />
                  <select
                    aria-label="Select city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-transparent text-sm font-medium text-[var(--ll-text)] focus:outline-none"
                  >
                    <option value="">All India Cities</option>
                    {INDIA_LOCATIONS.map((loc) => (
                      <option key={loc.city} value={loc.city}>
                        {loc.city}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-1 items-center gap-2 px-3 py-2">
                  <Search className="h-4 w-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search AC repair, plumber, cleaning, IT..."
                    className="w-full bg-transparent text-sm text-[var(--ll-text)] placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <Button type="submit" size="lg" className="sm:px-7 shrink-0">
                  Search Services
                </Button>
              </form>

              {/* Quick Popular Searches */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-400">Popular:</span>
                {QUICK_TAGS.map((tag) => (
                  <Link
                    key={tag.label}
                    to={
                      tag.category
                        ? `/explore?category=${tag.category}`
                        : `/explore?q=${encodeURIComponent(tag.query ?? '')}`
                    }
                    className="rounded-full bg-white/10 hover:bg-white/20 px-3 py-1 text-xs font-medium text-blue-100 transition-colors border border-white/10"
                  >
                    {tag.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Hero Right Feature Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-white/10 border border-white/15 p-6 backdrop-blur-md shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                    The LocalLink Promise
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                    <ShieldCheck className="w-3.5 h-3.5" /> 100% Transparent
                  </span>
                </div>

                {[
                  {
                    icon: <ShieldCheck className="w-5 h-5 text-emerald-400" />,
                    title: 'Document-Verified Badges',
                    desc: 'ID & business licenses manually reviewed before approval.',
                  },
                  {
                    icon: <BadgeIndianRupee className="w-5 h-5 text-[#4F8CFF]" />,
                    title: 'Upfront INR Price Snapshot',
                    desc: 'Authoritative service prices locked when you book.',
                  },
                  {
                    icon: <CalendarCheck2 className="w-5 h-5 text-amber-300" />,
                    title: 'Zero Double-Booking Conflicts',
                    desc: 'Real-time provider availability and instant status updates.',
                  },
                  {
                    icon: <MessageSquare className="w-5 h-5 text-blue-300" />,
                    title: 'Direct In-App Chat',
                    desc: 'Message your provider securely without sharing personal details early.',
                  },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-3">
                    <div className="rounded-xl bg-white/10 p-2 shrink-0">{item.icon}</div>
                    <div>
                      <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                      <p className="text-xs text-slate-300 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pan-India Coverage Strip */}
      <section className="bg-white border-b border-[var(--ll-border)] py-3.5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-center sm:justify-between gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ll-primary)]">
            <MapPin className="w-3.5 h-3.5 text-[var(--ll-secondary)]" />
            Pan-India Service Discovery — Every City, Town & Pincode
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <span>Verified Local Professionals</span>
            <span>•</span>
            <span>Upfront INR Pricing</span>
            <span>•</span>
            <span>Instant Slot Booking</span>
          </div>
        </div>
      </section>

      {/* Popular Categories with Icons */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 w-full">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ll-secondary)]">
              Every Service You Need
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[var(--ll-primary)]">
              Popular Service Categories
            </h2>
            <p className="mt-1 text-sm text-[var(--ll-text-muted)]">
              Browse verified professionals across 16+ home, tech, wellness, and business categories.
            </p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--ll-secondary)] hover:underline"
          >
            Explore all categories <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {catsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(categoriesRes?.data ?? []).slice(0, 8).map((cat) => (
              <Link
                key={cat.id}
                to={`/explore?category=${cat.slug}`}
                className="group rounded-2xl border border-[var(--ll-border)] bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--ll-secondary)] hover:shadow-md flex items-start gap-3.5"
              >
                <div className="rounded-xl bg-blue-50 p-2.5 text-[var(--ll-secondary)] group-hover:bg-[var(--ll-secondary)] group-hover:text-white transition-colors shrink-0">
                  {CATEGORY_ICON_MAP[cat.icon] ?? <Briefcase className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[var(--ll-primary)] group-hover:text-[var(--ll-secondary)]">
                    {cat.name}
                  </h3>
                  {cat.description && (
                    <p className="mt-1 text-xs text-[var(--ll-text-muted)] line-clamp-2">
                      {cat.description}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured Professionals */}
      <section className="bg-white border-y border-[var(--ll-border)] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 w-full">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ll-secondary)]">
                Top Rated Across India
              </span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[var(--ll-primary)]">
                Featured Professionals
              </h2>
              <p className="mt-1 text-sm text-[var(--ll-text-muted)]">
                Real, verified local businesses ready for instant slot booking.
              </p>
            </div>
            <Link
              to="/providers"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--ll-secondary)] hover:underline"
            >
              View full directory <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {providersLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {(featuredRes?.data ?? []).map((provider) => (
                <ProviderCard key={provider.id} provider={provider} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How LocalLink Works */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ll-secondary)]">
            Simple 3-Step Workflow
          </span>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[var(--ll-primary)]">
            How LocalLink Works
          </h2>
          <p className="mt-2 text-sm text-[var(--ll-text-muted)]">
            From finding the right specialist to completing the job cleanly.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              icon: <Search className="w-5 h-5 text-[var(--ll-secondary)]" />,
              title: 'Search by City, Pincode & Need',
              desc: 'Filter professionals across India by category, verified status, rating, and upfront INR pricing.',
            },
            {
              step: '02',
              icon: <Clock className="w-5 h-5 text-[var(--ll-secondary)]" />,
              title: 'Pick Your Preferred Time Slot',
              desc: 'Choose an open date and time backed by conflict-free scheduling and live booking tracking.',
            },
            {
              step: '03',
              icon: <Star className="w-5 h-5 text-[var(--ll-secondary)]" />,
              title: 'Chat, Complete & Review',
              desc: 'Coordinate in-app via real-time messaging, get the job done, and leave a verified booking review.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-[var(--ll-border)] bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--ll-primary)] text-xs font-bold text-white">
                  {item.step}
                </span>
                <div className="rounded-xl bg-blue-50 p-2">{item.icon}</div>
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--ll-primary)]">{item.title}</h3>
              <p className="mt-2 text-sm text-[var(--ll-text-muted)] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Promotional / Advertise Your Business Section */}
      <section className="bg-[var(--ll-primary)] text-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-medium text-emerald-300">
              <ShieldCheck className="w-4 h-4" />
              Built for Trust & Accountability
            </div>
            <h2 className="mt-4 text-2xl sm:text-3xl font-bold">
              Why Households & Businesses Choose LocalLink
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-300">
              No fake reviews, no surprise price hikes, and no unverified badges.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-200">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                Private ID & business document verification before badge approval
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                Authoritative INR price snapshots locked when booking
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                Reviews strictly tied to completed bookings
              </li>
            </ul>
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <Link to="/explore">
                <Button size="lg" className="w-full sm:w-auto whitespace-nowrap">
                  Find a Professional
                </Button>
              </Link>
              <Link to="/register/customer">
                <Button
                  variant="ghost"
                  size="lg"
                  className="w-full sm:w-auto whitespace-nowrap border border-white/30 text-white hover:bg-white/10 hover:text-white"
                >
                  Create Free Account
                </Button>
              </Link>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-white/15 to-white/5 p-6 sm:p-8 border border-white/15 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-blue-200 text-xs font-semibold uppercase tracking-wider">
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span>Advertise on LocalLink</span>
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-[#2563EB] px-3 py-1 text-[11px] font-semibold text-white">
                Starts at ₹0
              </span>
            </div>
            <h3 className="mt-3 text-xl sm:text-2xl font-bold">
              Turn Local Searches Into Confirmed Bookings
            </h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Establish your online storefront, get verified, manage bookings & availability, and
              boost your reach with Pro (₹299/mo) or Premium (₹599/mo) featured placement.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-white/10 p-3 flex flex-col items-center justify-center">
                <p className="text-base font-bold text-white">₹0</p>
                <p className="text-[11px] text-slate-300 whitespace-nowrap mt-0.5">Free Plan</p>
              </div>
              <div className="rounded-xl bg-white/10 p-3 flex flex-col items-center justify-center">
                <p className="text-base font-bold text-white">₹299</p>
                <p className="text-[11px] text-slate-300 whitespace-nowrap mt-0.5">Pro / mo</p>
              </div>
              <div className="rounded-xl bg-white/10 p-3 flex flex-col items-center justify-center">
                <p className="text-base font-bold text-white">₹599</p>
                <p className="text-[11px] text-slate-300 whitespace-nowrap mt-0.5">Premium / mo</p>
              </div>
            </div>
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <Link to="/register/provider" className="sm:flex-1">
                <Button size="lg" className="w-full whitespace-nowrap">
                  <Users className="w-4 h-4 shrink-0" /> Register as Provider
                </Button>
              </Link>
              <Link to="/about">
                <Button
                  variant="ghost"
                  size="lg"
                  className="w-full sm:w-auto whitespace-nowrap border border-white/30 text-white hover:bg-white/10 hover:text-white"
                >
                  Learn More
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Demonstration Community Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 w-full">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-[var(--ll-primary)]">Community Highlights</h2>
            <p className="text-xs text-[var(--ll-text-muted)] mt-1">
              Demonstration scenarios illustrating typical customer and provider experiences across India.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            <Sparkles className="w-3.5 h-3.5" /> Demonstration Content
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              name: 'Snehal Patwardhan',
              area: 'Dombivli East (421201)',
              quote:
                'Finding a verified AC technician with upfront pricing saved hours of calling around.',
            },
            {
              name: 'Karthik Nair',
              area: 'Koramangala, Bengaluru (560034)',
              quote:
                'Direct in-app chat and clear time slots made scheduling same-day laptop diagnostics effortless.',
            },
            {
              name: 'Anjali Desai',
              area: 'Thane West (400601)',
              quote:
                'Having verified badges and booking-tied reviews gives real peace of mind for home services.',
            },
          ].map((t) => (
            <div
              key={t.name}
              className="rounded-2xl border border-[var(--ll-border)] bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-1 text-amber-400 mb-3">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <p className="text-sm text-[var(--ll-text)] italic leading-relaxed">“{t.quote}”</p>
              <div className="mt-4 pt-3 border-t border-slate-100">
                <p className="text-sm font-semibold text-[var(--ll-primary)]">{t.name}</p>
                <p className="text-xs text-[var(--ll-text-muted)]">{t.area}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive FAQ Accordion */}
      <section className="bg-white border-t border-[var(--ll-border)] py-14">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-[var(--ll-primary)]">
              Frequently Asked Questions
            </h2>
            <p className="mt-1 text-sm text-[var(--ll-text-muted)]">
              Quick answers for customers and local service professionals.
            </p>
          </div>
          <div className="space-y-3">
            {LANDING_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-[var(--ll-border)] bg-[var(--ll-bg)] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[var(--ll-primary)] hover:bg-slate-100/70 transition-colors"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-slate-500 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-[var(--ll-text-muted)] leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
