import { NextRequest, NextResponse } from 'next/server';

// Environment variables for API keys
const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

interface PlaceResult {
  place_id: string;
  name: string;
  formatted_address: string;
  formatted_phone_number?: string;
  website?: string;
  rating?: number;
  user_ratings_total?: number;
  opening_hours?: {
    open_now?: boolean;
    weekday_text?: string[];
  };
  photos?: Array<{
    photo_reference: string;
  }>;
  types?: string[];
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query, location, nextPageToken } = body;

    if (!GOOGLE_PLACES_API_KEY) {
      return NextResponse.json(
        { success: false, error: 'Google Places API key not configured' },
        { status: 500 }
      );
    }

    // Build the Google Places API URL
    let url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query + ' in ' + location)}&key=${GOOGLE_PLACES_API_KEY}`;
    
    if (nextPageToken) {
      url += `&pagetoken=${nextPageToken}`;
    }

    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      return NextResponse.json(
        { success: false, error: `Google API error: ${data.status}` },
        { status: 400 }
      );
    }

    // Get detailed information for each place
    const places = await Promise.all(
      (data.results || []).slice(0, 10).map(async (place: any) => {
        const details = await getPlaceDetails(place.place_id);
        return {
          id: place.place_id,
          name: place.name,
          address: place.formatted_address,
          location: place.geometry?.location,
          rating: place.rating,
          reviewCount: place.user_ratings_total,
          types: place.types,
          isOpen: place.opening_hours?.open_now,
          ...details,
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: {
        places,
        nextPageToken: data.next_page_token,
        total: data.results?.length || 0,
      },
    });
  } catch (error) {
    console.error('Google Places API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch places' },
      { status: 500 }
    );
  }
}

async function getPlaceDetails(placeId: string): Promise<Partial<PlaceResult>> {
  try {
    if (!GOOGLE_PLACES_API_KEY) return {};

    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=formatted_phone_number,website,opening_hours,photos&key=${GOOGLE_PLACES_API_KEY}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK') {
      return {};
    }

    return {
      formatted_phone_number: data.result.formatted_phone_number,
      website: data.result.website,
      opening_hours: data.result.opening_hours,
      photos: data.result.photos?.slice(0, 3),
    };
  } catch (error) {
    console.error('Place details error:', error);
    return {};
  }
}
