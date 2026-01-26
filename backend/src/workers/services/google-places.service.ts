import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface PlaceResult {
  place_id: string;
  name: string;
  formatted_address?: string;
  rating?: number;
  user_ratings_total?: number;
  geometry?: {
    location: {
      lat: number;
      lng: number;
    };
  };
  opening_hours?: {
    open_now?: boolean;
  };
  business_status?: string;
}

interface PlaceDetails {
  phone?: string;
  website?: string;
  email?: string;
}

@Injectable()
export class GooglePlacesService {
  private readonly logger = new Logger(GooglePlacesService.name);
  private readonly apiKey: string;
  private readonly baseUrl = 'https://maps.googleapis.com/maps/api/place';

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('GOOGLE_PLACES_API_KEY') || '';
    if (!this.apiKey) {
      this.logger.warn('GOOGLE_PLACES_API_KEY not configured');
    }
  }

  async textSearch(query: string, location: string): Promise<PlaceResult[]> {
    if (!this.apiKey) {
      this.logger.warn('Using mock data - no API key');
      return this.mockResults(query);
    }

    try {
      const url = `${this.baseUrl}/textsearch/json?query=${encodeURIComponent(
        query + ' in ' + location,
      )}&key=${this.apiKey}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
        this.logger.error(`Google API error: ${data.status}`, data.error_message);
        return [];
      }

      return data.results || [];
    } catch (error) {
      this.logger.error('Text search failed:', error);
      return [];
    }
  }

  async getDetails(placeId: string): Promise<PlaceDetails | null> {
    if (!this.apiKey) {
      return { phone: '+1-555-123-4567', website: 'https://example.com' };
    }

    try {
      const fields = 'formatted_phone_number,website,international_phone_number';
      const url = `${this.baseUrl}/details/json?place_id=${placeId}&fields=${fields}&key=${this.apiKey}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.result) {
        return {
          phone: data.result.formatted_phone_number || data.result.international_phone_number,
          website: data.result.website,
        };
      }

      return null;
    } catch (error) {
      this.logger.error('Details fetch failed:', error);
      return null;
    }
  }

  async nearbySearch(
    lat: number,
    lng: number,
    radius: number,
    type?: string,
  ): Promise<PlaceResult[]> {
    if (!this.apiKey) {
      return this.mockResults(type || 'business');
    }

    try {
      let url = `${this.baseUrl}/nearbysearch/json?location=${lat},${lng}&radius=${radius}&key=${this.apiKey}`;
      if (type) {
        url += `&type=${type}`;
      }

      const response = await fetch(url);
      const data = await response.json();

      if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
        this.logger.error(`Google API error: ${data.status}`);
        return [];
      }

      return data.results || [];
    } catch (error) {
      this.logger.error('Nearby search failed:', error);
      return [];
    }
  }

  private mockResults(query: string): PlaceResult[] {
    return Array.from({ length: 5 }).map((_, i) => ({
      place_id: `mock-${query}-${i}-${Date.now()}`,
      name: `${query} Business ${i + 1}`,
      formatted_address: `${100 + i} Main Street, City`,
      rating: 4.0 + Math.random() * 1.0,
      user_ratings_total: Math.floor(Math.random() * 500),
      geometry: {
        location: {
          lat: 30.2672 + Math.random() * 0.1,
          lng: -97.7431 + Math.random() * 0.1,
        },
      },
      business_status: 'OPERATIONAL',
    }));
  }
}
