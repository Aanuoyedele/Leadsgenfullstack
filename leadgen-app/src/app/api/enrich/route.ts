import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

// Lazy initialization to prevent build errors when API key is missing
let openai: OpenAI | null = null;

function getOpenAIClient(): OpenAI | null {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }
  if (!openai) {
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  return openai;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { lead, websiteContent } = body;

    if (!lead) {
      return NextResponse.json(
        { success: false, error: 'Lead data is required' },
        { status: 400 }
      );
    }

    // If no website content provided, try to fetch it
    let content = websiteContent;
    if (!content && lead.website) {
      try {
        const response = await fetch(lead.website, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; LeadGenBot/1.0)',
          },
        });
        content = await response.text();
      } catch (error) {
        console.error('Failed to fetch website:', error);
      }
    }

    if (!content) {
      return NextResponse.json({
        success: true,
        data: {
          ...lead,
          enriched: false,
          reason: 'No website content available',
        },
      });
    }

    // Use AI to extract contact information
    const enrichedData = await extractContactInfo(content, lead);

    return NextResponse.json({
      success: true,
      data: {
        ...lead,
        ...enrichedData,
        enriched: true,
        enrichedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('AI enrichment error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to enrich lead' },
      { status: 500 }
    );
  }
}

async function extractContactInfo(websiteContent: string, lead: any) {
  // Limit content size for API
  const truncatedContent = websiteContent.slice(0, 10000);

  try {
    // First, try regex-based extraction (faster, cheaper)
    const regexExtracted = extractWithRegex(truncatedContent);

    // If we got good results from regex, return them
    if (regexExtracted.emails.length > 0 || regexExtracted.phones.length > 0) {
      return {
        email: regexExtracted.emails[0] || lead.email,
        additionalEmails: regexExtracted.emails.slice(1),
        phone: regexExtracted.phones[0] || lead.phone,
        additionalPhones: regexExtracted.phones.slice(1),
        socialLinks: regexExtracted.socialLinks,
        aiScore: calculateScore(lead, regexExtracted),
      };
    }

    // Fallback to AI extraction if regex didn't find much
    if (process.env.OPENAI_API_KEY) {
      const aiExtracted = await extractWithAI(truncatedContent);
      return {
        email: aiExtracted.email || lead.email,
        phone: aiExtracted.phone || lead.phone,
        socialLinks: aiExtracted.socialLinks || {},
        aiScore: calculateScore(lead, aiExtracted),
        aiNotes: aiExtracted.notes,
      };
    }

    return {
      aiScore: calculateScore(lead, regexExtracted),
    };
  } catch (error) {
    console.error('Extraction error:', error);
    return {};
  }
}

function extractWithRegex(content: string) {
  // Email regex
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const emails = [...new Set(content.match(emailRegex) || [])].filter(
    email => !email.includes('example') && !email.includes('test')
  );

  // Phone regex (various formats)
  const phoneRegex = /(?:\+?1[-.\s]?)?(?:\(?[0-9]{3}\)?[-.\s]?)?[0-9]{3}[-.\s]?[0-9]{4}/g;
  const phones = [...new Set(content.match(phoneRegex) || [])];

  // Social media links
  const socialLinks: Record<string, string> = {};
  
  const facebookMatch = content.match(/(?:facebook\.com|fb\.com)\/[a-zA-Z0-9._-]+/i);
  if (facebookMatch) socialLinks.facebook = `https://${facebookMatch[0]}`;
  
  const instagramMatch = content.match(/instagram\.com\/[a-zA-Z0-9._-]+/i);
  if (instagramMatch) socialLinks.instagram = `https://${instagramMatch[0]}`;
  
  const twitterMatch = content.match(/(?:twitter\.com|x\.com)\/[a-zA-Z0-9._-]+/i);
  if (twitterMatch) socialLinks.twitter = `https://${twitterMatch[0]}`;
  
  const linkedinMatch = content.match(/linkedin\.com\/(?:company|in)\/[a-zA-Z0-9._-]+/i);
  if (linkedinMatch) socialLinks.linkedin = `https://${linkedinMatch[0]}`;

  return { emails, phones, socialLinks };
}

async function extractWithAI(content: string) {
  const client = getOpenAIClient();
  if (!client) {
    return {};
  }
  const response = await client.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [
      {
        role: 'system',
        content: `You are a data extraction assistant. Extract contact information from website content.
Return a JSON object with these fields:
- email: primary business email (string or null)
- phone: primary business phone (string or null)
- socialLinks: object with facebook, instagram, twitter, linkedin URLs
- notes: brief description of the business (1-2 sentences)

Only return the JSON object, no other text.`,
      },
      {
        role: 'user',
        content: `Extract contact info from this website content:\n\n${content.slice(0, 5000)}`,
      },
    ],
    temperature: 0.1,
    max_tokens: 500,
  });

  try {
    const text = response.choices[0]?.message?.content || '{}';
    return JSON.parse(text);
  } catch {
    return {};
  }
}

function calculateScore(lead: any, extracted: any) {
  let score = 50; // Base score

  // Has verified contact info
  if (lead.phone || extracted.phones?.length > 0) score += 15;
  if (lead.email || extracted.emails?.length > 0) score += 15;
  if (lead.website) score += 10;

  // Good rating
  if (lead.rating >= 4.5) score += 10;
  else if (lead.rating >= 4.0) score += 5;

  // Review count
  if (lead.reviewCount >= 100) score += 5;

  // Social presence
  if (extracted.socialLinks && Object.keys(extracted.socialLinks).length > 0) {
    score += Object.keys(extracted.socialLinks).length * 2;
  }

  return Math.min(100, score);
}
