import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Truck,
  ShieldCheck,
  MapPin,
  Search,
  SlidersHorizontal,
  ArrowRight,
  Phone,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  Menu,
  Plus,
  User,
  Users,
  Package,
  Banknote,
  MessageSquare,
  LogOut,
  LogIn,
  Eye,
  EyeOff,
  ChevronRight,
  Star,
  Upload,
  Check,
  Ban,
  RefreshCw,
  LayoutDashboard,
  FileCheck,
  Building2,
  Navigation,
  Scale,
  Ruler,
  Hash,
  Info,
  ShieldAlert,
  Send,
  ArrowLeftRight,
  BadgeCheck,
  Sparkles,
  KeyRound,
} from 'lucide-react';

// ============================================================================
// 1. CONFIGURATION & TARGET-SAFE ENV RESOLUTION
// ============================================================================

const resolveEnvVar = (key: string, fallback: string): string => {
  try {
    const g = globalThis as unknown as {
      process?: { env?: Record<string, string | undefined> };
      __TRUKLY_ENV__?: Record<string, string | undefined>;
    };
    if (g.__TRUKLY_ENV__ && g.__TRUKLY_ENV__[key]) {
      return g.__TRUKLY_ENV__[key] as string;
    }
    if (g.process && g.process.env && g.process.env[key]) {
      return g.process.env[key] as string;
    }
  } catch {
    // Ignore environment access issues in sandboxed browsers
  }
  return fallback;
};

export const SERVICE_CONFIG = {
  USE_MOCK_BACKEND: true,
  API_BASE_URL: resolveEnvVar('REACT_APP_API_BASE_URL', 'https://api.trukly.pk/v1'),
  SIMULATED_LATENCY_MS: 280,
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// ============================================================================
// 2. TYPES & DOMAIN MODELS
// ============================================================================

export type UserRole = 'customer' | 'driver' | 'admin';

export type VehicleCategory =
  | 'Mazda'
  | 'Shehzore'
  | 'Suzuki Ravi'
  | 'Pickup'
  | 'Mini Truck';

export type BookingStatus =
  | 'pending'
  | 'countered_by_driver'
  | 'countered_by_customer'
  | 'confirmed'
  | 'completed'
  | 'declined';

export type VerificationStatus = 'verified' | 'pending' | 'revoked';

export type RoutePath =
  | '/'
  | '/vehicles'
  | '/login'
  | '/register'
  | '/register-driver'
  | '/customer/dashboard'
  | '/driver/dashboard'
  | '/admin/dashboard'
  | `/vehicles/${string}`;

export interface AppUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  city: string;
  verificationStatus: VerificationStatus;
  licenseNumber?: string;
  cnicMasked?: string;
  joinedAt: string;
  rating?: number;
  completedTrips?: number;
}

export interface Vehicle {
  id: string;
  driverId: string;
  title: string;
  category: VehicleCategory;
  plateNumber: string;
  city: string;
  payloadKg: number;
  dimensions: string;
  baseRatePkr: number;
  rateLabel: string;
  available: boolean;
  imageUrl: string;
  description: string;
  isDemoSample: boolean;
  createdAt: string;
}

export interface FareOfferEntry {
  id: string;
  actorRole: 'customer' | 'driver';
  actorName: string;
  amountPkr: number;
  note: string;
  timestamp: string;
}

export interface BookingRequest {
  id: string;
  vehicleId: string;
  customerId: string;
  driverId: string;
  pickupCity: string;
  pickupAddress: string;
  destinationCity: string;
  destinationAddress: string;
  goodsDescription: string;
  preferredDate: string;
  instructions: string;
  currentFarePkr: number;
  status: BookingStatus;
  negotiationHistory: FareOfferEntry[];
  createdAt: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface ConfirmDialogState {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  variant: 'primary' | 'danger';
  onConfirm: () => void;
}

export interface VehicleSearchFilters {
  query: string;
  city: string;
  destinationCity: string;
  category: string;
  minPayloadKg: number;
  availableOnly: boolean;
  verifiedOnly: boolean;
}

// ============================================================================
// 3. CONSTANTS & SEED DATA
// ============================================================================

export const PAKISTANI_CITIES = [
  'Lahore',
  'Karachi',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Sialkot',
  'Gujranwala',
  'Peshawar',
] as const;

export const VEHICLE_CATEGORIES: VehicleCategory[] = [
  'Mazda',
  'Shehzore',
  'Suzuki Ravi',
  'Pickup',
  'Mini Truck',
];

export const CATEGORY_IMAGE_PRESETS: Record<VehicleCategory, string> = {
  Mazda: '/src/assets/images/mazda_t3500_cargo_1796883771115.jpg',
  Shehzore: '/src/assets/images/hyundai_shehzore_pickup_1796883773276.jpg',
  'Suzuki Ravi': '/src/assets/images/suzuki_ravi_loader_1796883773127.jpg',
  Pickup: '/src/assets/images/commercial_pickup_cargo_1796883772848.jpg',
  'Mini Truck': '/src/assets/images/isuzu_mini_truck_1796883772917.jpg',
};

const INITIAL_USERS: AppUser[] = [
  {
    id: 'usr-cust-1',
    name: 'Hamza Tariq (Al-Noor Traders)',
    email: 'customer@trukly.pk',
    phone: '+92 300 4128890',
    role: 'customer',
    city: 'Lahore',
    verificationStatus: 'verified',
    joinedAt: '2025-11-12',
  },
  {
    id: 'usr-cust-2',
    name: 'Ayesha Siddiqui',
    email: 'ayesha@trukly.pk',
    phone: '+92 321 9043312',
    role: 'customer',
    city: 'Karachi',
    verificationStatus: 'verified',
    joinedAt: '2026-01-19',
  },
  {
    id: 'usr-drv-1',
    name: 'Ustad Akram Malik',
    email: 'driver@trukly.pk',
    phone: '+92 301 8451120',
    role: 'driver',
    city: 'Lahore',
    verificationStatus: 'verified',
    licenseNumber: 'LTV-LHR-884210',
    cnicMasked: '35202-****412-1',
    joinedAt: '2025-09-05',
    rating: 4.9,
    completedTrips: 142,
  },
  {
    id: 'usr-drv-2',
    name: 'Bilal Ahmed Qureshi',
    email: 'bilal.driver@trukly.pk',
    phone: '+92 333 2190845',
    role: 'driver',
    city: 'Karachi',
    verificationStatus: 'verified',
    licenseNumber: 'HTV-KHI-339104',
    cnicMasked: '42101-****908-3',
    joinedAt: '2025-10-18',
    rating: 4.8,
    completedTrips: 96,
  },
  {
    id: 'usr-drv-3',
    name: 'Razaullah Khan',
    email: 'raza.driver@trukly.pk',
    phone: '+92 345 9912044',
    role: 'driver',
    city: 'Rawalpindi',
    verificationStatus: 'pending',
    licenseNumber: 'LTV-RWP-512098',
    cnicMasked: '37405-****771-9',
    joinedAt: '2026-03-02',
    rating: 4.6,
    completedTrips: 18,
  },
  {
    id: 'usr-drv-4',
    name: 'Tariq Mehmood Bhatti',
    email: 'tariq.driver@trukly.pk',
    phone: '+92 302 7645501',
    role: 'driver',
    city: 'Faisalabad',
    verificationStatus: 'verified',
    licenseNumber: 'HTV-FSD-770312',
    cnicMasked: '33100-****334-5',
    joinedAt: '2025-12-14',
    rating: 4.9,
    completedTrips: 115,
  },
  {
    id: 'usr-admin-1',
    name: 'Muhammad Abdullah',
    email: 'admin@trucly.pk',
    phone: 'UET Taxila Ops',
    role: 'admin',
    city: 'Taxila',
    verificationStatus: 'verified',
    joinedAt: '2025-08-01',
  },
];

const DEFAULT_STARTER_PASSWORD = '1234567';
const STORAGE_USERS_KEY = 'trukly_users_v1';
const STORAGE_PASSWORDS_KEY = 'trukly_passwords_v1';

const buildInitialPasswords = (list: AppUser[]): Record<string, string> => {
  const map: Record<string, string> = {};
  list.forEach((u) => {
    map[u.id] = DEFAULT_STARTER_PASSWORD;
  });
  return map;
};

const loadStoredUsers = (): AppUser[] => {
  try {
    const raw = localStorage.getItem(STORAGE_USERS_KEY);
    if (!raw) return INITIAL_USERS;
    const parsed = JSON.parse(raw) as AppUser[];
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_USERS;
    const adminTemplate = INITIAL_USERS.find((u) => u.id === 'usr-admin-1');
    return parsed.map((u) =>
      u.id === 'usr-admin-1' && adminTemplate ? adminTemplate : u
    );
  } catch {
    return INITIAL_USERS;
  }
};

const loadStoredPasswords = (list: AppUser[]): Record<string, string> => {
  const defaults = buildInitialPasswords(list);
  try {
    const raw = localStorage.getItem(STORAGE_PASSWORDS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Record<string, string>;
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
};

const INITIAL_VEHICLES: Vehicle[] = [
  {
    id: 'veh-1',
    driverId: 'usr-drv-1',
    title: 'Mazda T3500 Long-Body (16ft)',
    category: 'Mazda',
    plateNumber: 'LEA-4812',
    city: 'Lahore',
    payloadKg: 4500,
    dimensions: '16ft x 7ft x 6.5ft',
    baseRatePkr: 14500,
    rateLabel: 'PKR 14,500 est. intra/inter-city base',
    available: true,
    imageUrl: CATEGORY_IMAGE_PRESETS.Mazda,
    description:
      'Well-maintained Mazda T3500 with heavy-duty tarpaulin (tirpal) cover, ideal for wholesale market deliveries, textile bales, and full household shifting across Punjab.',
    isDemoSample: true,
    createdAt: '2026-01-10',
  },
  {
    id: 'veh-2',
    driverId: 'usr-drv-2',
    title: 'Hyundai Shehzore H-100 Open Deck',
    category: 'Shehzore',
    plateNumber: 'KHA-9024',
    city: 'Karachi',
    payloadKg: 1800,
    dimensions: '10.5ft x 5.5ft x 4ft',
    baseRatePkr: 5800,
    rateLabel: 'PKR 5,800 est. city trip',
    available: true,
    imageUrl: CATEGORY_IMAGE_PRESETS.Shehzore,
    description:
      'Clean Hyundai Shehzore stationed near SITE Industrial Area & Bolton Market. Equipped with tie-down ropes and padding blankets for fragile appliances.',
    isDemoSample: true,
    createdAt: '2026-01-14',
  },
  {
    id: 'veh-3',
    driverId: 'usr-drv-3',
    title: 'Suzuki Ravi Euro II Utility Loader',
    category: 'Suzuki Ravi',
    plateNumber: 'RIL-2319',
    city: 'Rawalpindi',
    payloadKg: 750,
    dimensions: '6.5ft x 4.5ft x 3.5ft',
    baseRatePkr: 2400,
    rateLabel: 'PKR 2,400 est. local move',
    available: true,
    imageUrl: CATEGORY_IMAGE_PRESETS['Suzuki Ravi'],
    description:
      'Agile Suzuki Ravi perfect for narrow streets in Raja Bazaar, Saddar, and Islamabad sectors. Fast loading for electronics, parcels, and studio apartments.',
    isDemoSample: true,
    createdAt: '2026-02-01',
  },
  {
    id: 'veh-4',
    driverId: 'usr-drv-4',
    title: 'Isuzu NPR Mini Truck (14ft Cage)',
    category: 'Mini Truck',
    plateNumber: 'FSA-6170',
    city: 'Faisalabad',
    payloadKg: 3500,
    dimensions: '14ft x 6.5ft x 6ft',
    baseRatePkr: 11800,
    rateLabel: 'PKR 11,800 est. route base',
    available: true,
    imageUrl: CATEGORY_IMAGE_PRESETS['Mini Truck'],
    description:
      'High-side caged Isuzu Mini Truck tailored for Faisalabad yarn & fabric cartons, FMCG pallets, and Lahore-Multan corridor runs.',
    isDemoSample: true,
    createdAt: '2026-02-08',
  },
  {
    id: 'veh-5',
    driverId: 'usr-drv-1',
    title: 'Commercial Single-Cab Cargo Pickup',
    category: 'Pickup',
    plateNumber: 'LEC-7740',
    city: 'Islamabad',
    payloadKg: 1200,
    dimensions: '7.5ft x 5ft x 3.5ft',
    baseRatePkr: 4600,
    rateLabel: 'PKR 4,600 est. intra-city',
    available: false,
    imageUrl: CATEGORY_IMAGE_PRESETS.Pickup,
    description:
      'Utility commercial pickup for urgent IT hardware, event gear, and express Islamabad-Peshawar M1 motorway dispatches.',
    isDemoSample: true,
    createdAt: '2026-02-19',
  },
];

const INITIAL_BOOKINGS: BookingRequest[] = [
  {
    id: 'bk-101',
    vehicleId: 'veh-1',
    customerId: 'usr-cust-1',
    driverId: 'usr-drv-1',
    pickupCity: 'Lahore',
    pickupAddress: 'Azam Cloth Market, Gate 4, Lahore',
    destinationCity: 'Faisalabad',
    destinationAddress: 'Clock Tower Yarn Bazaar, Faisalabad',
    goodsDescription: '28 packed textile bales (approx. 3,100 kg)',
    preferredDate: '2026-12-14',
    instructions: 'Need waterproof tirpal cover; loading starts 8:30 AM sharp.',
    currentFarePkr: 19500,
    status: 'countered_by_driver',
    negotiationHistory: [
      {
        id: 'neg-1',
        actorRole: 'customer',
        actorName: 'Hamza Tariq (Al-Noor Traders)',
        amountPkr: 17500,
        note: 'Initial offer for Lahore to Faisalabad textile bale dispatch.',
        timestamp: '2026-12-09 10:15 AM',
      },
      {
        id: 'neg-2',
        actorRole: 'driver',
        actorName: 'Ustad Akram Malik',
        amountPkr: 19500,
        note: 'Includes motorway toll tax and full waterproof tirpal covering.',
        timestamp: '2026-12-09 11:02 AM',
      },
    ],
    createdAt: '2026-12-09',
  },
  {
    id: 'bk-102',
    vehicleId: 'veh-2',
    customerId: 'usr-cust-1',
    driverId: 'usr-drv-2',
    pickupCity: 'Karachi',
    pickupAddress: 'SITE Industrial Area Plot B-19',
    destinationCity: 'Karachi',
    destinationAddress: 'Clifton Block 5 Warehouse',
    goodsDescription: '14 cartons of kitchen appliances & 2 refrigerators',
    preferredDate: '2026-12-12',
    instructions: 'Please bring 2 loading straps and moving blankets.',
    currentFarePkr: 6200,
    status: 'confirmed',
    negotiationHistory: [
      {
        id: 'neg-3',
        actorRole: 'customer',
        actorName: 'Hamza Tariq (Al-Noor Traders)',
        amountPkr: 6200,
        note: 'Direct intra-city pickup offer.',
        timestamp: '2026-12-08 02:30 PM',
      },
      {
        id: 'neg-4',
        actorRole: 'driver',
        actorName: 'Bilal Ahmed Qureshi',
        amountPkr: 6200,
        note: 'Accepted. Will arrive 15 mins early with blankets.',
        timestamp: '2026-12-08 03:05 PM',
      },
    ],
    createdAt: '2026-12-08',
  },
  {
    id: 'bk-103',
    vehicleId: 'veh-4',
    customerId: 'usr-cust-2',
    driverId: 'usr-drv-4',
    pickupCity: 'Faisalabad',
    pickupAddress: 'Khurrianwala Industrial Estate',
    destinationCity: 'Multan',
    destinationAddress: 'Vehari Chowk Distribution Hub, Multan',
    goodsDescription: 'FMCG beverage & carton pallets (2,800 kg)',
    preferredDate: '2026-12-16',
    instructions: 'Gate pass will be ready at factory dispatch office.',
    currentFarePkr: 21000,
    status: 'pending',
    negotiationHistory: [
      {
        id: 'neg-5',
        actorRole: 'customer',
        actorName: 'Ayesha Siddiqui',
        amountPkr: 21000,
        note: 'Standard palletized shipment; flexible morning loading.',
        timestamp: '2026-12-10 09:20 AM',
      },
    ],
    createdAt: '2026-12-10',
  },
];

// ============================================================================
// 4. FORMATTING & UTILITY HELPERS
// ============================================================================

const formatPkr = (amount: number): string =>
  `PKR ${Math.round(amount).toLocaleString('en-PK')}`;

const formatStatusBadge = (
  status: BookingStatus
): { label: string; className: string } => {
  switch (status) {
    case 'pending':
      return {
        label: 'Awaiting Driver Response',
        className: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    case 'countered_by_driver':
      return {
        label: 'Driver Counter Offer',
        className: 'bg-orange-50 text-[#C8640A] border-orange-200',
      };
    case 'countered_by_customer':
      return {
        label: 'Customer Counter Offer',
        className: 'bg-sky-50 text-sky-800 border-sky-200',
      };
    case 'confirmed':
      return {
        label: 'Booking Confirmed',
        className: 'bg-emerald-50 text-[#26845B] border-emerald-200',
      };
    case 'completed':
      return {
        label: 'Trip Completed',
        className: 'bg-slate-100 text-[#142B3B] border-slate-300',
      };
    case 'declined':
      return {
        label: 'Declined',
        className: 'bg-rose-50 text-rose-700 border-rose-200',
      };
  }
};

// ============================================================================
// 5. CULTURAL VISUAL COMPONENTS & LOGO (PAKISTANI DIGITAL TRUCK ART)
// ============================================================================

export const TruklyLogo: React.FC<{ dark?: boolean; compact?: boolean }> = ({
  dark = false,
  compact = false,
}) => (
  <div className="inline-flex items-center gap-3 select-none">
    <svg
      width="42"
      height="42"
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      {/* Chamfered Mughal-inspired Octagonal Crest */}
      <path
        d="M14 2H30L42 14V30L30 42H14L2 30V14L14 2Z"
        fill={dark ? '#FAF6EC' : '#142B3B'}
      />
      <path
        d="M15.2 4.5H28.8L39.5 15.2V28.8L28.8 39.5H15.2L4.5 28.8V15.2L15.2 4.5Z"
        stroke="#FBBF24"
        strokeWidth="1.25"
        strokeOpacity="0.85"
      />
      {/* Precision Forward Freight Chevron & Route Ribbon */}
      <path
        d="M11 16H24.5L32.5 22L24.5 28H11L17.5 22L11 16Z"
        fill="#F28C28"
      />
      <path
        d="M18.5 13H26.5L35 22L26.5 31H18.5L26 22L18.5 13Z"
        fill="#26845B"
        fillOpacity="0.92"
      />
      {/* Phool-Diamond Compass Facet */}
      <path
        d="M22 8.5L23.8 11.2L22 13.9L20.2 11.2L22 8.5Z"
        fill="#FBBF24"
      />
      <path
        d="M22 30.1L23.8 32.8L22 35.5L20.2 32.8L22 30.1Z"
        fill="#FBBF24"
      />
    </svg>
    <div className="leading-tight">
      <span
        className={`font-heading text-xl font-extrabold tracking-tight block ${
          dark ? 'text-[#FAF6EC]' : 'text-[#142B3B]'
        }`}
      >
        Truk<span className="text-[#F28C28]">ly</span>
      </span>
      {!compact && (
        <span
          className={`text-[10px] font-semibold tracking-wider uppercase block ${
            dark ? 'text-amber-200/80' : 'text-[#5C6B7A]'
          }`}
        >
          Digital Freight Network
        </span>
      )}
    </div>
  </div>
);

export const PakistaniTruckArtBackdrop: React.FC<{
  variant?: 'hero' | 'banner' | 'auth';
}> = ({ variant = 'hero' }) => {
  const opacityClass =
    variant === 'hero'
      ? 'opacity-80'
      : variant === 'banner'
      ? 'opacity-75'
      : 'opacity-65';

  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      <svg
        className={`w-full h-full ${opacityClass}`}
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
        viewBox="0 0 1200 640"
      >
        <defs>
          <pattern
            id={`chamak-lattice-${variant}`}
            width="56"
            height="56"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M28 0 L56 28 L28 56 L0 28 Z"
              fill="none"
              stroke="#FBBF24"
              strokeWidth="1.2"
              strokeOpacity="0.65"
            />
            <path
              d="M28 9 L47 28 L28 47 L9 28 Z"
              fill="#0D9488"
              fillOpacity="0.14"
              stroke="#F28C28"
              strokeWidth="1.1"
              strokeOpacity="0.65"
            />
            <circle cx="28" cy="28" r="4" fill="#E14D43" fillOpacity="0.82" />
            <circle cx="28" cy="28" r="1.8" fill="#FBBF24" />
            <circle cx="0" cy="0" r="3" fill="#26845B" fillOpacity="0.85" />
            <circle cx="56" cy="0" r="3" fill="#26845B" fillOpacity="0.85" />
            <circle cx="0" cy="56" r="3" fill="#26845B" fillOpacity="0.85" />
            <circle cx="56" cy="56" r="3" fill="#26845B" fillOpacity="0.85" />
          </pattern>

          <g id={`phool-mandala-${variant}`}>
            <circle
              cx="0"
              cy="0"
              r="102"
              fill="#0F2C3D"
              fillOpacity="0.45"
              stroke="#FBBF24"
              strokeWidth="2.2"
              strokeDasharray="7 5"
            />
            <circle
              cx="0"
              cy="0"
              r="82"
              fill="none"
              stroke="#E14D43"
              strokeWidth="2.6"
            />
            <circle
              cx="0"
              cy="0"
              r="60"
              fill="none"
              stroke="#14B8A6"
              strokeWidth="2.4"
            />
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(
              (deg) => (
                <g key={deg} transform={`rotate(${deg})`}>
                  <path
                    d="M0 -34 Q14 -58 0 -80 Q-14 -58 0 -34 Z"
                    fill={deg % 60 === 0 ? '#F28C28' : '#E14D43'}
                    fillOpacity="0.82"
                    stroke="#FBBF24"
                    strokeWidth="1.1"
                  />
                  <path
                    d="M0 -18 Q9 -36 0 -52 Q-9 -36 0 -18 Z"
                    fill={deg % 60 === 0 ? '#14B8A6' : '#26845B'}
                    fillOpacity="0.9"
                  />
                  <circle cx="0" cy="-91" r="4.2" fill="#FBBF24" />
                  <circle cx="0" cy="-91" r="1.8" fill="#E14D43" />
                </g>
              )
            )}
            <circle cx="0" cy="0" r="18" fill="#FBBF24" />
            <circle cx="0" cy="0" r="10" fill="#E14D43" />
            <circle cx="0" cy="0" r="4.5" fill="#FAF6EC" />
          </g>

          <g id={`peacock-corner-${variant}`}>
            <path
              d="M0 0 L185 0 Q132 54 92 92 Q54 132 0 185 Z"
              fill="#0D9488"
              fillOpacity="0.52"
              stroke="#FBBF24"
              strokeWidth="2"
            />
            <path
              d="M0 0 L132 0 Q96 40 66 66 Q40 96 0 132 Z"
              fill="#E14D43"
              fillOpacity="0.55"
              stroke="#F28C28"
              strokeWidth="1.5"
            />
            <path
              d="M0 0 L86 0 Q64 26 42 42 Q26 64 0 86 Z"
              fill="#F28C28"
              fillOpacity="0.72"
            />
            <circle cx="42" cy="42" r="18" fill="#FBBF24" />
            <circle cx="42" cy="42" r="10.5" fill="#142B3B" />
            <circle cx="42" cy="42" r="5" fill="#14B8A6" />
          </g>
        </defs>

        <rect
          width="1200"
          height="640"
          fill={`url(#chamak-lattice-${variant})`}
        />

        {/* Multi-Layered Scalloped Mughal Arches */}
        <path
          d="M44 640 L44 185 Q44 100 142 84 Q330 50 600 16 Q870 50 1058 84 Q1156 100 1156 185 L1156 640"
          fill="none"
          stroke="#FBBF24"
          strokeWidth="3.5"
          strokeOpacity="0.8"
        />
        <path
          d="M68 640 L68 198 Q68 120 160 104 Q338 72 600 40 Q862 72 1040 104 Q1132 120 1132 198 L1132 640"
          fill="none"
          stroke="#F28C28"
          strokeWidth="2.8"
          strokeDasharray="12 7"
          strokeOpacity="0.82"
        />
        <path
          d="M92 640 L92 212 Q92 142 178 126 Q348 96 600 66 Q852 96 1022 126 Q1108 142 1108 212 L1108 640"
          fill="none"
          stroke="#14B8A6"
          strokeWidth="2"
          strokeOpacity="0.7"
        />

        {/* Prominent Floral Mandalas */}
        <use
          href={`#phool-mandala-${variant}`}
          transform="translate(135, 145) scale(1.2)"
        />
        <use
          href={`#phool-mandala-${variant}`}
          transform="translate(1065, 145) scale(1.2)"
        />
        <use
          href={`#phool-mandala-${variant}`}
          transform="translate(600, 520) scale(1.38)"
        />
        <use
          href={`#phool-mandala-${variant}`}
          transform="translate(960, 445) scale(0.95)"
        />

        {/* Peacock-Eye Motifs in All Corners */}
        <use href={`#peacock-corner-${variant}`} transform="translate(0,0)" />
        <use
          href={`#peacock-corner-${variant}`}
          transform="translate(1200,0) scale(-1,1)"
        />
        <use
          href={`#peacock-corner-${variant}`}
          transform="translate(0,640) scale(1,-1)"
        />
        <use
          href={`#peacock-corner-${variant}`}
          transform="translate(1200,640) scale(-1,-1)"
        />
      </svg>

      {/* Balanced Scrim: High Typography Contrast while Truck Art Shines Vividly */}
      <div
        className="absolute inset-0"
        style={{
          background:
            variant === 'hero'
              ? 'radial-gradient(circle at 34% 44%, rgba(16,36,51,0.82) 0%, rgba(16,36,51,0.58) 56%, rgba(16,36,51,0.34) 100%)'
              : 'radial-gradient(circle at 46% 50%, rgba(16,36,51,0.82) 0%, rgba(16,36,51,0.55) 68%, rgba(16,36,51,0.38) 100%)',
        }}
      />
    </div>
  );
};

export const TruckArtBorderStrip: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <div
    className={`w-full h-5 overflow-hidden select-none ${className}`}
    aria-hidden="true"
  >
    <svg
      className="w-full h-full"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="none"
    >
      <defs>
        <pattern
          id="trukly-chamak-strip"
          width="60"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <rect width="60" height="20" fill="#142B3B" />
          <polygon points="0,10 15,0 30,10 15,20" fill="#F28C28" />
          <polygon points="30,10 45,0 60,10 45,20" fill="#0D9488" />
          <polygon points="15,4 22,10 15,16 8,10" fill="#E14D43" />
          <polygon points="45,4 52,10 45,16 38,10" fill="#26845B" />
          <circle cx="15" cy="10" r="3" fill="#FBBF24" />
          <circle cx="45" cy="10" r="3" fill="#FBBF24" />
          <circle cx="30" cy="10" r="2.2" fill="#FAF6EC" />
          <circle cx="0" cy="10" r="2.2" fill="#FAF6EC" />
          <circle cx="60" cy="10" r="2.2" fill="#FAF6EC" />
        </pattern>
      </defs>
      <rect width="100%" height="20" fill="url(#trukly-chamak-strip)" />
    </svg>
  </div>
);

// ============================================================================
// 6. SAFE VEHICLE IMAGE COMPONENT (WITH DEEP MIDNIGHT NAVY SVG FALLBACK)
// ============================================================================

export const SafeVehicleImage: React.FC<{
  src: string;
  alt: string;
  category: VehicleCategory;
  className?: string;
}> = ({ src, alt, category, className = '' }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-[#142B3B] text-white overflow-hidden ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          viewBox="0 0 320 180"
          className="w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="320" height="180" fill="#142B3B" />
          <path
            d="M0 144 H320"
            stroke="#F28C28"
            strokeWidth="2"
            strokeDasharray="8 6"
            strokeOpacity="0.6"
          />
          <circle
            cx="285"
            cy="35"
            r="22"
            fill="none"
            stroke="#FBBF24"
            strokeWidth="1"
            strokeOpacity="0.3"
          />
          <g transform="translate(65, 52)">
            <rect
              x="0"
              y="18"
              width={category === 'Suzuki Ravi' ? 86 : 118}
              height="52"
              rx="6"
              fill="#1E3A4F"
              stroke="#F28C28"
              strokeWidth="2"
            />
            <path
              d={
                category === 'Suzuki Ravi'
                  ? 'M88 30 H124 L140 50 V70 H88 Z'
                  : 'M120 26 H158 L178 48 V70 H120 Z'
              }
              fill="#26845B"
              stroke="#FBBF24"
              strokeWidth="1.5"
            />
            <rect
              x={category === 'Suzuki Ravi' ? 96 : 128}
              y="34"
              width="24"
              height="14"
              rx="2"
              fill="#F8F6F0"
              fillOpacity="0.9"
            />
            <line
              x1="10"
              y1="44"
              x2={category === 'Suzuki Ravi' ? 76 : 108}
              y2="44"
              stroke="#FBBF24"
              strokeWidth="3"
              strokeDasharray="6 4"
            />
            <circle cx="32" cy="74" r="13" fill="#0F202D" stroke="#F8F6F0" strokeWidth="2.5" />
            <circle cx="32" cy="74" r="4" fill="#F28C28" />
            <circle
              cx={category === 'Suzuki Ravi' ? 116 : 148}
              cy="74"
              r="13"
              fill="#0F202D"
              stroke="#F8F6F0"
              strokeWidth="2.5"
            />
            <circle
              cx={category === 'Suzuki Ravi' ? 116 : 148}
              cy="74"
              r="4"
              fill="#F28C28"
            />
          </g>
          <text
            x="160"
            y="164"
            textAnchor="middle"
            fill="#F8F6F0"
            fontSize="11"
            fontWeight="600"
            letterSpacing="0.8"
          >
            {category.toUpperCase()} CARGO UNIT
          </text>
        </svg>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
      loading="lazy"
    />
  );
};

// ============================================================================
// 7. APP CONTEXT & BACKEND-READY SERVICE LAYER
// ============================================================================

interface AppContextValue {
  currentRoute: RoutePath;
  navigate: (path: RoutePath) => void;
  currentUser: AppUser | null;
  users: AppUser[];
  vehicles: Vehicle[];
  bookings: BookingRequest[];
  searchFilters: VehicleSearchFilters;
  setSearchFilters: React.Dispatch<React.SetStateAction<VehicleSearchFilters>>;
  isLoadingAction: boolean;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  confirmDialog: ConfirmDialogState | null;
  openConfirmDialog: (cfg: Omit<ConfirmDialogState, 'open'>) => void;
  closeConfirmDialog: () => void;
  prefillLoginEmail: string | null;
  setPrefillLoginEmail: React.Dispatch<React.SetStateAction<string | null>>;
  loginDemoRole: (role: UserRole | 'guest') => Promise<void>;
  loginWithCredentials: (email: string, password: string) => Promise<boolean>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<boolean>;
  registerAccount: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role: 'customer' | 'driver';
    city: string;
    licenseNumber?: string;
    cnicMasked?: string;
  }) => Promise<boolean>;
  logout: () => void;
  addVehicle: (payload: {
    title: string;
    category: VehicleCategory;
    plateNumber: string;
    city: string;
    payloadKg: number;
    dimensions: string;
    baseRatePkr: number;
    imageUrl: string;
    description: string;
  }) => Promise<boolean>;
  toggleVehicleAvailability: (vehicleId: string) => Promise<void>;
  createBooking: (payload: {
    vehicleId: string;
    pickupCity: string;
    pickupAddress: string;
    destinationCity: string;
    destinationAddress: string;
    goodsDescription: string;
    preferredDate: string;
    offeredFarePkr: number;
    instructions: string;
  }) => Promise<BookingRequest | null>;
  respondToBooking: (payload: {
    bookingId: string;
    action: 'accept' | 'decline' | 'counter';
    counterAmountPkr?: number;
    note?: string;
  }) => Promise<void>;
  updateDriverVerification: (
    driverId: string,
    status: VerificationStatus
  ) => Promise<void>;
  getDriverById: (driverId: string) => AppUser | undefined;
  getVehicleById: (vehicleId: string) => Vehicle | undefined;
}

const DEFAULT_FILTERS: VehicleSearchFilters = {
  query: '',
  city: '',
  destinationCity: '',
  category: '',
  minPayloadKg: 0,
  availableOnly: false,
  verifiedOnly: false,
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const useApp = (): AppContextValue => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [currentRoute, setCurrentRoute] = useState<RoutePath>('/');
  const [users, setUsers] = useState<AppUser[]>(() => loadStoredUsers());
  const [userPasswords, setUserPasswords] = useState<Record<string, string>>(
    () => loadStoredPasswords(loadStoredUsers())
  );
  const [vehicles, setVehicles] = useState<Vehicle[]>(INITIAL_VEHICLES);
  const [bookings, setBookings] = useState<BookingRequest[]>(INITIAL_BOOKINGS);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [prefillLoginEmail, setPrefillLoginEmail] = useState<string | null>(
    null
  );
  const [searchFilters, setSearchFilters] =
    useState<VehicleSearchFilters>(DEFAULT_FILTERS);
  const [isLoadingAction, setIsLoadingAction] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmDialog, setConfirmDialog] =
    useState<ConfirmDialogState | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
    } catch {
      // Ignore storage quota errors
    }
  }, [users]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PASSWORDS_KEY, JSON.stringify(userPasswords));
    } catch {
      // Ignore storage quota errors
    }
  }, [userPasswords]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const navigate = useCallback((path: RoutePath) => {
    setCurrentRoute(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openConfirmDialog = useCallback(
    (cfg: Omit<ConfirmDialogState, 'open'>) => {
      setConfirmDialog({ ...cfg, open: true });
    },
    []
  );

  const closeConfirmDialog = useCallback(() => {
    setConfirmDialog(null);
  }, []);

  const getDriverById = useCallback(
    (driverId: string) => users.find((u) => u.id === driverId),
    [users]
  );

  const getVehicleById = useCallback(
    (vehicleId: string) => vehicles.find((v) => v.id === vehicleId),
    [vehicles]
  );

  const loginDemoRole = useCallback(
    async (role: UserRole | 'guest') => {
      setIsLoadingAction(true);
      await sleep(SERVICE_CONFIG.SIMULATED_LATENCY_MS);
      setIsLoadingAction(false);

      if (role === 'guest') {
        setCurrentUser(null);
        navigate('/');
        pushToast({
          type: 'info',
          title: 'Switched to Public Visitor View',
          description: 'Browsing marketplace as an unauthenticated visitor.',
        });
        return;
      }

      const targetEmail =
        role === 'customer'
          ? 'customer@trukly.pk'
          : role === 'driver'
          ? 'driver@trukly.pk'
          : 'admin@trucly.pk';

      const found = users.find((u) => u.email === targetEmail) || null;
      if (
        found &&
        userPasswords[found.id] &&
        userPasswords[found.id] !== DEFAULT_STARTER_PASSWORD
      ) {
        setPrefillLoginEmail(found.email);
        navigate('/login');
        pushToast({
          type: 'info',
          title: 'Private Password Required',
          description: `Password was customized for ${found.email}. Please sign in with your private password.`,
        });
        return;
      }

      setCurrentUser(found);
      if (role === 'customer') navigate('/customer/dashboard');
      if (role === 'driver') navigate('/driver/dashboard');
      if (role === 'admin') navigate('/admin/dashboard');

      pushToast({
        type: 'success',
        title: `Signed in as ${role.charAt(0).toUpperCase() + role.slice(1)}`,
        description: found ? `Welcome back, ${found.name}` : undefined,
      });
    },
    [users, userPasswords, navigate, pushToast]
  );

  const loginWithCredentials = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setIsLoadingAction(true);
      await sleep(SERVICE_CONFIG.SIMULATED_LATENCY_MS);
      setIsLoadingAction(false);

      const normalized = email.trim().toLowerCase();
      const matched = users.find((u) => u.email.toLowerCase() === normalized);
      if (!matched) {
        pushToast({
          type: 'error',
          title: 'Account not found',
          description:
            'Try customer@trukly.pk, driver@trukly.pk, or register a new account.',
        });
        return false;
      }

      const expectedPassword =
        userPasswords[matched.id] ?? DEFAULT_STARTER_PASSWORD;
      if (password !== expectedPassword) {
        pushToast({
          type: 'error',
          title: 'Incorrect Password',
          description:
            'The password you entered does not match this account.',
        });
        return false;
      }

      setCurrentUser(matched);
      if (matched.role === 'customer') navigate('/customer/dashboard');
      if (matched.role === 'driver') navigate('/driver/dashboard');
      if (matched.role === 'admin') navigate('/admin/dashboard');

      pushToast({
        type: 'success',
        title: 'Signed in successfully',
        description: `Welcome back, ${matched.name}`,
      });
      return true;
    },
    [users, userPasswords, navigate, pushToast]
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<boolean> => {
      if (!currentUser) return false;
      setIsLoadingAction(true);
      await sleep(SERVICE_CONFIG.SIMULATED_LATENCY_MS);
      setIsLoadingAction(false);

      const expectedPassword =
        userPasswords[currentUser.id] ?? DEFAULT_STARTER_PASSWORD;
      if (currentPassword !== expectedPassword) {
        pushToast({
          type: 'error',
          title: 'Current password is incorrect',
          description: 'Please enter your current password accurately.',
        });
        return false;
      }

      if (newPassword.trim().length < 6) {
        pushToast({
          type: 'error',
          title: 'Password too short',
          description: 'New password must be at least 6 characters.',
        });
        return false;
      }

      setUserPasswords((prev) => ({
        ...prev,
        [currentUser.id]: newPassword,
      }));

      pushToast({
        type: 'success',
        title: 'Password Updated Successfully',
        description:
          'Your private password is active. 1-click preview bypass is now locked for this account.',
      });
      return true;
    },
    [currentUser, userPasswords, pushToast]
  );

  const registerAccount = useCallback(
    async (payload: {
      name: string;
      email: string;
      phone: string;
      password: string;
      role: 'customer' | 'driver';
      city: string;
      licenseNumber?: string;
      cnicMasked?: string;
    }): Promise<boolean> => {
      setIsLoadingAction(true);
      await sleep(SERVICE_CONFIG.SIMULATED_LATENCY_MS);
      setIsLoadingAction(false);

      const exists = users.some(
        (u) => u.email.toLowerCase() === payload.email.trim().toLowerCase()
      );
      if (exists) {
        pushToast({
          type: 'error',
          title: 'Email already registered',
          description: 'Please sign in or use a different email address.',
        });
        return false;
      }

      const newUser: AppUser = {
        id: `usr-${Date.now()}`,
        name: payload.name.trim(),
        email: payload.email.trim(),
        phone: payload.phone.trim(),
        role: payload.role,
        city: payload.city,
        verificationStatus: payload.role === 'driver' ? 'pending' : 'verified',
        licenseNumber: payload.licenseNumber?.trim(),
        cnicMasked: payload.cnicMasked?.trim(),
        joinedAt: new Date().toISOString().slice(0, 10),
        rating: payload.role === 'driver' ? 5.0 : undefined,
        completedTrips: payload.role === 'driver' ? 0 : undefined,
      };

      setUsers((prev) => [newUser, ...prev]);
      setUserPasswords((prev) => ({ ...prev, [newUser.id]: payload.password }));
      setCurrentUser(newUser);
      navigate(
        payload.role === 'driver' ? '/driver/dashboard' : '/customer/dashboard'
      );
      pushToast({
        type: 'success',
        title:
          payload.role === 'driver'
            ? 'Driver Partner Account Created'
            : 'Customer Account Created',
        description:
          payload.role === 'driver'
            ? 'Your profile is queued for manual admin verification.'
            : 'You can now book cargo vehicles across Pakistan.',
      });
      return true;
    },
    [users, navigate, pushToast]
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
    navigate('/');
    pushToast({
      type: 'info',
      title: 'Signed out',
      description: 'You have safely exited your Trukly portal.',
    });
  }, [navigate, pushToast]);

  const addVehicle = useCallback(
    async (payload: {
      title: string;
      category: VehicleCategory;
      plateNumber: string;
      city: string;
      payloadKg: number;
      dimensions: string;
      baseRatePkr: number;
      imageUrl: string;
      description: string;
    }): Promise<boolean> => {
      if (!currentUser || currentUser.role !== 'driver') {
        pushToast({
          type: 'error',
          title: 'Driver account required',
          description: 'Switch to a driver account to list a vehicle.',
        });
        return false;
      }

      setIsLoadingAction(true);
      await sleep(SERVICE_CONFIG.SIMULATED_LATENCY_MS);
      setIsLoadingAction(false);

      const newVehicle: Vehicle = {
        id: `veh-${Date.now()}`,
        driverId: currentUser.id,
        title: payload.title.trim(),
        category: payload.category,
        plateNumber: payload.plateNumber.trim().toUpperCase(),
        city: payload.city,
        payloadKg: Number(payload.payloadKg),
        dimensions: payload.dimensions.trim(),
        baseRatePkr: Number(payload.baseRatePkr),
        rateLabel: `${formatPkr(payload.baseRatePkr)} est. base rate`,
        available: true,
        imageUrl:
          payload.imageUrl || CATEGORY_IMAGE_PRESETS[payload.category],
        description: payload.description.trim(),
        isDemoSample: false,
        createdAt: new Date().toISOString().slice(0, 10),
      };

      setVehicles((prev) => [newVehicle, ...prev]);
      pushToast({
        type: 'success',
        title: 'Vehicle Published to Marketplace',
        description: `${newVehicle.title} (${newVehicle.plateNumber}) is now live.`,
      });
      return true;
    },
    [currentUser, pushToast]
  );

  const toggleVehicleAvailability = useCallback(
    async (vehicleId: string) => {
      setIsLoadingAction(true);
      await sleep(160);
      setIsLoadingAction(false);

      setVehicles((prev) =>
        prev.map((v) =>
          v.id === vehicleId ? { ...v, available: !v.available } : v
        )
      );
      pushToast({
        type: 'info',
        title: 'Availability Updated',
        description: 'Marketplace listing status updated in real time.',
      });
    },
    [pushToast]
  );

  const createBooking = useCallback(
    async (payload: {
      vehicleId: string;
      pickupCity: string;
      pickupAddress: string;
      destinationCity: string;
      destinationAddress: string;
      goodsDescription: string;
      preferredDate: string;
      offeredFarePkr: number;
      instructions: string;
    }): Promise<BookingRequest | null> => {
      if (!currentUser) {
        pushToast({
          type: 'error',
          title: 'Sign in required',
          description: 'Please sign in as a customer to send a booking request.',
        });
        navigate('/login');
        return null;
      }

      const vehicle = vehicles.find((v) => v.id === payload.vehicleId);
      if (!vehicle) return null;

      setIsLoadingAction(true);
      await sleep(SERVICE_CONFIG.SIMULATED_LATENCY_MS);
      setIsLoadingAction(false);

      const nowStr = new Date().toLocaleString('en-PK', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });

      const newBooking: BookingRequest = {
        id: `bk-${Math.floor(200 + Math.random() * 799)}`,
        vehicleId: vehicle.id,
        customerId: currentUser.id,
        driverId: vehicle.driverId,
        pickupCity: payload.pickupCity,
        pickupAddress: payload.pickupAddress.trim(),
        destinationCity: payload.destinationCity,
        destinationAddress: payload.destinationAddress.trim(),
        goodsDescription: payload.goodsDescription.trim(),
        preferredDate: payload.preferredDate,
        instructions: payload.instructions.trim(),
        currentFarePkr: Number(payload.offeredFarePkr),
        status: 'pending',
        negotiationHistory: [
          {
            id: `neg-${Date.now()}`,
            actorRole: 'customer',
            actorName: currentUser.name,
            amountPkr: Number(payload.offeredFarePkr),
            note: payload.instructions.trim() || 'Initial booking fare offer.',
            timestamp: nowStr,
          },
        ],
        createdAt: new Date().toISOString().slice(0, 10),
      };

      setBookings((prev) => [newBooking, ...prev]);
      pushToast({
        type: 'success',
        title: 'Booking Request Dispatched',
        description: `Offer of ${formatPkr(newBooking.currentFarePkr)} sent to driver.`,
      });
      return newBooking;
    },
    [currentUser, vehicles, navigate, pushToast]
  );

  const respondToBooking = useCallback(
    async (payload: {
      bookingId: string;
      action: 'accept' | 'decline' | 'counter';
      counterAmountPkr?: number;
      note?: string;
    }) => {
      if (!currentUser) return;
      setIsLoadingAction(true);
      await sleep(SERVICE_CONFIG.SIMULATED_LATENCY_MS);
      setIsLoadingAction(false);

      const actorRole: 'customer' | 'driver' =
        currentUser.role === 'driver' ? 'driver' : 'customer';

      const nowStr = new Date().toLocaleString('en-PK', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });

      setBookings((prev) =>
        prev.map((bk) => {
          if (bk.id !== payload.bookingId) return bk;

          if (payload.action === 'accept') {
            return {
              ...bk,
              status: 'confirmed',
              negotiationHistory: [
                ...bk.negotiationHistory,
                {
                  id: `neg-${Date.now()}`,
                  actorRole,
                  actorName: currentUser.name,
                  amountPkr: bk.currentFarePkr,
                  note:
                    payload.note ||
                    `Fare of ${formatPkr(bk.currentFarePkr)} accepted. Booking confirmed.`,
                  timestamp: nowStr,
                },
              ],
            };
          }

          if (payload.action === 'decline') {
            return {
              ...bk,
              status: 'declined',
              negotiationHistory: [
                ...bk.negotiationHistory,
                {
                  id: `neg-${Date.now()}`,
                  actorRole,
                  actorName: currentUser.name,
                  amountPkr: bk.currentFarePkr,
                  note: payload.note || 'Booking request declined.',
                  timestamp: nowStr,
                },
              ],
            };
          }

          const newAmount = Number(payload.counterAmountPkr || bk.currentFarePkr);
          return {
            ...bk,
            currentFarePkr: newAmount,
            status:
              actorRole === 'driver'
                ? 'countered_by_driver'
                : 'countered_by_customer',
            negotiationHistory: [
              ...bk.negotiationHistory,
              {
                id: `neg-${Date.now()}`,
                actorRole,
                actorName: currentUser.name,
                amountPkr: newAmount,
                note:
                  payload.note?.trim() ||
                  `Proposed counter fare of ${formatPkr(newAmount)}.`,
                timestamp: nowStr,
              },
            ],
          };
        })
      );

      pushToast({
        type: payload.action === 'decline' ? 'info' : 'success',
        title:
          payload.action === 'accept'
            ? 'Booking Confirmed!'
            : payload.action === 'decline'
            ? 'Booking Declined'
            : 'Counter Offer Sent',
        description:
          payload.action === 'counter' && payload.counterAmountPkr
            ? `Updated fare proposal: ${formatPkr(payload.counterAmountPkr)}`
            : undefined,
      });
    },
    [currentUser, pushToast]
  );

  const updateDriverVerification = useCallback(
    async (driverId: string, status: VerificationStatus) => {
      setIsLoadingAction(true);
      await sleep(SERVICE_CONFIG.SIMULATED_LATENCY_MS);
      setIsLoadingAction(false);

      setUsers((prev) =>
        prev.map((u) =>
          u.id === driverId ? { ...u, verificationStatus: status } : u
        )
      );

      if (currentUser?.id === driverId) {
        setCurrentUser((prev) =>
          prev ? { ...prev, verificationStatus: status } : prev
        );
      }

      pushToast({
        type: status === 'verified' ? 'success' : 'info',
        title:
          status === 'verified'
            ? 'Driver Manually Verified'
            : 'Driver Verification Revoked',
        description:
          'Badge updated across driver profile and all listed marketplace vehicles.',
      });
    },
    [currentUser, pushToast]
  );

  return (
    <AppContext.Provider
      value={{
        currentRoute,
        navigate,
        currentUser,
        users,
        vehicles,
        bookings,
        searchFilters,
        setSearchFilters,
        isLoadingAction,
        toasts,
        dismissToast,
        pushToast,
        confirmDialog,
        openConfirmDialog,
        closeConfirmDialog,
        loginDemoRole,
        loginWithCredentials,
        changePassword,
        prefillLoginEmail,
        setPrefillLoginEmail,
        registerAccount,
        logout,
        addVehicle,
        toggleVehicleAvailability,
        createBooking,
        respondToBooking,
        updateDriverVerification,
        getDriverById,
        getVehicleById,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

// ============================================================================
// 8. SHARED UI ELEMENTS (BADGES, TOASTS, CONFIRM MODAL, VEHICLE CARD)
// ============================================================================

const DemoSampleBadge: React.FC<{ light?: boolean }> = ({ light = false }) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border whitespace-nowrap ${
      light
        ? 'bg-white/10 text-amber-200 border-white/20'
        : 'bg-amber-50/95 text-amber-900 border-amber-200'
    }`}
  >
    <Info className="w-3 h-3 shrink-0" />
    Demo Sample Data
  </span>
);

const VerifiedDriverBadge: React.FC<{
  status: VerificationStatus;
  compact?: boolean;
}> = ({ status, compact = false }) => {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-[#26845B] border border-emerald-200 whitespace-nowrap">
        <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
        {compact ? 'Verified' : 'Verified Driver'}
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        {compact ? 'Pending Review' : 'Verification Pending'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap">
      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
      Unverified
    </span>
  );
};

const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl bg-[#FAF6EC] border border-[#D8CEB8] shadow-xl"
        >
          {t.type === 'success' && (
            <CheckCircle2 className="w-5 h-5 text-[#26845B] shrink-0 mt-0.5" />
          )}
          {t.type === 'error' && (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          )}
          {t.type === 'info' && (
            <Info className="w-5 h-5 text-[#F28C28] shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#142B3B]">{t.title}</p>
            {t.description && (
              <p className="text-xs text-[#5C6B7A] mt-0.5">{t.description}</p>
            )}
          </div>
          <button
            onClick={() => dismissToast(t.id)}
            className="text-slate-400 hover:text-[#142B3B] p-0.5 focus-visible:outline-2 focus-visible:outline-[#F28C28]"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

const GlobalConfirmModal: React.FC = () => {
  const { confirmDialog, closeConfirmDialog } = useApp();
  if (!confirmDialog || !confirmDialog.open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#142B3B]/65 backdrop-blur-xs">
      <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] shadow-2xl max-w-md w-full p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-heading text-lg font-bold text-[#142B3B]">
            {confirmDialog.title}
          </h3>
          <button
            onClick={closeConfirmDialog}
            aria-label="Close confirmation dialog"
            className="text-slate-500 hover:text-[#142B3B]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-sm text-[#5C6B7A] mt-2 leading-relaxed">
          {confirmDialog.message}
        </p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            onClick={closeConfirmDialog}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-[#142B3B] bg-[#E5DBC5] hover:bg-[#d8cbb0] transition"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              confirmDialog.onConfirm();
              closeConfirmDialog();
            }}
            className={`px-4 py-2 rounded-xl text-sm font-semibold text-white transition ${
              confirmDialog.variant === 'danger'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-[#F28C28] hover:bg-[#dc7a18]'
            }`}
          >
            {confirmDialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

const VehicleCard: React.FC<{ vehicle: Vehicle }> = ({ vehicle }) => {
  const { getDriverById, navigate } = useApp();
  const driver = getDriverById(vehicle.driverId);

  return (
    <div className="group bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] shadow-sm hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col">
      <div className="relative h-48 overflow-hidden bg-[#142B3B]">
        <SafeVehicleImage
          src={vehicle.imageUrl}
          alt={vehicle.title}
          category={vehicle.category}
          className="w-full h-full group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold shadow-sm ${
              vehicle.available
                ? 'bg-[#26845B] text-white'
                : 'bg-slate-800/90 text-slate-200'
            }`}
          >
            {vehicle.available ? 'Available Now' : 'Marked Busy'}
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#142B3B]/90 text-[#FAF6EC]">
            {vehicle.category}
          </span>
        </div>
        {vehicle.isDemoSample && (
          <div className="absolute bottom-2.5 right-2.5">
            <DemoSampleBadge />
          </div>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-heading font-bold text-[#142B3B] text-base leading-snug">
          {vehicle.title}
        </h3>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#5C6B7A] tabular-nums">
          <span className="inline-flex items-center gap-1 font-medium text-[#142B3B]">
            <MapPin className="w-3.5 h-3.5 text-[#F28C28]" />
            {vehicle.city}
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Hash className="w-3.5 h-3.5 text-[#0D9488]" />
            {vehicle.plateNumber}
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Scale className="w-3.5 h-3.5 text-[#26845B]" />
            {vehicle.payloadKg.toLocaleString()} kg
          </span>
        </div>

        <div className="mt-3 pt-3 border-t border-[#E5DEC9] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-[#5C6B7A] truncate">
              Driver:{' '}
              <span className="font-semibold text-[#142B3B]">
                {driver?.name || 'Partner Driver'}
              </span>
            </p>
            <div className="mt-1">
              <VerifiedDriverBadge
                status={driver?.verificationStatus || 'pending'}
                compact
              />
            </div>
          </div>
          <div className="text-right shrink-0 tabular-nums">
            <p className="text-[11px] text-[#5C6B7A]">Est. Base</p>
            <p className="font-heading font-bold text-[#142B3B] text-sm">
              {formatPkr(vehicle.baseRatePkr)}
            </p>
          </div>
        </div>

        <button
          onClick={() => navigate(`/vehicles/${vehicle.id}`)}
          className="mt-4 w-full py-2.5 px-4 rounded-xl bg-[#142B3B] hover:bg-[#F28C28] text-[#FAF6EC] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          View Details & Offer Fare
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

const ChangePasswordCard: React.FC = () => {
  const { currentUser, changePassword, isLoadingAction } = useApp();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    if (!currentPassword) {
      setLocalError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      setLocalError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setLocalError('New password and confirmation do not match.');
      return;
    }

    const ok = await changePassword(currentPassword, newPassword);
    if (ok) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  return (
    <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#142B3B] text-[#FBBF24] flex items-center justify-center shrink-0">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-base text-[#142B3B]">
              Private Access & Password Security
            </h3>
            <p className="text-xs text-[#5C6B7A]">
              Update the password for <strong className="text-[#142B3B]">{currentUser?.email}</strong> to keep this {currentUser?.role} portal private.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowPasswords((v) => !v)}
          className="text-xs font-semibold text-[#5C6B7A] hover:text-[#142B3B] inline-flex items-center gap-1"
        >
          {showPasswords ? (
            <>
              <EyeOff className="w-3.5 h-3.5" /> Hide
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5" /> Show
            </>
          )}
        </button>
      </div>

      {localError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{localError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[#142B3B] mb-1">
            Current Password
          </label>
          <input
            type={showPasswords ? 'text' : 'password'}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Enter current password"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#142B3B] mb-1">
            New Password
          </label>
          <input
            type={showPasswords ? 'text' : 'password'}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Min 6 characters"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#142B3B] mb-1">
            Confirm New Password
          </label>
          <input
            type={showPasswords ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
          />
        </div>
        <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-[11px] text-[#5C6B7A]">
            Once updated, 1-click quick role switching will require your private password.
          </p>
          <button
            type="submit"
            disabled={isLoadingAction}
            className="px-5 py-2.5 rounded-xl bg-[#142B3B] hover:bg-[#F28C28] text-white text-xs sm:text-sm font-semibold transition disabled:opacity-60 whitespace-nowrap"
          >
            {isLoadingAction ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
};

// ============================================================================
// 9. TOP HACKATHON QUICK ROLE SWITCHER & MAIN NAVBAR
// ============================================================================

const TopNavigation: React.FC = () => {
  const { currentUser, currentRoute, navigate, loginDemoRole, logout } =
    useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const portalRoute: RoutePath =
    currentUser?.role === 'driver'
      ? '/driver/dashboard'
      : currentUser?.role === 'admin'
      ? '/admin/dashboard'
      : '/customer/dashboard';

  const scrollToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (currentRoute !== '/') {
      navigate('/');
      setTimeout(() => {
        document
          .getElementById(sectionId)
          ?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      document
        .getElementById(sectionId)
        ?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF6EC]/95 backdrop-blur border-b border-[#D8CEB8]">
      {/* Hackathon Preview Quick Role Switcher Bar */}
      <div className="bg-[#142B3B] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F28C28] text-white font-bold tracking-wide text-[10px] uppercase whitespace-nowrap">
              <Sparkles className="w-3 h-3" />
              Hackathon Preview
            </span>
            <span className="text-slate-300 hidden sm:inline">
              Quick Role Switcher (Instant 1-Click Portal Access):
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'customer', label: 'Customer' },
                { key: 'driver', label: 'Driver' },
                { key: 'admin', label: 'Admin' },
              ] as const
            ).map((item) => {
              const active = currentUser?.role === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => loginDemoRole(item.key)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition whitespace-nowrap ${
                    active
                      ? 'bg-[#F28C28] text-white'
                      : 'bg-white/10 hover:bg-white/20 text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            {currentUser && (
              <button
                onClick={() => loginDemoRole('guest')}
                className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/15 text-slate-300 font-medium transition whitespace-nowrap"
              >
                Public View
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          onClick={() => {
            setMobileMenuOpen(false);
            navigate('/');
          }}
          className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F28C28] rounded-lg shrink-0"
        >
          <TruklyLogo compact />
        </button>

        {/* Desktop Links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold text-[#142B3B]">
          <button
            onClick={() => navigate('/')}
            className={`hover:text-[#F28C28] transition whitespace-nowrap ${
              currentRoute === '/' ? 'text-[#F28C28]' : ''
            }`}
          >
            Home
          </button>
          <button
            onClick={() => navigate('/vehicles')}
            className={`hover:text-[#F28C28] transition whitespace-nowrap ${
              currentRoute.startsWith('/vehicles') ? 'text-[#F28C28]' : ''
            }`}
          >
            Find a Vehicle
          </button>
          <button
            onClick={() => navigate('/register-driver')}
            className={`hover:text-[#F28C28] transition whitespace-nowrap ${
              currentRoute === '/register-driver' ? 'text-[#F28C28]' : ''
            }`}
          >
            Become a Driver
          </button>
          <button
            onClick={() => scrollToSection('how-it-works')}
            className="hover:text-[#F28C28] transition whitespace-nowrap"
          >
            How It Works
          </button>
          <button
            onClick={() => scrollToSection('why-trukly')}
            className="hover:text-[#F28C28] transition whitespace-nowrap"
          >
            About
          </button>
        </nav>

        {/* Right Actions */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {currentUser ? (
            <>
              <button
                onClick={() => navigate(portalRoute)}
                className="px-4 py-2 rounded-xl bg-[#142B3B] hover:bg-[#1e3d54] text-[#FAF6EC] text-sm font-semibold inline-flex items-center gap-2 transition whitespace-nowrap"
              >
                <LayoutDashboard className="w-4 h-4 text-[#F28C28]" />
                {currentUser.role === 'admin'
                  ? 'Admin Console'
                  : currentUser.role === 'driver'
                  ? 'Driver Portal'
                  : 'Customer Portal'}
              </button>
              <button
                onClick={logout}
                className="px-3.5 py-2 rounded-xl border border-[#D8CEB8] hover:bg-[#E5DBC5] text-[#142B3B] text-sm font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => navigate('/login')}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-[#142B3B] hover:bg-[#E5DBC5] transition whitespace-nowrap"
              >
                Login
              </button>
              <button
                onClick={() => navigate('/register')}
                className="px-4 py-2 rounded-xl bg-[#F28C28] hover:bg-[#dc7a18] text-white text-sm font-semibold shadow-sm transition whitespace-nowrap"
              >
                Get Started
              </button>
            </>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="lg:hidden p-2 rounded-xl border border-[#D8CEB8] text-[#142B3B]"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? (
            <X className="w-5 h-5" />
          ) : (
            <Menu className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#D8CEB8] bg-[#FAF6EC] px-4 py-4 space-y-2">
          {[
            { label: 'Home', action: () => navigate('/') },
            { label: 'Find a Vehicle', action: () => navigate('/vehicles') },
            {
              label: 'Become a Driver',
              action: () => navigate('/register-driver'),
            },
            {
              label: 'How It Works',
              action: () => scrollToSection('how-it-works'),
            },
            { label: 'About', action: () => scrollToSection('why-trukly') },
          ].map((item) => (
            <button
              key={item.label}
              onClick={() => {
                setMobileMenuOpen(false);
                item.action();
              }}
              className="block w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-[#142B3B] hover:bg-[#E5DBC5]"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-[#D8CEB8] flex gap-2">
            {currentUser ? (
              <>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate(portalRoute);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-[#142B3B] text-white text-sm font-semibold"
                >
                  Open Portal
                </button>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#D8CEB8] text-sm font-semibold"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/login');
                  }}
                  className="flex-1 py-2.5 rounded-xl border border-[#D8CEB8] text-sm font-semibold"
                >
                  Login
                </button>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/register');
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-[#F28C28] text-white text-sm font-semibold"
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

// ============================================================================
// 10. LANDING PAGE (/)
// ============================================================================

const LandingPage: React.FC = () => {
  const { vehicles, setSearchFilters, navigate } = useApp();
  const [pickupCity, setPickupCity] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [vehicleType, setVehicleType] = useState('');

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFilters({
      query: '',
      city: pickupCity,
      destinationCity,
      category: vehicleType,
      minPayloadKg: 0,
      availableOnly: false,
      verifiedOnly: false,
    });
    navigate('/vehicles');
  };

  const featuredPopular = useMemo(() => vehicles.slice(0, 4), [vehicles]);

  return (
    <div>
      {/* Hero Section with Vibrant Digital Pakistani Truck Art Backdrop */}
      <section className="relative bg-[#142B3B] text-white overflow-hidden">
        <PakistaniTruckArtBackdrop variant="hero" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0D9488]/30 border border-[#FBBF24]/50 text-xs font-semibold text-amber-200 mb-5">
                <Truck className="w-3.5 h-3.5 text-[#F28C28]" />
                Digitizing Pakistan’s Traditional Transport Adda
              </div>

              <h1 className="font-heading text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.1]">
                Move Your Goods.{' '}
                <span className="text-[#F28C28]">Without the Hassle.</span>
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-100 max-w-2xl leading-relaxed">
                Find trusted cargo vehicles near you — from Suzuki Ravi and
                Hyundai Shehzore to full-size Mazda trucks. Connect directly
                with drivers, negotiate transparent fares, and get your goods
                moving with Trukly.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  onClick={() => navigate('/vehicles')}
                  className="px-6 py-3.5 rounded-xl bg-[#F28C28] hover:bg-[#dc7a18] text-white font-semibold text-sm sm:text-base shadow-lg shadow-[#F28C28]/25 inline-flex items-center gap-2 transition whitespace-nowrap"
                >
                  Find a Vehicle
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate('/register-driver')}
                  className="px-6 py-3.5 rounded-xl bg-[#0D9488]/30 hover:bg-[#0D9488]/45 border border-[#FBBF24]/40 text-amber-100 font-semibold text-sm sm:text-base inline-flex items-center gap-2 transition whitespace-nowrap"
                >
                  Become a Driver
                </button>
              </div>
            </div>

            {/* Featured Fleet Preview Card */}
            <div className="lg:col-span-5">
              <div className="bg-[#FAF6EC]/95 backdrop-blur rounded-2xl border-2 border-[#FBBF24]/60 p-5 text-[#142B3B] shadow-2xl">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#C8640A]">
                    Featured Fleet Ready Now
                  </span>
                  <DemoSampleBadge />
                </div>
                <div className="rounded-xl overflow-hidden h-48 bg-[#142B3B] relative">
                  <SafeVehicleImage
                    src={CATEGORY_IMAGE_PRESETS.Mazda}
                    alt="Mazda T3500 Long-Body"
                    category="Mazda"
                    className="w-full h-full"
                  />
                  <div className="absolute bottom-2.5 left-2.5 bg-[#142B3B]/92 text-[#FAF6EC] px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-[#FBBF24]/40">
                    <BadgeCheck className="w-3.5 h-3.5 text-[#26845B]" />
                    Admin-Verified Owner-Operators
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-heading font-bold text-base">
                      Mazda T3500 · Shehzore · Ravi
                    </h3>
                    <p className="text-xs text-[#5C6B7A] mt-0.5">
                      Direct driver contact · Zero adda broker fee
                    </p>
                  </div>
                  <button
                    onClick={() => navigate('/vehicles')}
                    className="px-3.5 py-2 rounded-xl bg-[#142B3B] text-[#FAF6EC] text-xs font-semibold hover:bg-[#F28C28] transition whitespace-nowrap shrink-0"
                  >
                    Browse All
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Compact Search Panel */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-10 bg-[#FAF6EC] rounded-2xl p-4 sm:p-5 shadow-2xl border-2 border-[#FBBF24]/45 text-[#142B3B]"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end">
              <div>
                <label className="block text-xs font-semibold text-[#5C6B7A] mb-1.5">
                  Pickup City
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[#F28C28] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={pickupCity}
                    onChange={(e) => setPickupCity(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#D8CEB8] bg-[#EFE8D8] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                  >
                    <option value="">All Cities</option>
                    {PAKISTANI_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C6B7A] mb-1.5">
                  Destination City
                </label>
                <div className="relative">
                  <Navigation className="w-4 h-4 text-[#26845B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={destinationCity}
                    onChange={(e) => setDestinationCity(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#D8CEB8] bg-[#EFE8D8] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                  >
                    <option value="">Any Destination</option>
                    {PAKISTANI_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C6B7A] mb-1.5">
                  Vehicle Type
                </label>
                <div className="relative">
                  <Truck className="w-4 h-4 text-[#0D9488] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#D8CEB8] bg-[#EFE8D8] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                  >
                    <option value="">All Cargo Vehicles</option>
                    {VEHICLE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-5 rounded-xl bg-[#F28C28] hover:bg-[#dc7a18] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition h-[42px] whitespace-nowrap"
              >
                <Search className="w-4 h-4" />
                Search Vehicles
              </button>
            </div>
          </form>
        </div>

        <TruckArtBorderStrip />
      </section>

      {/* How Trukly Works */}
      <section
        id="how-it-works"
        className="py-16 lg:py-20 max-w-7xl mx-auto px-4 sm:px-6"
      >
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-widest text-[#C8640A]">
            Simple 3-Step Dispatch
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#142B3B] mt-2">
            How Trukly Works
          </h2>
          <p className="text-[#5C6B7A] mt-3 text-sm sm:text-base">
            Built for traders, factory dispatchers, and households moving across
            Pakistan without middleman delays.
          </p>
        </div>

        <div className="mt-12 grid md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              icon: Search,
              accentBg: 'bg-[#F28C28]/15 text-[#C8640A] border-[#F28C28]/30',
              title: 'Search & Compare',
              desc: 'Filter available Suzuki Ravi, Shehzore, and Mazda trucks by city, payload capacity (kg), and driver verification status.',
            },
            {
              step: '02',
              icon: ArrowLeftRight,
              accentBg: 'bg-[#0D9488]/15 text-[#0F766E] border-[#0D9488]/30',
              title: 'Send Request & Offer Fare',
              desc: 'Describe your goods, pick a loading date, and propose your fair PKR fare directly to the vehicle owner-operator.',
            },
            {
              step: '03',
              icon: Phone,
              accentBg: 'bg-[#26845B]/15 text-[#26845B] border-[#26845B]/30',
              title: 'Coordinate Directly & Ship',
              desc: 'Accept counter-offers transparently, unlock direct +92 driver contact details, and move your cargo stress-free.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="bg-[#FAF6EC] rounded-2xl p-6 border border-[#D8CEB8] shadow-sm relative"
              >
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center ${item.accentBg}`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="font-heading text-3xl font-extrabold text-[#D5C9B0] tabular-nums">
                    {item.step}
                  </span>
                </div>
                <h3 className="font-heading text-lg font-bold text-[#142B3B]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#5C6B7A] mt-2 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Popular Cargo Vehicles */}
      <section className="py-14 bg-[#E3D8C0] border-y border-[#CFC2A6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-bold uppercase tracking-widest text-[#C8640A]">
                  Popular Fleet
                </span>
                <DemoSampleBadge />
              </div>
              <h2 className="font-heading text-3xl font-extrabold text-[#142B3B] mt-1">
                Popular Cargo Vehicles
              </h2>
            </div>
            <button
              onClick={() => navigate('/vehicles')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#142B3B] hover:text-[#C8640A] transition whitespace-nowrap"
            >
              Explore Full Marketplace
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredPopular.map((v) => (
              <VehicleCard key={v.id} vehicle={v} />
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Trukly */}
      <section
        id="why-trukly"
        className="py-16 lg:py-20 max-w-7xl mx-auto px-4 sm:px-6"
      >
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-widest text-[#26845B]">
            Built for Pakistani Logistics
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-[#142B3B] mt-2">
            Why Choose Trukly
          </h2>
        </div>

        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: Banknote,
              iconColor: 'bg-[#F28C28] text-white',
              title: 'Zero Adda Commission',
              desc: 'Negotiate straight with owner-operators and keep traditional broker commissions out of your shipping budget.',
            },
            {
              icon: Phone,
              iconColor: 'bg-[#0D9488] text-white',
              title: 'Direct Driver Communication',
              desc: 'Reveal verified +92 driver phone numbers to coordinate exact loading gates, tirpal needs, and timing.',
            },
            {
              icon: MessageSquare,
              iconColor: 'bg-[#E14D43] text-white',
              title: 'Flexible Fare Negotiation',
              desc: 'Send PKR offers and review counter-offers with a clear timestamped negotiation trail before confirming.',
            },
            {
              icon: ShieldCheck,
              iconColor: 'bg-[#26845B] text-white',
              title: 'Admin-Verified Profiles',
              desc: 'Drivers submit LTV/HTV license numbers and CNIC references for manual operations review before earning badges.',
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="bg-[#142B3B] text-[#FAF6EC] rounded-2xl p-6 border border-[#FBBF24]/25 shadow-md"
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${pillar.iconColor}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-heading font-bold text-base text-[#FAF6EC]">
                  {pillar.title}
                </h3>
                <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                  {pillar.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Become a Driver CTA Banner (Accented with Truck Art) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="relative rounded-2xl overflow-hidden bg-[#142B3B] text-white shadow-xl border-2 border-[#FBBF24]/40">
          <TruckArtBorderStrip />
          <PakistaniTruckArtBackdrop variant="banner" />
          <div className="relative z-10 p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#26845B]/45 border border-[#FBBF24]/50 text-amber-100 text-xs font-semibold">
                <BadgeCheck className="w-3.5 h-3.5 text-[#FBBF24]" />
                For Cargo Vehicle Owners & Drivers
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold mt-3">
                Own a Suzuki Ravi, Shehzore, or Mazda Truck?
              </h2>
              <p className="text-slate-100 text-sm sm:text-base mt-2 leading-relaxed">
                List your cargo vehicle in minutes, get direct load requests from
                verified merchants and families, and receive 100% of your
                negotiated fare without standing at crowded addas.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                onClick={() => navigate('/register-driver')}
                className="px-6 py-3.5 rounded-xl bg-[#F28C28] hover:bg-[#dc7a18] text-white font-semibold text-sm inline-flex items-center gap-2 shadow-lg transition whitespace-nowrap"
              >
                Register as Driver Partner
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <TruckArtBorderStrip />
        </div>
      </section>

      {/* Platform Statistics & Testimonials */}
      <section className="py-14 bg-[#E3D8C0] border-t border-[#CFC2A6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
            <div>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#142B3B]">
                Trusted Across Pakistan’s Trade Corridors
              </h2>
              <p className="text-sm text-[#5C6B7A] mt-1">
                Illustrative pilot metrics and early partner feedback.
              </p>
            </div>
            <DemoSampleBadge />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
            {[
              { label: 'Cities Covered', value: '9 Major Hubs', accent: 'text-[#F28C28]' },
              { label: 'Sample Pilot Trips', value: '1,240+', accent: 'text-[#FBBF24]' },
              { label: 'Adda Commission Fee', value: '0%', accent: 'text-[#34D399]' },
              { label: 'Avg. Driver Response', value: '< 15 Mins', accent: 'text-[#2DD4BF]' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="p-5 rounded-2xl bg-[#142B3B] border border-[#FBBF24]/25 shadow-sm"
              >
                <p className={`font-heading text-2xl sm:text-3xl font-extrabold tabular-nums ${stat.accent}`}>
                  {stat.value}
                </p>
                <p className="text-xs font-medium text-slate-300 mt-1">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                quote:
                  '“We dispatch textile bales from Azam Cloth Market to Faisalabad twice a week. Negotiating directly with verified Mazda owners saved us hours of adda visits.”',
                author: 'Mian Usman Khalid',
                role: 'Wholesale Textile Merchant, Lahore',
              },
              {
                quote:
                  '“Before Trukly, I waited all morning at Sabzi Mandi adda for return loads. Now customers call me with clear dates and fair PKR offers.”',
                author: 'Ustad Akram Malik',
                role: 'Mazda T3500 Owner-Operator',
              },
              {
                quote:
                  '“Shifting household furniture inside Rawalpindi was transparent. I checked the driver’s verified badge, agreed on PKR 2,600, and everything arrived safely.”',
                author: 'Sanaullah Khan',
                role: 'Household Customer, Islamabad',
              },
            ].map((item) => (
              <div
                key={item.author}
                className="p-6 rounded-2xl bg-[#FAF6EC] border border-[#D8CEB8] flex flex-col justify-between shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-1 text-[#F28C28] mb-3">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className="w-4 h-4 fill-[#F28C28]" />
                    ))}
                  </div>
                  <p className="text-sm text-[#142B3B] leading-relaxed">
                    {item.quote}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#E5DEC9]">
                  <p className="text-sm font-bold text-[#142B3B]">
                    {item.author}
                  </p>
                  <p className="text-xs text-[#5C6B7A]">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

// ============================================================================
// 11. FOOTER
// ============================================================================

const Footer: React.FC = () => {
  const { navigate, setSearchFilters } = useApp();

  const goCategory = (cat: VehicleCategory) => {
    setSearchFilters((prev) => ({ ...prev, category: cat }));
    navigate('/vehicles');
  };

  return (
    <footer className="bg-[#142B3B] text-[#FAF6EC]">
      <TruckArtBorderStrip />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <TruklyLogo dark />
          <p className="text-xs text-slate-300 mt-4 leading-relaxed">
            Pakistan’s digital freight & small-cargo marketplace connecting
            households and businesses directly with trusted owner-operators.
          </p>
        </div>

        <div>
          <h4 className="font-heading font-bold text-sm text-[#FBBF24] mb-3">
            Navigation
          </h4>
          <ul className="space-y-2 text-xs text-slate-300">
            <li>
              <button
                onClick={() => navigate('/')}
                className="hover:text-[#F28C28]"
              >
                Home
              </button>
            </li>
            <li>
              <button
                onClick={() => navigate('/vehicles')}
                className="hover:text-[#F28C28]"
              >
                Find a Vehicle
              </button>
            </li>
            <li>
              <button
                onClick={() => navigate('/register-driver')}
                className="hover:text-[#F28C28]"
              >
                Become a Driver Partner
              </button>
            </li>
            <li>
              <button
                onClick={() => navigate('/login')}
                className="hover:text-[#F28C28]"
              >
                Portal Sign In
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-heading font-bold text-sm text-[#FBBF24] mb-3">
            Vehicle Categories
          </h4>
          <ul className="space-y-2 text-xs text-slate-300">
            {VEHICLE_CATEGORIES.map((cat) => (
              <li key={cat}>
                <button
                  onClick={() => goCategory(cat)}
                  className="hover:text-[#F28C28]"
                >
                  {cat}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-heading font-bold text-sm text-[#FBBF24] mb-3">
            Trukly Helpline
          </h4>
          <ul className="space-y-2 text-xs text-slate-300">
            <li className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#F28C28] shrink-0" />
              <span>Location: UET Taxila</span>
            </li>
            <li className="text-slate-400 pt-1">
              Support Hours: Mon–Sat, 8:00 AM – 9:00 PM PKT
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            © {new Date().getFullYear()} Trukly Pakistan · UET Taxila. All rights reserved.
          </span>
          <span>The Right Ride for Every Load</span>
        </div>
      </div>
    </footer>
  );
};

// ============================================================================
// 12. AUTHENTICATION PAGE (/login, /register, /register-driver)
// ============================================================================

const AuthPage: React.FC<{
  initialTab: 'login' | 'register';
  forceDriver?: boolean;
}> = ({ initialTab, forceDriver = false }) => {
  const {
    loginWithCredentials,
    registerAccount,
    loginDemoRole,
    prefillLoginEmail,
    setPrefillLoginEmail,
    isLoadingAction,
    navigate,
  } = useApp();

  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [role, setRole] = useState<'customer' | 'driver'>(
    forceDriver ? 'driver' : 'customer'
  );
  const [showPassword, setShowPassword] = useState(false);

  const [loginEmail, setLoginEmail] = useState(
    prefillLoginEmail || 'customer@trukly.pk'
  );
  const [loginPassword, setLoginPassword] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+92 3');
  const [city, setCity] = useState<string>(PAKISTANI_CITIES[0]);
  const [password, setPassword] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [cnicMasked, setCnicMasked] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setTab(initialTab);
    if (forceDriver) setRole('driver');
  }, [initialTab, forceDriver]);

  useEffect(() => {
    if (prefillLoginEmail) {
      setTab('login');
      setLoginEmail(prefillLoginEmail);
      setLoginPassword('');
      setPrefillLoginEmail(null);
    }
  }, [prefillLoginEmail, setPrefillLoginEmail]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setErrorMsg('Please enter both email and password.');
      return;
    }
    await loginWithCredentials(loginEmail, loginPassword);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!name.trim() || !email.trim() || !phone.trim() || password.length < 6) {
      setErrorMsg(
        'Please complete all required fields (password minimum 6 characters).'
      );
      return;
    }
    if (role === 'driver' && (!licenseNumber.trim() || !cnicMasked.trim())) {
      setErrorMsg(
        'Drivers must provide an LTV/HTV License Number and masked CNIC reference for manual admin review.'
      );
      return;
    }

    await registerAccount({
      name,
      email,
      phone,
      password,
      role,
      city,
      licenseNumber: role === 'driver' ? licenseNumber : undefined,
      cnicMasked: role === 'driver' ? cnicMasked : undefined,
    });
  };

  return (
    <div className="relative min-h-[calc(100vh-140px)] bg-[#142B3B] py-12 px-4 sm:px-6 flex items-center justify-center overflow-hidden">
      <PakistaniTruckArtBackdrop variant="auth" />

      <div className="relative z-10 w-full max-w-lg bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] shadow-2xl overflow-hidden">
        <TruckArtBorderStrip />

        <div className="p-6 sm:p-8">
          <div className="flex items-center justify-between mb-6">
            <TruklyLogo compact />
            <button
              onClick={() => navigate('/')}
              className="text-xs font-semibold text-[#5C6B7A] hover:text-[#142B3B]"
            >
              Back to Home
            </button>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#E5DBC5] border border-[#D8CEB8] mb-6">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setErrorMsg('');
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition ${
                tab === 'login'
                  ? 'bg-[#142B3B] text-[#FAF6EC] shadow-sm'
                  : 'text-[#5C6B7A] hover:text-[#142B3B]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setErrorMsg('');
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition ${
                tab === 'register'
                  ? 'bg-[#142B3B] text-[#FAF6EC] shadow-sm'
                  : 'text-[#5C6B7A] hover:text-[#142B3B]'
              }`}
            >
              Create Account
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {tab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@example.pk"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                  />
                  <button
                    type="button"
                    aria-label="Toggle password visibility"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C6B7A] hover:text-[#142B3B]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoadingAction}
                className="w-full py-3 rounded-xl bg-[#F28C28] hover:bg-[#dc7a18] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                {isLoadingAction ? 'Signing in...' : 'Sign In to Trukly'}
              </button>

              <div className="pt-4 border-t border-[#D8CEB8]">
                <p className="text-xs font-semibold text-[#5C6B7A] mb-2.5 text-center">
                  Instant 1-Click Demo Login (locked once password is changed)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => loginDemoRole('customer')}
                    className="py-2 px-2 rounded-xl border border-[#D8CEB8] hover:border-[#F28C28] bg-[#EFE8D8] text-xs font-semibold text-[#142B3B] transition"
                  >
                    Demo Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => loginDemoRole('driver')}
                    className="py-2 px-2 rounded-xl border border-[#D8CEB8] hover:border-[#0D9488] bg-[#EFE8D8] text-xs font-semibold text-[#142B3B] transition"
                  >
                    Demo Driver
                  </button>
                  <button
                    type="button"
                    onClick={() => loginDemoRole('admin')}
                    className="py-2 px-2 rounded-xl border border-[#D8CEB8] hover:border-[#26845B] bg-[#EFE8D8] text-xs font-semibold text-[#142B3B] transition"
                  >
                    Demo Admin
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#142B3B] mb-1.5">
                  I am registering as
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRole('customer')}
                    className={`p-3 rounded-xl border text-left transition ${
                      role === 'customer'
                        ? 'border-[#F28C28] bg-[#F28C28]/12'
                        : 'border-[#D8CEB8] bg-[#EFE8D8]'
                    }`}
                  >
                    <p className="text-sm font-bold text-[#142B3B]">Customer</p>
                    <p className="text-[11px] text-[#5C6B7A]">
                      Book trucks & send loads
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('driver')}
                    className={`p-3 rounded-xl border text-left transition ${
                      role === 'driver'
                        ? 'border-[#0D9488] bg-[#0D9488]/12'
                        : 'border-[#D8CEB8] bg-[#EFE8D8]'
                    }`}
                  >
                    <p className="text-sm font-bold text-[#142B3B]">
                      Driver / Owner
                    </p>
                    <p className="text-[11px] text-[#5C6B7A]">
                      List vehicles & bid loads
                    </p>
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                    Full Name / Business
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Salman Traders"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                    City
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D8CEB8] text-sm bg-[#FFFDF8] text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                  >
                    {PAKISTANI_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.pk"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                    Phone (+92)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                  />
                </div>
              </div>

              {role === 'driver' && (
                <div className="p-3.5 rounded-xl bg-[#EFE8D8] border border-[#D8CEB8] space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#142B3B]">
                    <ShieldCheck className="w-4 h-4 text-[#26845B]" />
                    Driver Verification Details (Manual Ops Review)
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                        LTV / HTV License No.
                      </label>
                      <input
                        type="text"
                        value={licenseNumber}
                        onChange={(e) => setLicenseNumber(e.target.value)}
                        placeholder="LTV-LHR-992104"
                        className="w-full px-3 py-2 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                        Masked CNIC Reference
                      </label>
                      <input
                        type="text"
                        value={cnicMasked}
                        onChange={(e) => setCnicMasked(e.target.value)}
                        placeholder="35202-****412-1"
                        className="w-full px-3 py-2 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                  />
                  <button
                    type="button"
                    aria-label="Toggle password visibility"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C6B7A] hover:text-[#142B3B]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoadingAction}
                className="w-full py-3 rounded-xl bg-[#142B3B] hover:bg-[#F28C28] text-white font-semibold text-sm transition disabled:opacity-60"
              >
                {isLoadingAction
                  ? 'Creating Account...'
                  : role === 'driver'
                  ? 'Register as Driver Partner'
                  : 'Create Customer Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 13. VEHICLE MARKETPLACE (/vehicles)
// ============================================================================

const VehicleMarketplacePage: React.FC = () => {
  const { vehicles, searchFilters, setSearchFilters, getDriverById } = useApp();

  const filteredVehicles = useMemo(() => {
    const q = searchFilters.query.trim().toLowerCase();
    return vehicles.filter((v) => {
      const driver = getDriverById(v.driverId);

      if (searchFilters.city && v.city !== searchFilters.city) return false;
      if (searchFilters.category && v.category !== searchFilters.category)
        return false;
      if (
        searchFilters.minPayloadKg > 0 &&
        v.payloadKg < searchFilters.minPayloadKg
      )
        return false;
      if (searchFilters.availableOnly && !v.available) return false;
      if (
        searchFilters.verifiedOnly &&
        driver?.verificationStatus !== 'verified'
      )
        return false;

      if (q) {
        const hay = `${v.title} ${v.plateNumber} ${v.city} ${v.category} ${
          driver?.name || ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [vehicles, searchFilters, getDriverById]);

  const clearFilters = () => setSearchFilters(DEFAULT_FILTERS);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-heading text-3xl font-extrabold text-[#142B3B]">
            Cargo Vehicle Marketplace
          </h1>
          <p className="text-sm text-[#718096] mt-1">
            Browse active owner-operators across Pakistan.{' '}
            {searchFilters.destinationCity && (
              <span className="font-semibold text-[#142B3B]">
                Destination filter noted: {searchFilters.destinationCity}
              </span>
            )}
          </p>
        </div>
        <DemoSampleBadge />
      </div>

      {/* Filter Bar */}
      <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] p-4 sm:p-5 shadow-sm mb-8 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#5C6B7A] mb-1">
              Search Vehicle, Plate, or Driver
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#5C6B7A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchFilters.query}
                onChange={(e) =>
                  setSearchFilters((p) => ({ ...p, query: e.target.value }))
                }
                placeholder="e.g. Mazda, LEA-4812, Akram"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5C6B7A] mb-1">
              City
            </label>
            <select
              value={searchFilters.city}
              onChange={(e) =>
                setSearchFilters((p) => ({ ...p, city: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-xl border border-[#D8CEB8] text-sm bg-[#FFFDF8] text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
            >
              <option value="">All Cities</option>
              {PAKISTANI_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5C6B7A] mb-1">
              Vehicle Category
            </label>
            <select
              value={searchFilters.category}
              onChange={(e) =>
                setSearchFilters((p) => ({ ...p, category: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-xl border border-[#D8CEB8] text-sm bg-[#FFFDF8] text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
            >
              <option value="">All Categories</option>
              {VEHICLE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5C6B7A] mb-1">
              Min Payload Capacity (kg)
            </label>
            <select
              value={searchFilters.minPayloadKg}
              onChange={(e) =>
                setSearchFilters((p) => ({
                  ...p,
                  minPayloadKg: Number(e.target.value),
                }))
              }
              className="w-full px-3 py-2 rounded-xl border border-[#D8CEB8] text-sm bg-[#FFFDF8] text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
            >
              <option value={0}>Any Payload</option>
              <option value={750}>750+ kg (Ravi & Up)</option>
              <option value={1200}>1,200+ kg (Pickup & Up)</option>
              <option value={1800}>1,800+ kg (Shehzore & Up)</option>
              <option value={3500}>3,500+ kg (Mini Truck / Mazda)</option>
            </select>
          </div>
        </div>

        <div className="pt-3 border-t border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#142B3B] cursor-pointer">
              <input
                type="checkbox"
                checked={searchFilters.availableOnly}
                onChange={(e) =>
                  setSearchFilters((p) => ({
                    ...p,
                    availableOnly: e.target.checked,
                  }))
                }
                className="rounded accent-[#F28C28] w-4 h-4"
              />
              Available Now Only
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#142B3B] cursor-pointer">
              <input
                type="checkbox"
                checked={searchFilters.verifiedOnly}
                onChange={(e) =>
                  setSearchFilters((p) => ({
                    ...p,
                    verifiedOnly: e.target.checked,
                  }))
                }
                className="rounded accent-[#26845B] w-4 h-4"
              />
              Verified Drivers Only
            </label>
          </div>

          <div className="flex items-center gap-3 text-xs tabular-nums">
            <span className="text-[#5C6B7A]">
              Showing{' '}
              <strong className="text-[#142B3B]">
                {filteredVehicles.length}
              </strong>{' '}
              vehicle(s)
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="text-[#F28C28] font-semibold hover:underline"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {filteredVehicles.length === 0 ? (
        <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#EFE8D8] text-[#F28C28] flex items-center justify-center mx-auto mb-4">
            <SlidersHorizontal className="w-7 h-7" />
          </div>
          <h3 className="font-heading text-xl font-bold text-[#142B3B]">
            No Cargo Vehicles Match Your Filters
          </h3>
          <p className="text-sm text-[#5C6B7A] mt-1 max-w-md mx-auto">
            Try clearing your city, payload, or verification filters to view all
            available vehicles across Pakistan.
          </p>
          <button
            onClick={clearFilters}
            className="mt-5 px-5 py-2.5 rounded-xl bg-[#F28C28] hover:bg-[#dc7a18] text-white text-sm font-semibold transition"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVehicles.map((v) => (
            <VehicleCard key={v.id} vehicle={v} />
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 14. VEHICLE DETAILS & BOOKING REQUEST (/vehicles/:id)
// ============================================================================

const VehicleDetailsPage: React.FC<{ vehicleId: string }> = ({ vehicleId }) => {
  const {
    getVehicleById,
    getDriverById,
    currentUser,
    createBooking,
    navigate,
    openConfirmDialog,
    pushToast,
    isLoadingAction,
  } = useApp();

  const vehicle = getVehicleById(vehicleId);
  const driver = vehicle ? getDriverById(vehicle.driverId) : undefined;

  const [revealContact, setRevealContact] = useState(false);
  const [pickupCity, setPickupCity] = useState<string>(
    vehicle?.city || PAKISTANI_CITIES[0]
  );
  const [pickupAddress, setPickupAddress] = useState('');
  const [destinationCity, setDestinationCity] = useState<string>('Faisalabad');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [goodsDescription, setGoodsDescription] = useState('');
  const [preferredDate, setPreferredDate] = useState('2026-12-15');
  const [offeredFarePkr, setOfferedFarePkr] = useState<string>(
    vehicle ? String(vehicle.baseRatePkr) : '10000'
  );
  const [instructions, setInstructions] = useState('');

  if (!vehicle) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="font-heading text-2xl font-bold text-[#142B3B]">
          Vehicle Not Found
        </h2>
        <button
          onClick={() => navigate('/vehicles')}
          className="mt-4 px-5 py-2.5 rounded-xl bg-[#F28C28] text-white text-sm font-semibold"
        >
          Back to Marketplace
        </button>
      </div>
    );
  }

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      pushToast({
        type: 'info',
        title: 'Sign in as Customer to Book',
        description:
          'Redirecting you to Sign In (1-click Demo Customer available).',
      });
      navigate('/login');
      return;
    }
    if (
      !pickupAddress.trim() ||
      !destinationAddress.trim() ||
      !goodsDescription.trim() ||
      Number(offeredFarePkr) <= 0
    ) {
      pushToast({
        type: 'error',
        title: 'Incomplete Booking Details',
        description:
          'Please enter pickup address, destination address, goods description, and a valid PKR fare.',
      });
      return;
    }

    openConfirmDialog({
      title: 'Confirm Booking Request Dispatch',
      message: `Send booking request for "${vehicle.title}" from ${pickupCity} to ${destinationCity} with an initial fare offer of ${formatPkr(
        Number(offeredFarePkr)
      )}?`,
      confirmLabel: 'Dispatch Request',
      variant: 'primary',
      onConfirm: async () => {
        const created = await createBooking({
          vehicleId: vehicle.id,
          pickupCity,
          pickupAddress,
          destinationCity,
          destinationAddress,
          goodsDescription,
          preferredDate,
          offeredFarePkr: Number(offeredFarePkr),
          instructions,
        });
        if (created) {
          navigate('/customer/dashboard');
        }
      },
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <button
        onClick={() => navigate('/vehicles')}
        className="text-xs font-semibold text-[#718096] hover:text-[#142B3B] mb-5 inline-flex items-center gap-1"
      >
        ← Back to Vehicle Marketplace
      </button>

      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] overflow-hidden shadow-sm">
            <div className="relative h-64 sm:h-80 bg-[#142B3B]">
              <SafeVehicleImage
                src={vehicle.imageUrl}
                alt={vehicle.title}
                category={vehicle.category}
                className="w-full h-full"
              />
              <div className="absolute top-4 left-4 flex gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    vehicle.available
                      ? 'bg-[#26845B] text-white'
                      : 'bg-slate-800 text-slate-200'
                  }`}
                >
                  {vehicle.available ? 'Available Now' : 'Currently Busy'}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#142B3B]/90 text-white">
                  {vehicle.category}
                </span>
              </div>
              {vehicle.isDemoSample && (
                <div className="absolute bottom-3 right-3">
                  <DemoSampleBadge />
                </div>
              )}
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#142B3B]">
                    {vehicle.title}
                  </h1>
                  <p className="text-sm text-[#5C6B7A] mt-1">
                    Stationed in{' '}
                    <strong className="text-[#142B3B]">{vehicle.city}</strong> ·{' '}
                    {vehicle.rateLabel}
                  </p>
                </div>
                <div className="text-left sm:text-right tabular-nums">
                  <span className="text-xs text-[#5C6B7A]">Est. Base Fare</span>
                  <p className="font-heading text-2xl font-extrabold text-[#F28C28]">
                    {formatPkr(vehicle.baseRatePkr)}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  {
                    icon: Scale,
                    label: 'Max Payload',
                    val: `${vehicle.payloadKg.toLocaleString()} kg`,
                    accent: 'text-[#F28C28]',
                  },
                  {
                    icon: Ruler,
                    label: 'Deck Size',
                    val: vehicle.dimensions,
                    accent: 'text-[#0D9488]',
                  },
                  {
                    icon: Hash,
                    label: 'Plate Number',
                    val: vehicle.plateNumber,
                    accent: 'text-[#E14D43]',
                  },
                  {
                    icon: MapPin,
                    label: 'Home Hub',
                    val: vehicle.city,
                    accent: 'text-[#26845B]',
                  },
                ].map((spec) => {
                  const Icon = spec.icon;
                  return (
                    <div
                      key={spec.label}
                      className="p-3 rounded-xl bg-[#EFE8D8] border border-[#D8CEB8]"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5C6B7A]">
                        <Icon className={`w-3.5 h-3.5 ${spec.accent}`} />
                        {spec.label}
                      </div>
                      <p className="font-heading font-bold text-sm text-[#142B3B] mt-1 tabular-nums">
                        {spec.val}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6">
                <h3 className="font-heading font-bold text-sm text-[#142B3B] mb-1.5">
                  Vehicle & Equipment Notes
                </h3>
                <p className="text-sm text-[#5C6B7A] leading-relaxed">
                  {vehicle.description}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[#142B3B] text-[#FBBF24] flex items-center justify-center font-heading font-bold text-lg shrink-0 border border-[#F28C28]/40">
                  {(driver?.name || 'D').charAt(0)}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading font-bold text-lg text-[#142B3B]">
                      {driver?.name || 'Partner Driver'}
                    </h3>
                    <VerifiedDriverBadge
                      status={driver?.verificationStatus || 'pending'}
                    />
                  </div>
                  <p className="text-xs text-[#5C6B7A] mt-1 tabular-nums">
                    License: {driver?.licenseNumber || 'On file'} ·{' '}
                    {driver?.completedTrips ?? 0} completed trips · Rating{' '}
                    {driver?.rating ?? 4.8}/5.0
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setRevealContact((v) => !v)}
                className="px-4 py-2.5 rounded-xl bg-[#26845B] hover:bg-[#1f6e4b] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition whitespace-nowrap"
              >
                <Phone className="w-4 h-4" />
                {revealContact
                  ? driver?.phone || '+92 301 8451120'
                  : 'Reveal Driver Contact'}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] overflow-hidden shadow-sm sticky top-28">
            <TruckArtBorderStrip />
            <div className="p-6">
            <h2 className="font-heading text-xl font-extrabold text-[#142B3B]">
              Send Booking & Fare Offer
            </h2>
            <p className="text-xs text-[#5C6B7A] mt-1">
              Propose your PKR fare directly. Driver can accept or send a
              transparent counter-offer.
            </p>

            <form onSubmit={handleBookingSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                    Pickup City
                  </label>
                  <select
                    value={pickupCity}
                    onChange={(e) => setPickupCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D8CEB8] text-sm bg-[#FFFDF8] text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                  >
                    {PAKISTANI_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                    Destination City
                  </label>
                  <select
                    value={destinationCity}
                    onChange={(e) => setDestinationCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D8CEB8] text-sm bg-[#FFFDF8] text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                  >
                    {PAKISTANI_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                  Pickup Address / Market Gate
                </label>
                <input
                  type="text"
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  placeholder="e.g. Shah Alam Market Gate 2, Lahore"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                  Destination Address / Godown
                </label>
                <input
                  type="text"
                  value={destinationAddress}
                  onChange={(e) => setDestinationAddress(e.target.value)}
                  placeholder="e.g. Clock Tower Bazaar, Faisalabad"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                  Goods Description & Approx. Weight
                </label>
                <input
                  type="text"
                  value={goodsDescription}
                  onChange={(e) => setGoodsDescription(e.target.value)}
                  placeholder="e.g. 20 cartons of shoes (~1,400 kg)"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                    Preferred Date
                  </label>
                  <input
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                    Your Offered Fare (PKR)
                  </label>
                  <input
                    type="number"
                    min={500}
                    step={100}
                    value={offeredFarePkr}
                    onChange={(e) => setOfferedFarePkr(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm font-bold text-[#142B3B] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                  Loading / Tirpal Instructions (Optional)
                </label>
                <textarea
                  rows={2}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g. Waterproof tirpal required, morning loading"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] focus:outline-none focus:ring-2 focus:ring-[#F28C28]"
                />
              </div>

              <button
                type="submit"
                disabled={isLoadingAction}
                className="w-full py-3 rounded-xl bg-[#F28C28] hover:bg-[#dc7a18] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {isLoadingAction
                  ? 'Sending...'
                  : 'Request Booking & Send Fare Offer'}
              </button>
            </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 15. SHARED RESPONSIVE DASHBOARD SHELL (MOBILE SLIDE-OVER DRAWER)
// ============================================================================

interface SidebarItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

const DashboardShell: React.FC<{
  title: string;
  subtitle: string;
  items: SidebarItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  children: React.ReactNode;
}> = ({ title, subtitle, items, activeTab, onSelectTab, children }) => {
  const { currentUser, logout } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-4">
      <div>
        <div className="px-3.5 py-3 rounded-xl bg-[#142B3B] border border-[#0D9488]/30 mb-5 text-[#FAF6EC]">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
            {currentUser?.role} Portal
          </p>
          <p className="font-heading font-bold text-sm text-[#FAF6EC] mt-0.5 truncate">
            {currentUser?.name}
          </p>
          <p className="text-[11px] text-slate-300 truncate">
            {currentUser?.city} · {currentUser?.phone}
          </p>
        </div>

        <nav className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  setDrawerOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active
                    ? 'bg-[#142B3B] text-[#FAF6EC] shadow-sm'
                    : 'text-[#142B3B] hover:bg-[#EFE8D8]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 ${
                      active ? 'text-[#F28C28]' : 'text-[#5C6B7A]'
                    }`}
                  />
                  {item.label}
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                      active
                        ? 'bg-[#F28C28] text-white'
                        : 'bg-[#F28C28]/15 text-[#B45309]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <button
        onClick={logout}
        className="mt-6 w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-[#E14D43] hover:bg-[#E14D43]/10 transition"
      >
        <LogOut className="w-4 h-4" />
        Logout
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="lg:flex lg:gap-6 items-start">
        <aside className="hidden lg:block w-64 shrink-0 bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] shadow-sm sticky top-28 overflow-hidden">
          <TruckArtBorderStrip />
          {sidebarContent}
        </aside>

        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#142B3B]/60"
              onClick={() => setDrawerOpen(false)}
            />
            <div className="relative w-72 max-w-[85vw] bg-[#FAF6EC] h-full shadow-2xl z-10 overflow-y-auto border-r border-[#D8CEB8]">
              <TruckArtBorderStrip />
              <div className="p-4 border-b border-[#E5DEC9] flex items-center justify-between">
                <TruklyLogo compact />
                <button
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close portal menu"
                  className="p-1.5 rounded-lg text-[#5C6B7A] hover:text-[#142B3B]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {sidebarContent}
            </div>
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-3 mb-6">
            <div>
              <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#142B3B]">
                {title}
              </h1>
              <p className="text-sm text-[#5C6B7A] mt-0.5">{subtitle}</p>
            </div>
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden px-3.5 py-2 rounded-xl bg-[#FAF6EC] border border-[#D8CEB8] text-sm font-semibold text-[#142B3B] inline-flex items-center gap-2 shadow-sm shrink-0"
            >
              <Menu className="w-4 h-4" />
              Menu
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 16. CUSTOMER DASHBOARD (/customer/dashboard)
// ============================================================================

const CustomerDashboardPage: React.FC = () => {
  const {
    currentUser,
    bookings,
    getVehicleById,
    getDriverById,
    respondToBooking,
    setSearchFilters,
    navigate,
  } = useApp();

  const [activeTab, setActiveTab] = useState('overview');
  const [quickCity, setQuickCity] = useState('');
  const [counterDrafts, setCounterDrafts] = useState<
    Record<string, { amount: string; note: string }>
  >({});

  const myBookings = useMemo(() => {
    if (!currentUser) return [];
    return bookings.filter((b) => b.customerId === currentUser.id);
  }, [bookings, currentUser]);

  const kpis = useMemo(() => {
    const total = myBookings.length;
    const pendingOrNeg = myBookings.filter(
      (b) =>
        b.status === 'pending' ||
        b.status === 'countered_by_driver' ||
        b.status === 'countered_by_customer'
    ).length;
    const confirmedOrDone = myBookings.filter(
      (b) => b.status === 'confirmed' || b.status === 'completed'
    ).length;
    return { total, pendingOrNeg, confirmedOrDone };
  }, [myBookings]);

  const handleSelectSidebar = (id: string) => {
    if (id === 'find') {
      navigate('/vehicles');
      return;
    }
    setActiveTab(id);
  };

  const handleCustomerCounter = async (bookingId: string) => {
    const draft = counterDrafts[bookingId];
    if (!draft || Number(draft.amount) <= 0) return;
    await respondToBooking({
      bookingId,
      action: 'counter',
      counterAmountPkr: Number(draft.amount),
      note: draft.note,
    });
    setCounterDrafts((p) => ({
      ...p,
      [bookingId]: { amount: '', note: '' },
    }));
  };

  const renderBookingCards = (list: BookingRequest[]) => {
    if (list.length === 0) {
      return (
        <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] p-8 text-center">
          <Package className="w-10 h-10 text-[#F28C28] mx-auto mb-3" />
          <h3 className="font-heading font-bold text-lg text-[#142B3B]">
            No Booking Requests Yet
          </h3>
          <p className="text-sm text-[#5C6B7A] mt-1">
            Browse verified cargo vehicles and send your first PKR fare offer.
          </p>
          <button
            onClick={() => navigate('/vehicles')}
            className="mt-4 px-5 py-2.5 rounded-xl bg-[#F28C28] text-white text-sm font-semibold"
          >
            Find a Vehicle
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {list.map((bk) => {
          const vehicle = getVehicleById(bk.vehicleId);
          const driver = getDriverById(bk.driverId);
          const badge = formatStatusBadge(bk.status);
          const draft = counterDrafts[bk.id] || {
            amount: String(bk.currentFarePkr),
            note: '',
          };

          return (
            <div
              key={bk.id}
              className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E5DEC9]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#5C6B7A] uppercase tabular-nums">
                      #{bk.id}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <h3 className="font-heading font-bold text-lg text-[#142B3B] mt-1">
                    {vehicle?.title || 'Cargo Vehicle'} ({bk.pickupCity} →{' '}
                    {bk.destinationCity})
                  </h3>
                  <p className="text-xs text-[#5C6B7A] mt-0.5">
                    Driver:{' '}
                    <strong className="text-[#142B3B]">{driver?.name}</strong> ·{' '}
                    {driver?.phone} · Date: {bk.preferredDate}
                  </p>
                </div>

                <div className="text-left sm:text-right tabular-nums">
                  <span className="text-xs text-[#5C6B7A]">Current Offer</span>
                  <p className="font-heading text-xl font-extrabold text-[#F28C28]">
                    {formatPkr(bk.currentFarePkr)}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid sm:grid-cols-2 gap-3 text-xs text-[#5C6B7A]">
                <div>
                  <span className="font-semibold text-[#142B3B]">Pickup:</span>{' '}
                  {bk.pickupAddress}
                </div>
                <div>
                  <span className="font-semibold text-[#142B3B]">
                    Destination:
                  </span>{' '}
                  {bk.destinationAddress}
                </div>
                <div className="sm:col-span-2">
                  <span className="font-semibold text-[#142B3B]">Goods:</span>{' '}
                  {bk.goodsDescription}
                </div>
              </div>

              <div className="mt-4 p-3.5 rounded-xl bg-[#EFE8D8] border border-[#D8CEB8]">
                <p className="text-xs font-bold text-[#142B3B] mb-2">
                  Fare Negotiation History
                </p>
                <div className="space-y-2">
                  {bk.negotiationHistory.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#FAF6EC] p-2.5 rounded-lg border border-[#D8CEB8]"
                    >
                      <div>
                        <span
                          className={`font-bold ${
                            entry.actorRole === 'driver'
                              ? 'text-[#26845B]'
                              : 'text-[#142B3B]'
                          }`}
                        >
                          {entry.actorName} ({entry.actorRole}):
                        </span>{' '}
                        <span className="text-[#5C6B7A]">{entry.note}</span>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <span className="font-bold text-[#142B3B]">
                          {formatPkr(entry.amountPkr)}
                        </span>
                        <span className="block text-[10px] text-[#5C6B7A]">
                          {entry.timestamp}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {bk.status !== 'confirmed' &&
                bk.status !== 'completed' &&
                bk.status !== 'declined' && (
                  <div className="mt-4 pt-4 border-t border-[#E5DEC9] flex flex-col sm:flex-row gap-3 items-stretch sm:items-end justify-between">
                    <div className="flex flex-wrap items-end gap-2 flex-1">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#5C6B7A] mb-1">
                          Counter Fare (PKR)
                        </label>
                        <input
                          type="number"
                          min={500}
                          step={100}
                          value={draft.amount}
                          onChange={(e) =>
                            setCounterDrafts((p) => ({
                              ...p,
                              [bk.id]: { ...draft, amount: e.target.value },
                            }))
                          }
                          className="w-32 px-3 py-2 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-xs font-bold text-[#142B3B] tabular-nums"
                        />
                      </div>
                      <div className="flex-1 min-w-[160px]">
                        <label className="block text-[11px] font-semibold text-[#5C6B7A] mb-1">
                          Message to Driver
                        </label>
                        <input
                          type="text"
                          value={draft.note}
                          onChange={(e) =>
                            setCounterDrafts((p) => ({
                              ...p,
                              [bk.id]: { ...draft, note: e.target.value },
                            }))
                          }
                          placeholder="e.g. Meet midway at PKR..."
                          className="w-full px-3 py-2 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-xs text-[#142B3B]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCustomerCounter(bk.id)}
                        className="px-3.5 py-2 rounded-xl bg-[#142B3B] hover:bg-[#1e3d54] text-white text-xs font-semibold transition whitespace-nowrap"
                      >
                        Send Counter Offer
                      </button>
                    </div>

                    {bk.status === 'countered_by_driver' && (
                      <button
                        type="button"
                        onClick={() =>
                          respondToBooking({
                            bookingId: bk.id,
                            action: 'accept',
                          })
                        }
                        className="px-4 py-2 rounded-xl bg-[#26845B] hover:bg-[#1e6b4a] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition whitespace-nowrap"
                      >
                        <Check className="w-4 h-4" />
                        Accept Driver Offer ({formatPkr(bk.currentFarePkr)})
                      </button>
                    )}
                  </div>
                )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <DashboardShell
      title="Customer Dispatch Portal"
      subtitle="Track bookings, negotiate PKR fares, and coordinate directly with drivers."
      activeTab={activeTab}
      onSelectTab={handleSelectSidebar}
      items={[
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'find', label: 'Find Vehicles', icon: Search },
        {
          id: 'bookings',
          label: 'My Bookings',
          icon: Package,
          badge: myBookings.length,
        },
        {
          id: 'offers',
          label: 'Messages & Offers',
          icon: MessageSquare,
          badge: kpis.pendingOrNeg,
        },
        { id: 'profile', label: 'Profile & Password', icon: User },
      ]}
    >
      {(activeTab === 'overview' || activeTab === 'bookings') && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] border-t-4 border-t-[#142B3B] p-5 shadow-sm">
              <p className="text-xs font-semibold text-[#5C6B7A]">
                Total Bookings
              </p>
              <p className="font-heading text-3xl font-extrabold text-[#142B3B] mt-1 tabular-nums">
                {kpis.total}
              </p>
            </div>
            <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] border-t-4 border-t-[#F28C28] p-5 shadow-sm">
              <p className="text-xs font-semibold text-[#5C6B7A]">
                Pending / Negotiating
              </p>
              <p className="font-heading text-3xl font-extrabold text-[#F28C28] mt-1 tabular-nums">
                {kpis.pendingOrNeg}
              </p>
            </div>
            <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] border-t-4 border-t-[#26845B] p-5 shadow-sm">
              <p className="text-xs font-semibold text-[#5C6B7A]">
                Confirmed & Completed
              </p>
              <p className="font-heading text-3xl font-extrabold text-[#26845B] mt-1 tabular-nums">
                {kpis.confirmedOrDone}
              </p>
            </div>
          </div>

          {activeTab === 'overview' && (
            <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] p-5 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-heading font-bold text-base text-[#142B3B]">
                  Need Another Cargo Vehicle?
                </h3>
                <p className="text-xs text-[#5C6B7A]">
                  Jump straight into available Suzuki Ravi, Shehzore, and Mazda
                  listings.
                </p>
              </div>
              <div className="flex gap-2">
                <select
                  value={quickCity}
                  onChange={(e) => setQuickCity(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#D8CEB8] text-sm bg-[#EFE8D8] text-[#142B3B]"
                >
                  <option value="">All Cities</option>
                  {PAKISTANI_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    setSearchFilters({
                      ...DEFAULT_FILTERS,
                      city: quickCity,
                    });
                    navigate('/vehicles');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#F28C28] text-white text-sm font-semibold shrink-0 whitespace-nowrap"
                >
                  Search Fleet
                </button>
              </div>
            </div>
          )}

          {renderBookingCards(myBookings)}
        </div>
      )}

      {activeTab === 'offers' &&
        renderBookingCards(
          myBookings.filter(
            (b) =>
              b.status === 'pending' ||
              b.status === 'countered_by_driver' ||
              b.status === 'countered_by_customer'
          )
        )}

      {activeTab === 'profile' && (
        <div className="space-y-6">
          <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] p-6 shadow-sm space-y-4">
            <h3 className="font-heading font-bold text-lg text-[#142B3B]">
              Customer Account Profile
            </h3>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-[#5C6B7A]">Full Name / Business</p>
                <p className="font-semibold text-[#142B3B]">
                  {currentUser?.name}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5C6B7A]">Email</p>
                <p className="font-semibold text-[#142B3B]">
                  {currentUser?.email}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5C6B7A]">Phone</p>
                <p className="font-semibold text-[#142B3B]">
                  {currentUser?.phone}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5C6B7A]">Primary City</p>
                <p className="font-semibold text-[#142B3B]">
                  {currentUser?.city}
                </p>
              </div>
            </div>
          </div>

          <ChangePasswordCard />
        </div>
      )}
    </DashboardShell>
  );
};

// ============================================================================
// 17. DRIVER DASHBOARD (/driver/dashboard)
// ============================================================================

const DriverDashboardPage: React.FC = () => {
  const {
    currentUser,
    vehicles,
    bookings,
    toggleVehicleAvailability,
    addVehicle,
    respondToBooking,
    getVehicleById,
    getDriverById,
    openConfirmDialog,
    isLoadingAction,
  } = useApp();

  const [activeTab, setActiveTab] = useState('overview');
  const [counterDrafts, setCounterDrafts] = useState<
    Record<string, { amount: string; note: string }>
  >({});

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<VehicleCategory>('Shehzore');
  const [plateNumber, setPlateNumber] = useState('');
  const [city, setCity] = useState<string>(currentUser?.city || 'Lahore');
  const [payloadKg, setPayloadKg] = useState('1800');
  const [dimensions, setDimensions] = useState('10.5ft x 5.5ft x 4ft');
  const [baseRatePkr, setBaseRatePkr] = useState('5500');
  const [imageUrl, setImageUrl] = useState(CATEGORY_IMAGE_PRESETS.Shehzore);
  const [description, setDescription] = useState('');

  const myVehicles = useMemo(
    () => vehicles.filter((v) => v.driverId === currentUser?.id),
    [vehicles, currentUser]
  );

  const myBookings = useMemo(
    () => bookings.filter((b) => b.driverId === currentUser?.id),
    [bookings, currentUser]
  );

  const pendingActionCount = useMemo(
    () =>
      myBookings.filter(
        (b) =>
          b.status === 'pending' || b.status === 'countered_by_customer'
      ).length,
    [myBookings]
  );

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddVehicleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !plateNumber.trim() || Number(payloadKg) <= 0) return;

    const ok = await addVehicle({
      title,
      category,
      plateNumber,
      city,
      payloadKg: Number(payloadKg),
      dimensions,
      baseRatePkr: Number(baseRatePkr),
      imageUrl,
      description:
        description ||
        `${category} available for commercial and household cargo transport in ${city}.`,
    });

    if (ok) {
      setTitle('');
      setPlateNumber('');
      setDescription('');
      setActiveTab('vehicles');
    }
  };

  const renderBookingRequests = (list: BookingRequest[]) => {
    if (list.length === 0) {
      return (
        <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] p-8 text-center">
          <Truck className="w-10 h-10 text-[#F28C28] mx-auto mb-3" />
          <h3 className="font-heading font-bold text-lg text-[#142B3B]">
            No Load Requests Yet
          </h3>
          <p className="text-sm text-[#5C6B7A] mt-1">
            Make sure your vehicles are marked Available Now so customers can
            find you.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {list.map((bk) => {
          const vehicle = getVehicleById(bk.vehicleId);
          const customer = getDriverById(bk.customerId);
          const badge = formatStatusBadge(bk.status);
          const draft = counterDrafts[bk.id] || {
            amount: String(bk.currentFarePkr + 1000),
            note: '',
          };

          return (
            <div
              key={bk.id}
              className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E5DEC9]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#5C6B7A] uppercase tabular-nums">
                      #{bk.id}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <h3 className="font-heading font-bold text-lg text-[#142B3B] mt-1">
                    {bk.pickupCity} → {bk.destinationCity} ({vehicle?.title})
                  </h3>
                  <p className="text-xs text-[#5C6B7A] mt-0.5">
                    Customer:{' '}
                    <strong className="text-[#142B3B]">{customer?.name}</strong> ·{' '}
                    {customer?.phone} · Date: {bk.preferredDate}
                  </p>
                </div>

                <div className="text-left sm:text-right tabular-nums">
                  <span className="text-xs text-[#5C6B7A]">Proposed Fare</span>
                  <p className="font-heading text-xl font-extrabold text-[#F28C28]">
                    {formatPkr(bk.currentFarePkr)}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid sm:grid-cols-2 gap-3 text-xs text-[#5C6B7A]">
                <div>
                  <span className="font-semibold text-[#142B3B]">Pickup:</span>{' '}
                  {bk.pickupAddress}
                </div>
                <div>
                  <span className="font-semibold text-[#142B3B]">
                    Destination:
                  </span>{' '}
                  {bk.destinationAddress}
                </div>
                <div className="sm:col-span-2">
                  <span className="font-semibold text-[#142B3B]">
                    Cargo Load:
                  </span>{' '}
                  {bk.goodsDescription}
                </div>
                {bk.instructions && (
                  <div className="sm:col-span-2">
                    <span className="font-semibold text-[#142B3B]">Notes:</span>{' '}
                    {bk.instructions}
                  </div>
                )}
              </div>

              <div className="mt-4 p-3.5 rounded-xl bg-[#EFE8D8] border border-[#D8CEB8] space-y-2">
                <p className="text-xs font-bold text-[#142B3B]">
                  Negotiation Timeline
                </p>
                {bk.negotiationHistory.map((h) => (
                  <div
                    key={h.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#FAF6EC] p-2.5 rounded-lg border border-[#D8CEB8]"
                  >
                    <div>
                      <span
                        className={`font-bold ${
                          h.actorRole === 'driver'
                            ? 'text-[#26845B]'
                            : 'text-[#142B3B]'
                        }`}
                      >
                        {h.actorName} ({h.actorRole}):
                      </span>{' '}
                      <span className="text-[#5C6B7A]">{h.note}</span>
                    </div>
                    <span className="font-bold text-[#142B3B] tabular-nums">
                      {formatPkr(h.amountPkr)}
                    </span>
                  </div>
                ))}
              </div>

              {bk.status !== 'confirmed' &&
                bk.status !== 'completed' &&
                bk.status !== 'declined' && (
                  <div className="mt-4 pt-4 border-t border-[#E5DEC9] space-y-3">
                    <div className="flex flex-wrap items-end gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#5C6B7A] mb-1">
                          Counter Offer (PKR)
                        </label>
                        <input
                          type="number"
                          min={500}
                          step={100}
                          value={draft.amount}
                          onChange={(e) =>
                            setCounterDrafts((p) => ({
                              ...p,
                              [bk.id]: { ...draft, amount: e.target.value },
                            }))
                          }
                          className="w-32 px-3 py-2 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-xs font-bold text-[#142B3B] tabular-nums"
                        />
                      </div>
                      <div className="flex-1 min-w-[170px]">
                        <label className="block text-[11px] font-semibold text-[#5C6B7A] mb-1">
                          Driver Note (Toll, Tirpal, Fuel)
                        </label>
                        <input
                          type="text"
                          value={draft.note}
                          onChange={(e) =>
                            setCounterDrafts((p) => ({
                              ...p,
                              [bk.id]: { ...draft, note: e.target.value },
                            }))
                          }
                          placeholder="e.g. Includes motorway toll & tirpal"
                          className="w-full px-3 py-2 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-xs text-[#142B3B]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          respondToBooking({
                            bookingId: bk.id,
                            action: 'counter',
                            counterAmountPkr: Number(draft.amount),
                            note: draft.note,
                          })
                        }
                        className="px-3.5 py-2 rounded-xl bg-[#F28C28] hover:bg-[#dc7a18] text-white text-xs font-semibold transition whitespace-nowrap"
                      >
                        Make Counter Offer
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          respondToBooking({
                            bookingId: bk.id,
                            action: 'accept',
                          })
                        }
                        className="px-4 py-2 rounded-xl bg-[#26845B] hover:bg-[#1e6b4a] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap"
                      >
                        <Check className="w-4 h-4" />
                        Accept ({formatPkr(bk.currentFarePkr)})
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openConfirmDialog({
                            title: 'Decline Booking Request?',
                            message: `Are you sure you want to decline request #${bk.id} from ${customer?.name}?`,
                            confirmLabel: 'Decline Request',
                            variant: 'danger',
                            onConfirm: () =>
                              respondToBooking({
                                bookingId: bk.id,
                                action: 'decline',
                              }),
                          })
                        }
                        className="px-4 py-2 rounded-xl border border-rose-300 bg-[#FAF6EC] text-rose-700 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap"
                      >
                        <Ban className="w-4 h-4" />
                        Decline
                      </button>
                    </div>
                  </div>
                )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <DashboardShell
      title="Driver Partner Console"
      subtitle="Manage your cargo fleet, toggle real-time availability, and negotiate PKR fares."
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      items={[
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        {
          id: 'vehicles',
          label: 'My Vehicles',
          icon: Truck,
          badge: myVehicles.length,
        },
        { id: 'add-vehicle', label: 'Add Vehicle', icon: Plus },
        {
          id: 'requests',
          label: 'Booking Requests',
          icon: Package,
          badge: pendingActionCount,
        },
        { id: 'offers', label: 'Fare Offers', icon: Banknote },
        { id: 'profile', label: 'Profile & Password', icon: User },
      ]}
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <VerifiedDriverBadge
                status={currentUser?.verificationStatus || 'pending'}
              />
              <span className="text-xs text-[#5C6B7A]">
                License:{' '}
                <strong className="text-[#142B3B]">
                  {currentUser?.licenseNumber || 'Pending'}
                </strong>{' '}
                · CNIC Ref:{' '}
                <strong className="text-[#142B3B]">
                  {currentUser?.cnicMasked || 'Pending'}
                </strong>
              </span>
            </div>
            <button
              onClick={() => setActiveTab('add-vehicle')}
              className="px-4 py-2 rounded-xl bg-[#F28C28] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add New Vehicle
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] border-t-4 border-t-[#142B3B] p-5 shadow-sm">
              <p className="text-xs font-semibold text-[#5C6B7A]">
                Listed Vehicles
              </p>
              <p className="font-heading text-3xl font-extrabold text-[#142B3B] mt-1 tabular-nums">
                {myVehicles.length}
              </p>
            </div>
            <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] border-t-4 border-t-[#F28C28] p-5 shadow-sm">
              <p className="text-xs font-semibold text-[#5C6B7A]">
                Actionable Requests
              </p>
              <p className="font-heading text-3xl font-extrabold text-[#F28C28] mt-1 tabular-nums">
                {pendingActionCount}
              </p>
            </div>
            <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] border-t-4 border-t-[#26845B] p-5 shadow-sm">
              <p className="text-xs font-semibold text-[#5C6B7A]">
                Confirmed Trips
              </p>
              <p className="font-heading text-3xl font-extrabold text-[#26845B] mt-1 tabular-nums">
                {myBookings.filter((b) => b.status === 'confirmed').length}
              </p>
            </div>
          </div>

          {renderBookingRequests(myBookings)}
        </div>
      )}

      {activeTab === 'vehicles' && (
        <div className="grid sm:grid-cols-2 gap-5">
          {myVehicles.map((v) => (
            <div
              key={v.id}
              className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] overflow-hidden shadow-sm"
            >
              <div className="h-44 bg-[#142B3B] relative">
                <SafeVehicleImage
                  src={v.imageUrl}
                  alt={v.title}
                  category={v.category}
                  className="w-full h-full"
                />
                <span
                  className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    v.available
                      ? 'bg-[#26845B] text-white'
                      : 'bg-slate-800 text-slate-200'
                  }`}
                >
                  {v.available ? 'Available Now' : 'Marked Busy'}
                </span>
              </div>
              <div className="p-4">
                <h3 className="font-heading font-bold text-base text-[#142B3B]">
                  {v.title}
                </h3>
                <p className="text-xs text-[#5C6B7A] mt-1 tabular-nums">
                  {v.city} · {v.plateNumber} · {v.payloadKg.toLocaleString()} kg ·{' '}
                  {formatPkr(v.baseRatePkr)}
                </p>

                <button
                  onClick={() => toggleVehicleAvailability(v.id)}
                  className={`mt-4 w-full py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 transition ${
                    v.available
                      ? 'bg-[#EFE8D8] hover:bg-[#E5DBC5] text-[#142B3B] border border-[#D8CEB8]'
                      : 'bg-[#26845B] hover:bg-[#1f6e4b] text-white'
                  }`}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {v.available ? 'Mark Busy' : 'Set Available Now'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'add-vehicle' && (
        <form
          onSubmit={handleAddVehicleSubmit}
          className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] p-6 shadow-sm space-y-5"
        >
          <h3 className="font-heading text-xl font-bold text-[#142B3B]">
            Publish Cargo Vehicle to Marketplace
          </h3>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                Vehicle Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Hyundai Shehzore 2023 Covered"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => {
                  const cat = e.target.value as VehicleCategory;
                  setCategory(cat);
                  setImageUrl(CATEGORY_IMAGE_PRESETS[cat]);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEB8] text-sm bg-[#FFFDF8] text-[#142B3B]"
              >
                {VEHICLE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                Registration Plate
              </label>
              <input
                type="text"
                required
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                placeholder="e.g. LEB-9941"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                Operating City
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEB8] text-sm bg-[#FFFDF8] text-[#142B3B]"
              >
                {PAKISTANI_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                Payload Capacity (kg)
              </label>
              <input
                type="number"
                required
                min={300}
                value={payloadKg}
                onChange={(e) => setPayloadKg(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                Deck Dimensions
              </label>
              <input
                type="text"
                required
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                placeholder="e.g. 10.5ft x 5.5ft x 4ft"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                Estimated Base Rate (PKR)
              </label>
              <input
                type="number"
                required
                min={500}
                step={100}
                value={baseRatePkr}
                onChange={(e) => setBaseRatePkr(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B] tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#142B3B] mb-1">
                Upload Vehicle Photo (FileReader)
              </label>
              <label className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-[#CFC2A6] bg-[#EFE8D8] text-xs font-semibold text-[#142B3B] cursor-pointer hover:border-[#F28C28]">
                <Upload className="w-4 h-4 text-[#F28C28]" />
                Choose Image File
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="grid sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-5 h-36 rounded-xl overflow-hidden bg-[#142B3B] border border-[#D8CEB8]">
              <SafeVehicleImage
                src={imageUrl}
                alt="Live Preview"
                category={category}
                className="w-full h-full"
              />
            </div>
            <div className="sm:col-span-7 space-y-2">
              <p className="text-xs font-semibold text-[#142B3B]">
                Or select a category preset photo:
              </p>
              <div className="flex flex-wrap gap-2">
                {VEHICLE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setImageUrl(CATEGORY_IMAGE_PRESETS[cat])}
                    className="px-2.5 py-1.5 rounded-lg border border-[#D8CEB8] text-xs font-semibold hover:border-[#F28C28] bg-[#EFE8D8] text-[#142B3B]"
                  >
                    {cat} Preset
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#142B3B] mb-1">
              Description & Equipment
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mention tirpal, ropes, moving blankets, or preferred inter-city routes..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8CEB8] bg-[#FFFDF8] text-sm text-[#142B3B]"
            />
          </div>

          <button
            type="submit"
            disabled={isLoadingAction}
            className="px-6 py-3 rounded-xl bg-[#F28C28] hover:bg-[#dc7a18] text-white font-semibold text-sm transition disabled:opacity-60"
          >
            {isLoadingAction ? 'Publishing...' : 'Publish Vehicle Listing'}
          </button>
        </form>
      )}

      {(activeTab === 'requests' || activeTab === 'offers') &&
        renderBookingRequests(
          activeTab === 'offers'
            ? myBookings.filter(
                (b) =>
                  b.status === 'pending' ||
                  b.status === 'countered_by_driver' ||
                  b.status === 'countered_by_customer'
              )
            : myBookings
        )}

      {activeTab === 'profile' && (
        <div className="space-y-6">
          <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-lg text-[#142B3B]">
                Driver Partner Profile
              </h3>
              <VerifiedDriverBadge
                status={currentUser?.verificationStatus || 'pending'}
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-[#5C6B7A]">Full Name</p>
                <p className="font-semibold text-[#142B3B]">
                  {currentUser?.name}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5C6B7A]">Email</p>
                <p className="font-semibold text-[#142B3B]">
                  {currentUser?.email}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5C6B7A]">Phone (+92)</p>
                <p className="font-semibold text-[#142B3B]">
                  {currentUser?.phone}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5C6B7A]">LTV / HTV License</p>
                <p className="font-semibold text-[#142B3B]">
                  {currentUser?.licenseNumber || 'Not provided'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5C6B7A]">Masked CNIC Reference</p>
                <p className="font-semibold text-[#142B3B]">
                  {currentUser?.cnicMasked || 'Not provided'}
                </p>
              </div>
            </div>
          </div>

          <ChangePasswordCard />
        </div>
      )}
    </DashboardShell>
  );
};

// ============================================================================
// 18. ADMIN OPERATIONS CONSOLE (/admin/dashboard)
// ============================================================================

const AdminDashboardPage: React.FC = () => {
  const {
    users,
    vehicles,
    bookings,
    updateDriverVerification,
    getDriverById,
    getVehicleById,
    openConfirmDialog,
  } = useApp();

  const [activeTab, setActiveTab] = useState('overview');

  const drivers = useMemo(
    () => users.filter((u) => u.role === 'driver'),
    [users]
  );
  const customers = useMemo(
    () => users.filter((u) => u.role === 'customer'),
    [users]
  );
  const pendingDrivers = useMemo(
    () => drivers.filter((d) => d.verificationStatus !== 'verified'),
    [drivers]
  );

  const renderDriverVerificationTable = (list: AppUser[]) => (
    <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] shadow-sm overflow-hidden">
      <div className="p-5 border-b border-[#E5DEC9] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-heading font-bold text-base text-[#142B3B]">
            Manual Driver Verification Queue
          </h3>
          <p className="text-xs text-[#5C6B7A]">
            Simulated manual review of LTV/HTV license & masked CNIC
            references (no government/NADRA API).
          </p>
        </div>
        <DemoSampleBadge />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#E5DBC5] text-xs font-bold text-[#142B3B] uppercase">
            <tr>
              <th className="px-5 py-3">Driver</th>
              <th className="px-5 py-3">City & Phone</th>
              <th className="px-5 py-3">License & CNIC Ref</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DEC9]">
            {list.map((drv) => (
              <tr key={drv.id} className="hover:bg-[#EFE8D8]/70">
                <td className="px-5 py-3.5">
                  <p className="font-bold text-[#142B3B]">{drv.name}</p>
                  <p className="text-xs text-[#5C6B7A]">{drv.email}</p>
                </td>
                <td className="px-5 py-3.5 text-xs text-[#142B3B]">
                  <p className="font-semibold">{drv.city}</p>
                  <p className="text-[#5C6B7A] tabular-nums">{drv.phone}</p>
                </td>
                <td className="px-5 py-3.5 text-xs tabular-nums">
                  <p className="font-semibold text-[#142B3B]">
                    {drv.licenseNumber || 'N/A'}
                  </p>
                  <p className="text-[#5C6B7A]">{drv.cnicMasked || 'N/A'}</p>
                </td>
                <td className="px-5 py-3.5">
                  <VerifiedDriverBadge status={drv.verificationStatus} />
                </td>
                <td className="px-5 py-3.5 text-right">
                  {drv.verificationStatus !== 'verified' ? (
                    <button
                      onClick={() =>
                        updateDriverVerification(drv.id, 'verified')
                      }
                      className="px-3.5 py-1.5 rounded-xl bg-[#26845B] hover:bg-[#1e6b4a] text-white text-xs font-semibold transition whitespace-nowrap"
                    >
                      Approve Verification
                    </button>
                  ) : (
                    <button
                      onClick={() =>
                        openConfirmDialog({
                          title: 'Revoke Driver Verification?',
                          message: `Revoking verification for ${drv.name} will immediately remove the Verified Driver badge from their profile and all listed vehicles.`,
                          confirmLabel: 'Revoke Badge',
                          variant: 'danger',
                          onConfirm: () =>
                            updateDriverVerification(drv.id, 'revoked'),
                        })
                      }
                      className="px-3.5 py-1.5 rounded-xl border border-rose-300 bg-[#FAF6EC] text-rose-700 hover:bg-rose-50 text-xs font-semibold transition whitespace-nowrap"
                    >
                      Revoke Badge
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <DashboardShell
      title="Admin Operations Console"
      subtitle="Oversee marketplace liquidity, manual driver verification, and booking activity."
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      items={[
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        {
          id: 'verification',
          label: 'Verification Queue',
          icon: FileCheck,
          badge: pendingDrivers.length,
        },
        { id: 'drivers', label: 'Drivers', icon: Users, badge: drivers.length },
        {
          id: 'vehicles',
          label: 'Vehicles',
          icon: Truck,
          badge: vehicles.length,
        },
        {
          id: 'bookings',
          label: 'Booking Requests',
          icon: Package,
          badge: bookings.length,
        },
        { id: 'profile', label: 'Profile & Password', icon: User },
      ]}
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] border-t-4 border-t-[#142B3B] p-5 shadow-sm">
              <p className="text-xs font-semibold text-[#5C6B7A]">
                Registered Drivers
              </p>
              <p className="font-heading text-3xl font-extrabold text-[#142B3B] mt-1 tabular-nums">
                {drivers.length}
              </p>
            </div>
            <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] border-t-4 border-t-[#0D9488] p-5 shadow-sm">
              <p className="text-xs font-semibold text-[#5C6B7A]">Customers</p>
              <p className="font-heading text-3xl font-extrabold text-[#0D9488] mt-1 tabular-nums">
                {customers.length}
              </p>
            </div>
            <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] border-t-4 border-t-[#26845B] p-5 shadow-sm">
              <p className="text-xs font-semibold text-[#5C6B7A]">
                Listed Vehicles
              </p>
              <p className="font-heading text-3xl font-extrabold text-[#26845B] mt-1 tabular-nums">
                {vehicles.length}
              </p>
            </div>
            <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] border-t-4 border-t-[#F28C28] p-5 shadow-sm">
              <p className="text-xs font-semibold text-[#5C6B7A]">
                Pending Verifications
              </p>
              <p className="font-heading text-3xl font-extrabold text-[#F28C28] mt-1 tabular-nums">
                {pendingDrivers.length}
              </p>
            </div>
          </div>

          {renderDriverVerificationTable(drivers)}
        </div>
      )}

      {activeTab === 'verification' &&
        renderDriverVerificationTable(
          pendingDrivers.length > 0 ? pendingDrivers : drivers
        )}

      {activeTab === 'drivers' && renderDriverVerificationTable(drivers)}

      {activeTab === 'vehicles' && (
        <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#E5DBC5] text-xs font-bold text-[#142B3B] uppercase">
                <tr>
                  <th className="px-5 py-3">Vehicle</th>
                  <th className="px-5 py-3">Owner Driver</th>
                  <th className="px-5 py-3">City / Payload</th>
                  <th className="px-5 py-3">Availability</th>
                  <th className="px-5 py-3">Driver Badge</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {vehicles.map((v) => {
                  const drv = getDriverById(v.driverId);
                  return (
                    <tr key={v.id} className="hover:bg-[#EFE8D8]/70">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-[#142B3B]">{v.title}</p>
                        <p className="text-xs text-[#5C6B7A]">
                          {v.category} · {v.plateNumber}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold text-[#142B3B]">
                        {drv?.name}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#5C6B7A] tabular-nums">
                        {v.city} · {v.payloadKg.toLocaleString()} kg
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-semibold ${
                            v.available
                              ? 'bg-emerald-50 text-[#26845B]'
                              : 'bg-[#E5DBC5] text-[#142B3B]'
                          }`}
                        >
                          {v.available ? 'Available' : 'Busy'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <VerifiedDriverBadge
                          status={drv?.verificationStatus || 'pending'}
                          compact
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'bookings' && (
        <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#E5DBC5] text-xs font-bold text-[#142B3B] uppercase">
                <tr>
                  <th className="px-5 py-3">Booking</th>
                  <th className="px-5 py-3">Route</th>
                  <th className="px-5 py-3">Vehicle</th>
                  <th className="px-5 py-3">Current Fare</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {bookings.map((b) => {
                  const veh = getVehicleById(b.vehicleId);
                  const badge = formatStatusBadge(b.status);
                  return (
                    <tr key={b.id} className="hover:bg-[#EFE8D8]/70">
                      <td className="px-5 py-3.5 text-xs font-bold text-[#142B3B] tabular-nums">
                        #{b.id}
                        <span className="block font-normal text-[#5C6B7A]">
                          {b.preferredDate}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#142B3B] font-semibold">
                        {b.pickupCity} → {b.destinationCity}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#5C6B7A]">
                        {veh?.title}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-bold text-[#F28C28] tabular-nums">
                        {formatPkr(b.currentFarePkr)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="space-y-6">
          <div className="bg-[#FAF6EC] rounded-2xl border border-[#D8CEB8] p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-lg text-[#142B3B]">
                Admin Operations Profile
              </h3>
              <VerifiedDriverBadge status="verified" compact />
            </div>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-[#5C6B7A]">Admin Name</p>
                <p className="font-semibold text-[#142B3B]">
                  Muhammad Abdullah
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5C6B7A]">Admin Email</p>
                <p className="font-semibold text-[#142B3B]">
                  admin@trucly.pk
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5C6B7A]">Operations Hub</p>
                <p className="font-semibold text-[#142B3B]">Taxila</p>
              </div>
              <div>
                <p className="text-xs text-[#5C6B7A]">Role</p>
                <p className="font-semibold text-[#142B3B]">
                  Operations Administrator
                </p>
              </div>
            </div>
          </div>

          <ChangePasswordCard />
        </div>
      )}
    </DashboardShell>
  );
};

// ============================================================================
// 19. MAIN ROUTE RENDERER & ROOT APP EXPORT
// ============================================================================

const TruklyRouterView: React.FC = () => {
  const { currentRoute, currentUser, navigate } = useApp();

  if (currentRoute === '/') {
    return <LandingPage />;
  }
  if (currentRoute === '/vehicles') {
    return <VehicleMarketplacePage />;
  }
  if (currentRoute.startsWith('/vehicles/')) {
    const id = currentRoute.replace('/vehicles/', '');
    return <VehicleDetailsPage vehicleId={id} />;
  }
  if (currentRoute === '/login') {
    return <AuthPage initialTab="login" />;
  }
  if (currentRoute === '/register') {
    return <AuthPage initialTab="register" />;
  }
  if (currentRoute === '/register-driver') {
    return <AuthPage initialTab="register" forceDriver />;
  }

  if (currentRoute === '/customer/dashboard') {
    if (!currentUser) return <AuthPage initialTab="login" />;
    return <CustomerDashboardPage />;
  }
  if (currentRoute === '/driver/dashboard') {
    if (!currentUser || currentUser.role !== 'driver') {
      return (
        <div className="max-w-lg mx-auto px-4 py-16 text-center">
          <Building2 className="w-10 h-10 text-[#F28C28] mx-auto mb-3" />
          <h2 className="font-heading text-2xl font-bold text-[#142B3B]">
            Driver Portal Access
          </h2>
          <p className="text-sm text-[#718096] mt-2">
            Use the Hackathon Preview bar above or sign in with a driver account
            to manage vehicles and bookings.
          </p>
          <button
            onClick={() => navigate('/register-driver')}
            className="mt-5 px-5 py-2.5 rounded-xl bg-[#F28C28] text-white text-sm font-semibold"
          >
            Register as Driver
          </button>
        </div>
      );
    }
    return <DriverDashboardPage />;
  }
  if (currentRoute === '/admin/dashboard') {
    if (!currentUser || currentUser.role !== 'admin') {
      return <AuthPage initialTab="login" />;
    }
    return <AdminDashboardPage />;
  }

  return <LandingPage />;
};

const TruklySplashLoader: React.FC<{
  visible: boolean;
  onSkip: () => void;
}> = ({ visible, onSkip }) => {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => setPhase(1), 850);
    return () => clearTimeout(t);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="trukly-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.42, ease: 'easeOut' } }}
          className="fixed inset-0 z-50 bg-[#142B3B] flex flex-col justify-between overflow-hidden select-none"
          role="status"
          aria-label="Loading Trukly"
        >
          <PakistaniTruckArtBackdrop variant="hero" />
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_48%,rgba(20,43,59,0.58)_0%,rgba(15,32,45,0.88)_72%,rgba(11,25,36,0.96)_100%)]" />

          <div className="relative z-10">
            <TruckArtBorderStrip />
          </div>

          <div className="relative z-10 flex-1 flex items-center justify-center px-4">
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="w-full max-w-md rounded-2xl bg-[#142B3B]/90 backdrop-blur-md border border-[#FBBF24]/35 p-7 sm:p-8 shadow-2xl text-center"
            >
              {/* Animated Crest */}
              <div className="relative mx-auto w-20 h-20 flex items-center justify-center mb-4">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
                  className="absolute inset-0 rounded-full border border-dashed border-[#FBBF24]/45"
                />
                <motion.svg
                  width="58"
                  height="58"
                  viewBox="0 0 44 44"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  initial={{ scale: 0.8 }}
                  animate={{ scale: [0.95, 1.03, 1] }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                >
                  <path
                    d="M14 2H30L42 14V30L30 42H14L2 30V14L14 2Z"
                    fill="#FAF6EC"
                  />
                  <path
                    d="M15.2 4.5H28.8L39.5 15.2V28.8L28.8 39.5H15.2L4.5 28.8V15.2L15.2 4.5Z"
                    stroke="#FBBF24"
                    strokeWidth="1.25"
                    strokeOpacity="0.9"
                  />
                  <path
                    d="M11 16H24.5L32.5 22L24.5 28H11L17.5 22L11 16Z"
                    fill="#F28C28"
                  />
                  <path
                    d="M18.5 13H26.5L35 22L26.5 31H18.5L26 22L18.5 13Z"
                    fill="#26845B"
                    fillOpacity="0.94"
                  />
                  <path
                    d="M22 8.5L23.8 11.2L22 13.9L20.2 11.2L22 8.5Z"
                    fill="#FBBF24"
                  />
                  <path
                    d="M22 30.1L23.8 32.8L22 35.5L20.2 32.8L22 30.1Z"
                    fill="#FBBF24"
                  />
                </motion.svg>
              </div>

              <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#FAF6EC]">
                Truk<span className="text-[#F28C28]">ly</span>
              </h1>
              <p className="text-xs font-semibold tracking-wider uppercase text-[#FBBF24] mt-1">
                The Right Ride for Every Load
              </p>

              {/* Animated Route Corridor */}
              <div className="mt-6 mb-3 px-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300 mb-2">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#F28C28]" />
                    Lahore
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#FBBF24]">
                    <span className="w-2 h-2 rounded-full bg-[#FBBF24]" />
                    Taxila
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#26845B]" />
                    Karachi
                  </span>
                </div>

                <div className="relative h-2 rounded-full bg-white/10 overflow-hidden border border-white/10">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 1.55, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#F28C28] via-[#FBBF24] to-[#26845B]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs text-slate-300 mt-4">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-[#F28C28]" />
                  {phase === 0
                    ? 'Connecting Pakistan’s Freight Network...'
                    : 'Fleet & Dispatch Ready'}
                </span>
                <button
                  type="button"
                  onClick={onSkip}
                  className="text-[11px] font-semibold text-[#FBBF24] hover:text-white transition"
                >
                  Skip →
                </button>
              </div>
            </motion.div>
          </div>

          <div className="relative z-10">
            <TruckArtBorderStrip />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export function App() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1700);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AppProvider>
      <div className="min-h-screen flex flex-col bg-[#EFE8D8] text-[#142B3B] overflow-x-hidden">
        <TruklySplashLoader
          visible={showSplash}
          onSkip={() => setShowSplash(false)}
        />
        <TopNavigation />
        <main className="flex-1">
          <TruklyRouterView />
        </main>
        <Footer />
        <ToastContainer />
        <GlobalConfirmModal />
      </div>
    </AppProvider>
  );
}

export default App;
