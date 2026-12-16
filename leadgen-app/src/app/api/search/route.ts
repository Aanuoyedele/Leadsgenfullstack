import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';

// In-memory storage (shared across requests in dev mode)
// Note: In serverless, this will reset. Use Redis/DB for production.
const searchJobs = new Map<string, any>();
const leads = new Map<string, any[]>();
const MAX_LEADS_PER_JOB = 20;

const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { keywords, location, filters } = body;

    if (!keywords || !Array.isArray(keywords) || keywords.length === 0 || !location) {
      return NextResponse.json(
        { success: false, error: 'Keywords and location are required' },
        { status: 400 }
      );
    }

    const jobId = uuidv4();
    const job = {
      id: jobId,
      keywords,
      location,
      filters: filters || {},
      status: 'running',
      leadsFound: 0,
      estimatedLeads: 20, // Initial estimate
      progress: 0,
      createdAt: new Date().toISOString(),
    };

    searchJobs.set(jobId, job);
    leads.set(jobId, []);

    // Start background process
    // Note: We don't await this so the API returns immediately
    processSearch(jobId, keywords, location);

    return NextResponse.json({
      success: true,
      data: { jobId, status: 'running' }
    });

  } catch (error) {
    console.error('Search init error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get('jobId');

  if (jobId) {
    const job = searchJobs.get(jobId);
    if (!job) {
      return NextResponse.json({ success: false, error: 'Job not found' }, { status: 404 });
    }
    return NextResponse.json({
      success: true,
      data: {
        ...job,
        leads: leads.get(jobId) || []
      }
    });
  }

  // List all
  return NextResponse.json({
    success: true,
    data: Array.from(searchJobs.values())
  });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { jobId, status } = body;

    const job = searchJobs.get(jobId);
    if (!job) {
      return NextResponse.json({ success: false, error: 'Job not found' }, { status: 404 });
    }

    if (status === 'paused' || status === 'running') {
      job.status = status;
      searchJobs.set(jobId, job);
      
      // If resuming, we might need to restart the process logic if it fully stopped
      // But for this simple in-memory demo, we just update the flag
      // The processSearch loop checks "if (job.status !== 'running') break;"
      // So if it broke, we need to restart it.
      if (status === 'running' && job.progress < 100) {
        processSearch(jobId, job.keywords, job.location);
      }
    }

    return NextResponse.json({ success: true, data: job });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to update job' }, { status: 500 });
  }
}

// Background Processor with Real Google API
async function processSearch(jobId: string, keywords: string[], location: string) {
  const job = searchJobs.get(jobId);
  if (!job) return;

  try {
    const leadList: any[] = [];
    
    // Process each keyword
    for (const keyword of keywords) {
      // If we are resuming, we want to continue.
      // Ideally we track which keyword we were on. 
      // For this demo, we'll just re-run safe checks (deduplication handles records)
      if (job.status !== 'running' && job.status !== 'paused') break;
      if (job.status === 'paused') {
          // If paused, we exit the loop. When resumed, PATCH calls processSearch again.
          break;
      }

      // 1. Fetch from Google Places
      const results = await fetchGooglePlaces(keyword, location);
      
      for (const place of results) {
        // Simple de-duplication
        if (leadList.some(l => l.address === place.formatted_address)) continue;

        const lead = {
          id: uuidv4(),
          name: place.name,
          category: keyword, // Using keyword as category for now
          address: place.formatted_address,
          rating: place.rating,
          reviewCount: place.user_ratings_total,
          place_id: place.place_id,
          // Extra details if available directly
          isOpen: place.opening_hours?.open_now,
        };

        // 2. Fetch Details (Phone, Website)
        // We do this one by one to simulate "finding" them and avoid rate limits
        // In prod, use a queue
        const details = await fetchPlaceDetails(place.place_id);
        const enrichedLead = { ...lead, ...details };

        leadList.push(enrichedLead);

        // Update Job State
        job.leadsFound = leadList.length;
        job.progress = Math.min(100, Math.floor((leadList.length / MAX_LEADS_PER_JOB) * 100));
        searchJobs.set(jobId, job);
        leads.set(jobId, leadList); // Update referenced list

        // Artificial delay for UI effect (and rate limiting)
        await new Promise(r => setTimeout(r, 800)); 

        if (leadList.length >= MAX_LEADS_PER_JOB) break;
      }
      if (leadList.length >= MAX_LEADS_PER_JOB) break;
    }

    job.status = 'completed';
    job.progress = 100;
  } catch (err) {
    console.error(`Job ${jobId} failed:`, err);
    job.status = 'failed';
  }
  
  searchJobs.set(jobId, job);
}

// Helper to call Google Places Text Search
async function fetchGooglePlaces(query: string, location: string) {
  if (!GOOGLE_PLACES_API_KEY) {
    throw new Error('GOOGLE_PLACES_API_KEY is not configured');
  }

  const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query + ' in ' + location)}&key=${GOOGLE_PLACES_API_KEY}`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
    throw new Error(
      `Google Places text search failed: ${data.status}` +
        (data.error_message ? ` — ${data.error_message}` : '')
    );
  }
  return data.results || [];
}

// Helper to fetch details
async function fetchPlaceDetails(placeId: string) {
  if (!GOOGLE_PLACES_API_KEY) return {};

  try {
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=formatted_phone_number,website,international_phone_number&key=${GOOGLE_PLACES_API_KEY}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.result) {
      return {
        phone: data.result.formatted_phone_number || data.result.international_phone_number,
        website: data.result.website,
      };
    }
    return {};
  } catch (e) {
    return {};
  }
}
