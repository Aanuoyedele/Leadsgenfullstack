const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';

interface ApiResponse<T> {
  data?: T;
  error?: string;
}

class ApiClient {
  private accessToken: string | null = null;

  constructor() {
    // Load token from localStorage on init (client-side only)
    if (typeof window !== 'undefined') {
      this.accessToken = localStorage.getItem('accessToken');
    }
  }

  setToken(token: string) {
    this.accessToken = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('accessToken', token);
    }
  }

  clearToken() {
    this.accessToken = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.accessToken) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${this.accessToken}`;
    }

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
      });

      if (response.status === 401) {
        // Token expired, try to refresh
        const refreshed = await this.refreshToken();
        if (refreshed) {
          // Retry request with new token
          (headers as Record<string, string>)['Authorization'] = `Bearer ${this.accessToken}`;
          const retryResponse = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            headers,
          });
          const retryData = await retryResponse.json();
          return { data: retryData };
        }
        this.clearToken();
        window.location.href = '/auth/login';
        return { error: 'Session expired' };
      }

      if (!response.ok) {
        const errorData = await response.json();
        return { error: errorData.message || 'Request failed' };
      }

      const data = await response.json();
      return { data };
    } catch (error) {
      console.error('API request failed:', error);
      return { error: 'Network error' };
    }
  }

  private async refreshToken(): Promise<boolean> {
    const refreshToken = typeof window !== 'undefined' 
      ? localStorage.getItem('refreshToken') 
      : null;
    
    if (!refreshToken) return false;

    try {
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (response.ok) {
        const data = await response.json();
        this.setToken(data.accessToken);
        if (typeof window !== 'undefined') {
          localStorage.setItem('refreshToken', data.refreshToken);
        }
        return true;
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
    }
    return false;
  }

  // Auth
  async register(email: string, password: string, name?: string) {
    return this.request<{
      user: { id: string; email: string; name: string };
      organization: { id: string; name: string };
      accessToken: string;
      refreshToken: string;
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
  }

  async login(email: string, password: string) {
    return this.request<{
      user: { id: string; email: string; name: string };
      organization: { id: string; name: string };
      accessToken: string;
      refreshToken: string;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  // Organization
  async getOrganization() {
    return this.request<any>('/organizations/current');
  }

  async getOrganizationStats() {
    return this.request<{
      totalJobs: number;
      totalLeads: number;
      availableCredits: number;
      reservedCredits: number;
    }>('/organizations/current/stats');
  }

  // Credits
  async getCredits() {
    return this.request<{
      available: number;
      reserved: number;
      lifetime: number;
    }>('/credits');
  }

  async getCreditTransactions() {
    return this.request<any[]>('/credits/transactions');
  }

  // Jobs
  async getJobs(page = 1, limit = 20) {
    return this.request<{
      jobs: any[];
      pagination: { page: number; limit: number; total: number; pages: number };
    }>(`/jobs?page=${page}&limit=${limit}`);
  }

  async createJob(
    keywords: string[],
    location: string,
    filters?: any,
    estimatedLeads?: number,
    source: 'google_places' | 'yellowpages' | 'bbb' = 'google_places'
  ) {
    return this.request<{
      id: string;
      status: string;
      estimatedLeads: number;
      creditsReserved: number;
    }>('/jobs', {
      method: 'POST',
      body: JSON.stringify({ keywords, location, filters, estimatedLeads, source }),
    });
  }

  async getJob(id: string) {
    return this.request<any>(`/jobs/${id}`);
  }

  async getJobLeads(jobId: string, page = 1, limit = 50) {
    return this.request<{
      leads: any[];
      pagination: { page: number; limit: number; total: number; pages: number };
    }>(`/jobs/${jobId}/leads?page=${page}&limit=${limit}`);
  }

  async pauseJob(id: string) {
    return this.request<{ success: boolean }>(`/jobs/${id}/pause`, { method: 'POST' });
  }

  async resumeJob(id: string) {
    return this.request<{ success: boolean }>(`/jobs/${id}/resume`, { method: 'POST' });
  }

  async cancelJob(id: string) {
    return this.request<{ success: boolean }>(`/jobs/${id}`, { method: 'DELETE' });
  }

  // Leads
  async getLeads(options: {
    page?: number;
    limit?: number;
    search?: string;
    hasEmail?: boolean;
    hasPhone?: boolean;
    minRating?: number;
    jobId?: string;
  } = {}) {
    const params = new URLSearchParams();
    if (options.page) params.set('page', options.page.toString());
    if (options.limit) params.set('limit', options.limit.toString());
    if (options.search) params.set('search', options.search);
    if (options.hasEmail) params.set('hasEmail', 'true');
    if (options.hasPhone) params.set('hasPhone', 'true');
    if (options.minRating) params.set('minRating', options.minRating.toString());
    if (options.jobId) params.set('jobId', options.jobId);

    return this.request<{
      leads: any[];
      pagination: { page: number; limit: number; total: number; pages: number };
    }>(`/leads?${params.toString()}`);
  }

  async getLeadStats() {
    return this.request<{
      total: number;
      withEmail: number;
      withPhone: number;
      enriched: number;
      emailRate: number;
      phoneRate: number;
    }>('/leads/stats');
  }

  // Exports
  async createExport(format: 'csv' | 'xlsx', jobId?: string, listId?: string) {
    return this.request<{ id: string; status: string }>('/exports', {
      method: 'POST',
      body: JSON.stringify({ format, jobId, listId }),
    });
  }

  async getExports(page = 1, limit = 20) {
    return this.request<{
      exports: any[];
      pagination: { page: number; limit: number; total: number; pages: number };
    }>(`/exports?page=${page}&limit=${limit}`);
  }

  async downloadExport(id: string) {
    return this.request<{ url: string; expiresAt: string }>(`/exports/${id}/download`);
  }

  // Billing
  async getPlans() {
    return this.request<any[]>('/billing/plans');
  }

  async getSubscription() {
    return this.request<any>('/billing/subscription');
  }

  async createCheckout(planId: string) {
    return this.request<{ url: string }>('/billing/checkout', {
      method: 'POST',
      body: JSON.stringify({ planId }),
    });
  }
}

export const api = new ApiClient();
