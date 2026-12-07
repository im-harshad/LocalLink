export const ROLES = ['CUSTOMER', 'PROVIDER', 'ADMIN'] as const;
export type UserRole = (typeof ROLES)[number];

export const VERIFICATION_STATUSES = [
  'UNSUBMITTED',
  'PENDING',
  'INFO_REQUESTED',
  'APPROVED',
  'REJECTED',
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const BOOKING_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'REJECTED',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const SUBSCRIPTION_STATUSES = [
  'PENDING',
  'ACTIVE',
  'PAST_DUE',
  'CANCELLED',
  'EXPIRED',
  'SUSPENDED',
] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const BILLING_CYCLES = ['MONTHLY', 'YEARLY'] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];

export const COMPLAINT_STATUSES = ['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'REJECTED'] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const PAYMENT_STATUSES = ['CREATED', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const ACCOUNT_STATUSES = ['ACTIVE', 'RESTRICTED', 'SUSPENDED', 'DEACTIVATED'] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const DISCOUNT_TYPES = ['PERCENTAGE', 'FIXED'] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

export const BOOKING_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  PENDING: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['CONFIRMED', 'IN_PROGRESS', 'CANCELLED'],
  CONFIRMED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};

export function canTransitionBooking(from: BookingStatus, to: BookingStatus): boolean {
  return BOOKING_TRANSITIONS[from].includes(to);
}

export const INDIA_LOCATIONS = [
  { city: 'Dombivli', state: 'Maharashtra', localities: ['Dombivli East', 'Dombivli West', 'Palava City', 'Thakurli', 'Manpada'], pincodes: ['421201', '421202', '421203', '421204'] },
  { city: 'Kalyan', state: 'Maharashtra', localities: ['Kalyan West', 'Kalyan East', 'Khadakpada', 'Adharwadi', 'Shahad'], pincodes: ['421301', '421306', '421103'] },
  { city: 'Thane', state: 'Maharashtra', localities: ['Thane West', 'Ghodbunder Road', 'Majiwada', 'Vartak Nagar', 'Hiranandani Estate', 'Naupada'], pincodes: ['400601', '400602', '400604', '400606', '400607', '400610', '400615'] },
  { city: 'Navi Mumbai', state: 'Maharashtra', localities: ['Vashi', 'Nerul', 'Kharghar', 'Airoli', 'Belapur'], pincodes: ['400703', '400706', '410210', '400708', '400614'] },
  { city: 'Mumbai', state: 'Maharashtra', localities: ['Mulund', 'Bhandup', 'Powai', 'Andheri', 'Bandra', 'Dadar'], pincodes: ['400080', '400078', '400076', '400053', '400050', '400014'] },
  { city: 'Pune', state: 'Maharashtra', localities: ['Kothrud', 'Hinjewadi', 'Viman Nagar', 'Baner', 'Wakad'], pincodes: ['411038', '411057', '411014', '411045'] },
  { city: 'Nagpur', state: 'Maharashtra', localities: ['Dharampeth', 'Sitabuldi', 'Civil Lines', 'Manish Nagar'], pincodes: ['440010', '440012', '440001', '440015'] },
  { city: 'Bengaluru', state: 'Karnataka', localities: ['Koramangala', 'Indiranagar', 'Whitefield', 'HSR Layout', 'Jayanagar'], pincodes: ['560034', '560038', '560066', '560102'] },
  { city: 'Delhi', state: 'Delhi NCR', localities: ['Connaught Place', 'Saket', 'Dwarka', 'Rohini', 'Lajpat Nagar'], pincodes: ['110001', '110017', '110075', '110085'] },
  { city: 'Hyderabad', state: 'Telangana', localities: ['Madhapur', 'Gachibowli', 'Banjara Hills', 'Kukatpally'], pincodes: ['500081', '500032', '500034', '500072'] },
  { city: 'Chennai', state: 'Tamil Nadu', localities: ['Adyar', 'Anna Nagar', 'T. Nagar', 'Velachery'], pincodes: ['600020', '600040', '600017', '600042'] },
  { city: 'Ahmedabad', state: 'Gujarat', localities: ['Navrangpura', 'Satellite', 'SG Highway', 'Bopal'], pincodes: ['380009', '380015', '380054', '380058'] },
  { city: 'Kolkata', state: 'West Bengal', localities: ['Salt Lake', 'Park Street', 'New Town', 'Ballygunge'], pincodes: ['700091', '700016', '700156', '700019'] },
  { city: 'Jaipur', state: 'Rajasthan', localities: ['Malviya Nagar', 'Vaishali Nagar', 'C-Scheme', 'Mansarovar'], pincodes: ['302017', '302021', '302001', '302020'] },
  { city: 'Kochi', state: 'Kerala', localities: ['Edappally', 'Kakkanad', 'Fort Kochi', 'MG Road'], pincodes: ['682024', '682030', '682001', '682016'] },
  { city: 'Lucknow', state: 'Uttar Pradesh', localities: ['Gomti Nagar', 'Hazratganj', 'Aliganj', 'Indira Nagar'], pincodes: ['226010', '226001', '226024', '226016'] },
  { city: 'Chandigarh', state: 'Chandigarh', localities: ['Sector 17', 'Sector 22', 'Sector 35', 'Mohali'], pincodes: ['160017', '160022', '160035', '160055'] },
] as const;

export const INITIAL_MAHARASHTRA_LOCATIONS = INDIA_LOCATIONS;

export const DEFAULT_CATEGORIES = [
  { name: 'Home Cleaning', slug: 'home-cleaning', icon: 'Sparkles', description: 'Deep home, kitchen, bathroom, and sofa cleaning services.' },
  { name: 'Plumbing', slug: 'plumbing', icon: 'Wrench', description: 'Leak repairs, pipe fitting, bathroom fixtures, and water tank cleaning.' },
  { name: 'Electrical Services', slug: 'electrical-services', icon: 'Zap', description: 'Wiring, switchboard repair, MCB, inverter, and appliance installation.' },
  { name: 'AC Repair', slug: 'ac-repair', icon: 'Wind', description: 'AC servicing, gas refilling, installation, and cooling diagnostics.' },
  { name: 'Appliance Repair', slug: 'appliance-repair', icon: 'Refrigerator', description: 'Washing machine, refrigerator, microwave, and RO purifier repair.' },
  { name: 'Painting', slug: 'painting', icon: 'Paintbrush', description: 'Interior, exterior, waterproofing, and texture wall painting.' },
  { name: 'Carpentry', slug: 'carpentry', icon: 'Hammer', description: 'Furniture repair, custom woodwork, door locks, and modular fittings.' },
  { name: 'Pest Control', slug: 'pest-control', icon: 'ShieldAlert', description: 'Cockroach, termite, bedbug, and rodent control treatments.' },
  { name: 'Beauty and Wellness', slug: 'beauty-and-wellness', icon: 'Heart', description: 'Salon at home, grooming, skincare, and therapeutic massage.' },
  { name: 'Photography', slug: 'photography', icon: 'Camera', description: 'Event, portrait, maternity, and commercial photography.' },
  { name: 'Fitness Training', slug: 'fitness-training', icon: 'Dumbbell', description: 'Personal trainers, yoga instructors, and home fitness coaching.' },
  { name: 'Tutors and Education', slug: 'tutors-and-education', icon: 'BookOpen', description: 'Academic tutoring, exam prep, music, and language classes.' },
  { name: 'Computer and IT Services', slug: 'computer-and-it-services', icon: 'Laptop', description: 'Laptop repair, OS setup, networking, and data recovery.' },
  { name: 'Web Development', slug: 'web-development', icon: 'Code', description: 'Websites, e-commerce stores, SEO, and business software.' },
  { name: 'Event Services', slug: 'event-services', icon: 'PartyPopper', description: 'Decorators, caterers, sound systems, and event planners.' },
  { name: 'Other Professional Services', slug: 'other-professional-services', icon: 'Briefcase', description: 'Packers & movers, documentation, accounting, and legal help.' },
] as const;
