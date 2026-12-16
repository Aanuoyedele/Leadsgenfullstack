// Core Types for Lead Generation App

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  plan: 'free' | 'pro' | 'enterprise';
  credits: number;
  createdAt: Date;
}

export interface Lead {
  id: string;
  searchId: string;
  name: string;
  category: string;
  address: string;
  phone?: string;
  email?: string;
  website?: string;
  rating?: number;
  reviewCount?: number;
  isOpen?: boolean;
  hours?: string;
  photos?: string[];
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    twitter?: string;
    linkedin?: string;
    tiktok?: string;
    whatsapp?: string;
    youtube?: string;
  };
  aiScore?: number;
  aiNotes?: string;
  verified: boolean;
  hasWebsite: boolean;
  hasEmail: boolean;
  hasPhone: boolean;
  createdAt: Date;
  enrichedAt?: Date;
}

export interface SearchJob {
  id: string;
  userId: string;
  keywords: string[];
  location: string;
  filters: SearchFilters;
  status: 'pending' | 'running' | 'completed' | 'failed';
  leadsFound: number;
  estimatedLeads?: number;
  progress: number;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  error?: string;
}

export interface SearchFilters {
  minRating?: number;
  minReviews?: number;
  hasWebsite?: boolean;
  hasEmail?: boolean;
  hasPhone?: boolean;
  businessStatus?: 'operational' | 'temporarily_closed' | 'permanently_closed' | 'all';
}

export interface DashboardStats {
  totalLeads: number;
  leadsChange: number;
  activeTasks: number;
  scheduledTasks: number;
  nextScheduledIn?: string;
}

export interface RecentActivity {
  id: string;
  taskName: string;
  taskId: string;
  icon: string;
  iconColor: string;
  leadsFound: number;
  status: 'done' | 'scraping' | 'failed' | 'pending';
  lastRun: string;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface SearchResponse {
  jobId: string;
  status: string;
  estimatedLeads: number;
}

export interface LeadsResponse {
  leads: Lead[];
  total: number;
  page: number;
  pageSize: number;
}

// Form Types
export interface SearchFormData {
  keywords: string[];
  location: string;
  filters: SearchFilters;
  schedule?: {
    type: 'one-time' | 'recurring';
    startDate?: Date;
    frequency?: 'daily' | 'weekly' | 'monthly';
  };
}

export interface LoginFormData {
  email: string;
  password: string;
}

export interface RegisterFormData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}
