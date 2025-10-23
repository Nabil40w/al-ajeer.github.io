
export enum UserType {
  Client = 'client',
  Worker = 'worker',
  Admin = 'admin',
}

export interface Client {
  id: number;
  name: string;
  phone: string;
  userType: UserType.Client;
  isSuspended: boolean;
}

// FIX: Add Admin interface to handle the admin user type.
export interface Admin {
  id: number;
  name: string;
  phone: string;
  userType: UserType.Admin;
}

export enum View {
  Splash,
  UserTypeSelection,
  ClientHome,
  WorkerProfile,
  Login,
  Register,
  WorkerDashboard,
  EditProfile,
  ManageRequests,
  ClientBookings,
  AdminDashboard,
  Chat,
  MyChats,
  BrowseListings,
  ListingDetail,
  ManageListings,
  CreateListing,
}

export interface Review {
  rating: number;
  comment: string;
}

export interface DaySchedule {
  day: 'الأحد' | 'الاثنين' | 'الثلاثاء' | 'الأربعاء' | 'الخميس' | 'الجمعة' | 'السبت';
  isAvailable: boolean;
  hours: string; // e.g., "09:00-17:00"
}

export interface DateOverride {
  date: string; // "YYYY-MM-DD"
  isAvailable: boolean;
  hours?: string;
}

export interface PortfolioItem {
    id: string;
    imageUrl: string;
    title: string;
    description: string;
}

export interface Worker {
  id: number;
  name: string;
  phone: string;
  profession: string;
  price: number;
  priceType: 'per_hour' | 'per_day' | 'fixed';
  hasAdditionalCosts: boolean;
  location: string;
  rating: number; // This will be dynamically calculated
  description: string;
  availability: {
    weeklySchedule: DaySchedule[];
    dateOverrides: DateOverride[];
  };
  imageUrl: string;
  isVerified: boolean;
  isSuspended: boolean;
  userType: UserType.Worker;
  portfolio?: PortfolioItem[];
  coordinates: { lat: number; lng: number };
}

export enum RequestStatus {
  New = 'جديد',
  InProgress = 'قيد التنفيذ',
  PendingCompletion = 'معلق',
  Completed = 'مكتمل',
  Cancelled = 'ملغي',
}

export interface JobRequest {
  id: number;
  workerId: number;
  clientId: number;
  serviceDetails: string;
  date: string;
  time: string;
  status: RequestStatus;
  review?: Review;
  listingId?: number;
  finalCost?: number;
  clientCompletionNotes?: string;
}

export interface AppSettings {
    currency: string;
    commissionRate: number; // Percentage, e.g., 15 for 15%
    paymentMethods: string[];
}

export interface JobListing {
  id: number;
  workerId: number;
  title: string;
  description: string;
  price: number;
  priceType: 'fixed' | 'per_hour';
  category: string;
  createdAt: string;
}


// New Chat Types
export interface Message {
    id: string;
    senderId: number; // Can be client or worker ID.
    text: string;
    timestamp: string;
}

export interface ChatSession {
    id: number;
    clientId: number;
    workerId: number;
    messages: Message[];
}