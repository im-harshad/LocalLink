import 'dotenv/config';
import argon2 from 'argon2';
import { PrismaClient } from '@prisma/client';
import { DEFAULT_CATEGORIES } from '@locallink/shared';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Development seed script must NEVER be run in production.');
  }

  console.info('Seeding LocalLink database...');

  // 1. Seed Categories
  const categoryMap = new Map<string, string>();
  for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
    const cat = DEFAULT_CATEGORIES[i];
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      create: {
        name: cat.name,
        slug: cat.slug,
        icon: cat.icon,
        description: cat.description,
        sortOrder: i + 1,
        isActive: true,
      },
      update: {
        name: cat.name,
        icon: cat.icon,
        description: cat.description,
        sortOrder: i + 1,
      },
    });
    categoryMap.set(cat.slug, record.id);
  }

  // 2. Seed Subscription Plans (FREE, PRO, PREMIUM)
  const plansData = [
    {
      code: 'FREE',
      name: 'Free',
      description: 'Essential presence for solo local professionals starting on LocalLink.',
      monthlyPriceInr: 0,
      yearlyPriceInr: 0,
      maxServices: 3,
      maxServiceAreas: 2,
      analyticsAccess: false,
      prioritySupport: false,
      featuredEligible: false,
      premiumBadge: false,
      visibilityBoost: 0,
      features: JSON.stringify([
        'Basic provider profile',
        'Up to 3 service listings',
        'Up to 2 service areas',
        'Standard search visibility',
        'Basic booking management',
      ]),
    },
    {
      code: 'PRO',
      name: 'Pro',
      description: 'Grow faster with higher service limits, insights, and priority visibility.',
      monthlyPriceInr: 299,
      yearlyPriceInr: 2999,
      maxServices: 15,
      maxServiceAreas: 8,
      analyticsAccess: true,
      prioritySupport: true,
      featuredEligible: false,
      premiumBadge: false,
      visibilityBoost: 25,
      features: JSON.stringify([
        'Up to 15 service listings',
        'Up to 8 service areas',
        'Enhanced profile visibility',
        'Customer insights & booking analytics',
        'Priority support',
      ]),
    },
    {
      code: 'PREMIUM',
      name: 'Premium',
      description: 'Maximum local reach with featured placement eligibility and Premium badge.',
      monthlyPriceInr: 599,
      yearlyPriceInr: 5999,
      maxServices: 50,
      maxServiceAreas: 25,
      analyticsAccess: true,
      prioritySupport: true,
      featuredEligible: true,
      premiumBadge: true,
      visibilityBoost: 60,
      features: JSON.stringify([
        'All Pro features included',
        'Up to 50 service listings',
        'Featured provider opportunities',
        'Premium profile badge',
        'Advanced analytics & promotional offers',
        'Priority listing placement',
      ]),
    },
  ];

  const planMap = new Map<string, string>();
  for (const plan of plansData) {
    const p = await prisma.subscriptionPlan.upsert({
      where: { code: plan.code },
      create: plan,
      update: plan,
    });
    planMap.set(plan.code, p.id);
  }

  // 3. Seed Coupons
  const now = new Date();
  const nextYear = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate());
  await prisma.coupon.upsert({
    where: { code: 'WELCOME20' },
    create: {
      code: 'WELCOME20',
      description: '20% off on Pro and Premium subscriptions for LocalLink India providers',
      discountType: 'PERCENTAGE',
      discountValue: 20,
      maxDiscountInr: 500,
      usageLimit: 500,
      startsAt: now,
      expiresAt: nextYear,
      eligiblePlanCodes: JSON.stringify(['PRO', 'PREMIUM']),
      isActive: true,
    },
    update: {},
  });

  // 4. Demo Accounts (Development Only)
  const devPasswordHash = await argon2.hash('LocalLink@123', { type: argon2.argon2id });

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@locallink.demo' },
    create: {
      email: 'admin@locallink.demo',
      phone: '9800000001',
      fullName: 'Aarav Deshmukh (Demo Admin)',
      passwordHash: devPasswordHash,
      role: 'ADMIN',
      emailVerified: true,
      emailVerifiedAt: now,
    },
    update: {},
  });

  const customerUser = await prisma.user.upsert({
    where: { email: 'customer@locallink.demo' },
    create: {
      email: 'customer@locallink.demo',
      phone: '9800000002',
      fullName: 'Priya Kulkarni',
      passwordHash: devPasswordHash,
      role: 'CUSTOMER',
      emailVerified: true,
      emailVerifiedAt: now,
      customerProfile: {
        create: {
          preferredCity: 'Dombivli',
          preferredLocality: 'Dombivli East',
          preferredPincode: '421201',
        },
      },
    },
    update: {},
  });

  let customerAddress = await prisma.address.findFirst({ where: { userId: customerUser.id } });
  if (!customerAddress) {
    customerAddress = await prisma.address.create({
      data: {
        userId: customerUser.id,
        label: 'Home',
        line1: 'B-402, Sai Krupa Residency, Phadke Road',
        locality: 'Dombivli East',
        city: 'Dombivli',
        state: 'Maharashtra',
        pincode: '421201',
        isDefault: true,
      },
    });
  }

  const demoProviders = [
    {
      email: 'provider@locallink.demo',
      phone: '9800000003',
      fullName: 'Rajesh Sharma',
      businessName: 'Sharma CoolTech AC & Appliance Care',
      slug: 'sharma-cooltech-dombivli',
      tagline: 'Certified Split & Window AC Servicing in Dombivli & Kalyan',
      bio: 'Over 9 years of hands-on experience in AC installation, jet-pump deep cleaning, gas refilling, and inverter PCB diagnostics across Dombivli, Kalyan, and Thane.',
      experienceYears: 9,
      categorySlug: 'ac-repair',
      city: 'Dombivli',
      locality: 'Dombivli East',
      pincode: '421201',
      planCode: 'PRO',
      isFeatured: true,
      services: [
        {
          title: 'Split AC Jet Foam Deep Service',
          description: 'Complete indoor & outdoor unit jet wash, coil cleaning, drain pipe flush, and cooling check.',
          priceInr: 599,
          durationMinutes: 60,
        },
        {
          title: 'AC Gas Refill & Leak Check (R32/R410A)',
          description: 'Nitrogen pressure leak test, vacuuming, and full refrigerant top-up.',
          priceInr: 2299,
          durationMinutes: 90,
        },
      ],
    },
    {
      email: 'plumbing@locallink.demo',
      phone: '9800000004',
      fullName: 'Mahesh Patil',
      businessName: 'Patil Rapid Plumbing Solutions',
      slug: 'patil-rapid-plumbing-kalyan',
      tagline: 'Same-day leak repair, bathroom fittings & tank cleaning',
      bio: 'Trusted local plumbing specialists serving Kalyan West, Khadakpada, and Dombivli with transparent upfront pricing.',
      experienceYears: 12,
      categorySlug: 'plumbing',
      city: 'Kalyan',
      locality: 'Kalyan West',
      pincode: '421301',
      planCode: 'PREMIUM',
      isFeatured: true,
      services: [
        {
          title: 'Tap, Mixer & Concealed Valve Repair',
          description: 'Quick replacement or cartridge repair for leaking bathroom and kitchen taps.',
          priceInr: 349,
          durationMinutes: 45,
        },
        {
          title: 'Overhead Water Tank Cleaning (Up to 1000L)',
          description: 'Mechanized sludge removal, high-pressure wash, and antibacterial sanitization.',
          priceInr: 899,
          durationMinutes: 90,
        },
      ],
    },
    {
      email: 'cleaning@locallink.demo',
      phone: '9800000005',
      fullName: 'Sneha Joshi',
      businessName: 'SparkleNest Home & Sofa Cleaning',
      slug: 'sparklenest-cleaning-thane',
      tagline: 'Eco-friendly deep cleaning for homes, kitchens & upholstery',
      bio: 'Trained 3-member housekeeping crew using safe, hospital-grade disinfectants across Thane West, Ghodbunder Road, and Majiwada.',
      experienceYears: 6,
      categorySlug: 'home-cleaning',
      city: 'Thane',
      locality: 'Thane West',
      pincode: '400601',
      planCode: 'FREE',
      isFeatured: false,
      services: [
        {
          title: '2BHK Full Home Deep Cleaning',
          description: 'Complete floor scrubbing, bathroom descaling, kitchen degreasing, and balcony wash.',
          priceInr: 3499,
          durationMinutes: 240,
        },
        {
          title: '5-Seater Sofa Shampoo & Vacuuming',
          description: 'Dry vacuum extraction followed by foam shampooing and stain treatment.',
          priceInr: 999,
          durationMinutes: 90,
        },
      ],
    },
    {
      email: 'electrical@locallink.demo',
      phone: '9800000006',
      fullName: 'Vikram Sawant',
      businessName: 'Sawant SafeVolt Electricals',
      slug: 'sawant-safevolt-thane',
      tagline: 'Licensed electricians for MCB, inverter & home wiring',
      bio: 'Government-licensed electrical technicians handling short-circuit faults, inverter setup, ceiling fans, and smart home switches.',
      experienceYears: 11,
      categorySlug: 'electrical-services',
      city: 'Thane',
      locality: 'Ghodbunder Road',
      pincode: '400607',
      planCode: 'PRO',
      isFeatured: false,
      services: [
        {
          title: 'Inverter & Battery Installation',
          description: 'Safe home UPS wiring, earthing check, and load testing.',
          priceInr: 699,
          durationMinutes: 60,
        },
        {
          title: 'MCB Distribution Board Inspection & Repair',
          description: 'Tripping diagnosis, breaker replacement, and load balancing.',
          priceInr: 449,
          durationMinutes: 45,
        },
      ],
    },
    {
      email: 'bengaluru@locallink.demo',
      phone: '9800000007',
      fullName: 'Karthik Rao',
      businessName: 'NammaTech IT & Laptop Care',
      slug: 'nammatech-it-bengaluru',
      tagline: 'On-site laptop repair, SSD upgrades & home Wi-Fi setup in Bengaluru',
      bio: 'Certified hardware & network engineers serving Koramangala, Indiranagar, HSR Layout, and Whitefield.',
      experienceYears: 8,
      categorySlug: 'computer-and-it-services',
      city: 'Bengaluru',
      locality: 'Koramangala',
      pincode: '560034',
      planCode: 'PRO',
      isFeatured: true,
      services: [
        {
          title: 'Laptop Diagnostic & OS Optimization',
          description: 'Full thermal paste service, fan cleaning, malware removal, and OS tune-up.',
          priceInr: 799,
          durationMinutes: 60,
        },
      ],
    },
    {
      email: 'delhi@locallink.demo',
      phone: '9800000008',
      fullName: 'Amit Verma',
      businessName: 'Capital Shield Pest Control',
      slug: 'capital-shield-pest-delhi',
      tagline: 'Odourless gel & herbal pest control across Delhi NCR',
      bio: 'Government-approved pest management specialists serving Saket, Dwarka, Rohini, and Connaught Place.',
      experienceYears: 10,
      categorySlug: 'pest-control',
      city: 'Delhi',
      locality: 'Saket',
      pincode: '110017',
      planCode: 'PREMIUM',
      isFeatured: true,
      services: [
        {
          title: 'Complete 2BHK Cockroach & Ant Control',
          description: 'Odourless gel baiting and residual spray safe for kids and pets.',
          priceInr: 1199,
          durationMinutes: 75,
        },
      ],
    },
    {
      email: 'pune@locallink.demo',
      phone: '9800000009',
      fullName: 'Nikhil Kulkarni',
      businessName: 'Deccan Craft Carpentry & Interiors',
      slug: 'deccan-craft-pune',
      tagline: 'Modular kitchen hinges, wardrobe repair & custom woodwork in Pune',
      bio: 'Skilled carpenters serving Kothrud, Baner, Wakad, and Viman Nagar with clean finishing.',
      experienceYears: 7,
      categorySlug: 'carpentry',
      city: 'Pune',
      locality: 'Kothrud',
      pincode: '411038',
      planCode: 'FREE',
      isFeatured: false,
      services: [
        {
          title: 'Door Lock & Modular Hinge Repair',
          description: 'Alignment, hydraulic hinge replacement, and main door lock installation.',
          priceInr: 499,
          durationMinutes: 60,
        },
      ],
    },
  ];

  const createdProviderIds: string[] = [];

  for (const p of demoProviders) {
    const catId = categoryMap.get(p.categorySlug)!;
    const user = await prisma.user.upsert({
      where: { email: p.email },
      create: {
        email: p.email,
        phone: p.phone,
        fullName: p.fullName,
        passwordHash: devPasswordHash,
        role: 'PROVIDER',
        emailVerified: true,
        emailVerifiedAt: now,
        providerProfile: {
          create: {
            businessName: p.businessName,
            slug: p.slug,
            tagline: p.tagline,
            bio: p.bio,
            experienceYears: p.experienceYears,
            primaryCategoryId: catId,
            city: p.city,
            locality: p.locality,
            pincode: p.pincode,
            verificationStatus: 'APPROVED',
            isVerified: true,
            verifiedAt: now,
            averageRating: 4.8,
            totalReviews: 1,
            totalBookings: 2,
            isFeatured: p.isFeatured,
            serviceAreas: {
              create: { city: p.city, locality: p.locality, pincode: p.pincode },
            },
            availabilities: {
              create: [1, 2, 3, 4, 5, 6].map((day) => ({
                dayOfWeek: day,
                startTime: '09:00',
                endTime: '20:00',
                isAvailable: true,
              })),
            },
            services: {
              create: p.services.map((s, idx) => ({
                categoryId: catId,
                title: s.title,
                slug: `${p.slug}-svc-${idx + 1}`,
                description: s.description,
                priceInr: s.priceInr,
                priceType: 'FIXED',
                durationMinutes: s.durationMinutes,
                isActive: true,
              })),
            },
          },
        },
      },
      update: {},
      include: { providerProfile: true },
    });

    if (user.providerProfile) {
      createdProviderIds.push(user.providerProfile.id);

      const existingSub = await prisma.subscription.findFirst({
        where: { providerId: user.providerProfile.id },
      });
      if (!existingSub) {
        const planId = planMap.get(p.planCode)!;
        const endDate =
          p.planCode === 'FREE' ? null : new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
        await prisma.subscription.create({
          data: {
            providerId: user.providerProfile.id,
            planId,
            status: 'ACTIVE',
            billingCycle: 'MONTHLY',
            startDate: now,
            endDate,
          },
        });
      }
    }
  }

  // Create one completed sample booking + review if none exist
  const existingBookingCount = await prisma.booking.count();
  if (existingBookingCount === 0 && createdProviderIds.length > 0) {
    const firstService = await prisma.service.findFirst({
      where: { providerId: createdProviderIds[0] },
    });
    if (firstService) {
      const booking = await prisma.booking.create({
        data: {
          bookingReference: 'LL-2026-DEMO01',
          customerId: customerUser.id,
          providerId: createdProviderIds[0],
          serviceId: firstService.id,
          addressId: customerAddress.id,
          scheduledDate: new Date('2026-12-01T00:00:00.000Z'),
          scheduledStart: '10:00',
          scheduledEnd: '11:00',
          status: 'COMPLETED',
          priceSnapshotInr: firstService.priceInr,
          notes: 'Demonstration completed booking in Dombivli East.',
          statusHistory: {
            create: [
              { fromStatus: null, toStatus: 'PENDING', changedBy: customerUser.id, reason: 'Created' },
              { fromStatus: 'PENDING', toStatus: 'COMPLETED', changedBy: adminUser.id, reason: 'Completed' },
            ],
          },
        },
      });

      await prisma.review.create({
        data: {
          bookingId: booking.id,
          customerId: customerUser.id,
          providerId: createdProviderIds[0],
          rating: 5,
          comment: 'Punctual service in Dombivli East. Thorough jet wash and very neat work.',
        },
      });
    }
  }

  console.info('Seed completed successfully.');
  console.info('Demo Accounts (DEV ONLY):');
  console.info('  Customer : customer@locallink.demo / LocalLink@123');
  console.info('  Provider : provider@locallink.demo / LocalLink@123');
  console.info('  Admin    : admin@locallink.demo / LocalLink@123');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
