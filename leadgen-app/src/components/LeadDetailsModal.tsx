'use client';

import { useState } from 'react';
import { 
  X, 
  MapPin, 
  Star, 
  Phone, 
  Mail, 
  Globe, 
  ExternalLink,
  Loader2,
  Sparkles,
  Facebook,
  Instagram,
  Linkedin,
  Twitter,
  Clock,
  Building2,
  Users,
  DollarSign
} from 'lucide-react';

interface Lead {
  id: string;
  name: string;
  category?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  rating?: number;
  reviewCount?: number;
  aiScore?: number;
  enrichmentStatus: string;
  placeId?: string;
  // Additional enriched data
  openingHours?: string[];
  priceLevel?: string;
  businessType?: string;
  socialMedia?: {
    facebook?: string;
    instagram?: string;
    linkedin?: string;
    twitter?: string;
  };
  aiSummary?: string;
  employeeCount?: string;
  yearEstablished?: string;
}

interface LeadDetailsModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function LeadDetailsModal({ lead, isOpen, onClose }: LeadDetailsModalProps) {
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [lastLeadId, setLastLeadId] = useState<string | null>(null);

  // Reset AI summary when lead changes
  if (lead && lead.id !== lastLeadId) {
    setLastLeadId(lead.id);
    setAiSummary(lead.aiSummary || null);
  }

  // Use lead data directly instead of syncing to state
  const enrichedData = lead ? {
    socialMedia: lead.socialMedia,
    employeeCount: lead.employeeCount,
    yearEstablished: lead.yearEstablished,
    openingHours: lead.openingHours,
  } : {};


  const generateAISummary = async () => {
    if (!lead) return;
    
    setIsLoadingAI(true);
    
    // Simulate AI generation (in production, this would call OpenAI API)
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const mockSummary = `${lead.name} is a ${lead.category || 'business'} located in ${lead.address || 'the area'}. ` +
      `With a rating of ${lead.rating || 'N/A'} stars from ${lead.reviewCount || 0} reviews, ` +
      `this business appears to be well-established in the local market. ` +
      `They can be reached via ${lead.phone ? 'phone' : lead.email ? 'email' : 'their website'} ` +
      `for inquiries. Consider reaching out during business hours for the best response rate.`;
    
    setAiSummary(mockSummary);
    setIsLoadingAI(false);
  };

  const openGoogleProfile = () => {
    if (lead?.placeId) {
      window.open(`https://www.google.com/maps/place/?q=place_id:${lead.placeId}`, '_blank');
    } else if (lead?.name && lead?.address) {
      const query = encodeURIComponent(`${lead.name} ${lead.address}`);
      window.open(`https://www.google.com/maps/search/${query}`, '_blank');
    }
  };

  if (!isOpen || !lead) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="p-6 border-b border-border flex items-start justify-between">
          <div className="flex-1 pr-4">
            <button 
              onClick={openGoogleProfile}
              className="group"
            >
              <h2 className="text-2xl font-bold text-left group-hover:text-primary transition flex items-center gap-2">
                {lead.name}
                <ExternalLink className="w-5 h-5 opacity-0 group-hover:opacity-100 transition" />
              </h2>
            </button>
            {lead.category && (
              <p className="text-primary font-medium mt-1">{lead.category}</p>
            )}
            {lead.aiScore && (
              <span className={`inline-block mt-2 px-3 py-1 text-sm font-medium rounded-full ${
                lead.aiScore >= 80
                  ? 'bg-success/10 text-success'
                  : lead.aiScore >= 60
                  ? 'bg-warning/10 text-warning'
                  : 'bg-muted text-muted-foreground'
              }`}>
                AI Score: {lead.aiScore}%
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-xl transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {/* Contact Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {lead.address && (
              <a
                href={`https://www.google.com/maps/search/${encodeURIComponent(lead.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 p-4 bg-muted/30 rounded-xl hover:bg-muted/50 transition"
              >
                <MapPin className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Address</div>
                  <div className="text-sm">{lead.address}</div>
                </div>
              </a>
            )}
            
            {lead.phone && (
              <a
                href={`tel:${lead.phone}`}
                className="flex items-start gap-3 p-4 bg-success/10 rounded-xl hover:bg-success/20 transition"
              >
                <Phone className="w-5 h-5 text-success mt-0.5" />
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Phone</div>
                  <div className="text-sm font-medium text-success">{lead.phone}</div>
                </div>
              </a>
            )}

            {lead.email && (
              <a
                href={`mailto:${lead.email}`}
                className="flex items-start gap-3 p-4 bg-secondary/10 rounded-xl hover:bg-secondary/20 transition"
              >
                <Mail className="w-5 h-5 text-secondary mt-0.5" />
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Email</div>
                  <div className="text-sm font-medium text-secondary">{lead.email}</div>
                </div>
              </a>
            )}

            {lead.website && (
              <a
                href={lead.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 p-4 bg-primary/10 rounded-xl hover:bg-primary/20 transition"
              >
                <Globe className="w-5 h-5 text-primary mt-0.5" />
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Website</div>
                  <div className="text-sm font-medium text-primary truncate max-w-[200px]">
                    {lead.website.replace(/^https?:\/\//, '')}
                  </div>
                </div>
              </a>
            )}
          </div>

          {/* Rating */}
          {lead.rating && (
            <div className="flex items-center gap-3 p-4 bg-muted/30 rounded-xl mb-6">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-5 h-5 ${
                      star <= Math.round(Number(lead.rating))
                        ? 'text-yellow-500 fill-yellow-500'
                        : 'text-muted-foreground'
                    }`}
                  />
                ))}
              </div>
              <span className="font-semibold">{Number(lead.rating).toFixed(1)}</span>
              <span className="text-muted-foreground">({lead.reviewCount || 0} reviews)</span>
            </div>
          )}

          {/* Business Details */}
          {(enrichedData.employeeCount || enrichedData.yearEstablished || lead.priceLevel) && (
            <div className="grid grid-cols-3 gap-4 mb-6">
              {enrichedData.employeeCount && (
                <div className="text-center p-4 bg-muted/30 rounded-xl">
                  <Users className="w-6 h-6 mx-auto text-muted-foreground mb-2" />
                  <div className="text-sm font-medium">{enrichedData.employeeCount}</div>
                  <div className="text-xs text-muted-foreground">Employees</div>
                </div>
              )}
              {enrichedData.yearEstablished && (
                <div className="text-center p-4 bg-muted/30 rounded-xl">
                  <Building2 className="w-6 h-6 mx-auto text-muted-foreground mb-2" />
                  <div className="text-sm font-medium">{enrichedData.yearEstablished}</div>
                  <div className="text-xs text-muted-foreground">Established</div>
                </div>
              )}
              {lead.priceLevel && (
                <div className="text-center p-4 bg-muted/30 rounded-xl">
                  <DollarSign className="w-6 h-6 mx-auto text-muted-foreground mb-2" />
                  <div className="text-sm font-medium">{lead.priceLevel}</div>
                  <div className="text-xs text-muted-foreground">Price Level</div>
                </div>
              )}
            </div>
          )}

          {/* Social Media */}
          {enrichedData.socialMedia && Object.values(enrichedData.socialMedia).some(Boolean) && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">Social Media</h3>
              <div className="flex flex-wrap gap-2">
                {enrichedData.socialMedia.facebook && (
                  <a
                    href={enrichedData.socialMedia.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 bg-[#1877F2]/10 text-[#1877F2] rounded-xl hover:bg-[#1877F2]/20 transition"
                  >
                    <Facebook className="w-4 h-4" />
                    Facebook
                  </a>
                )}
                {enrichedData.socialMedia.instagram && (
                  <a
                    href={enrichedData.socialMedia.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 bg-[#E4405F]/10 text-[#E4405F] rounded-xl hover:bg-[#E4405F]/20 transition"
                  >
                    <Instagram className="w-4 h-4" />
                    Instagram
                  </a>
                )}
                {enrichedData.socialMedia.linkedin && (
                  <a
                    href={enrichedData.socialMedia.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 bg-[#0A66C2]/10 text-[#0A66C2] rounded-xl hover:bg-[#0A66C2]/20 transition"
                  >
                    <Linkedin className="w-4 h-4" />
                    LinkedIn
                  </a>
                )}
                {enrichedData.socialMedia.twitter && (
                  <a
                    href={enrichedData.socialMedia.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 bg-[#1DA1F2]/10 text-[#1DA1F2] rounded-xl hover:bg-[#1DA1F2]/20 transition"
                  >
                    <Twitter className="w-4 h-4" />
                    Twitter
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Opening Hours */}
          {enrichedData.openingHours && enrichedData.openingHours.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Opening Hours
              </h3>
              <div className="bg-muted/30 rounded-xl p-4 space-y-1 text-sm">
                {enrichedData.openingHours.map((hours, idx) => (
                  <div key={idx}>{hours}</div>
                ))}
              </div>
            </div>
          )}

          {/* AI Summary */}
          <div className="border-t border-border pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                AI Business Summary
              </h3>
              {!aiSummary && (
                <button
                  onClick={generateAISummary}
                  disabled={isLoadingAI}
                  className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-xl hover:bg-orange-600 transition disabled:opacity-50 flex items-center gap-2"
                >
                  {isLoadingAI ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Generate Summary
                    </>
                  )}
                </button>
              )}
            </div>
            
            {aiSummary ? (
              <div className="bg-gradient-to-br from-primary/10 to-secondary/10 rounded-xl p-4 text-sm leading-relaxed">
                {aiSummary}
              </div>
            ) : (
              <div className="bg-muted/30 rounded-xl p-4 text-sm text-muted-foreground text-center">
                Click &quot;Generate Summary&quot; to get AI-powered insights about this business.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border flex items-center justify-between bg-muted/20">
          <span className={`text-sm ${
            lead.enrichmentStatus === 'enriched' ? 'text-success' : 'text-muted-foreground'
          }`}>
            {lead.enrichmentStatus === 'enriched' ? '✓ Enriched' : 'Basic data only'}
          </span>
          
          <div className="flex items-center gap-2">
            <button
              onClick={openGoogleProfile}
              className="px-4 py-2 bg-muted border border-border font-medium rounded-xl hover:bg-muted/80 transition flex items-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              View on Google
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-primary text-white font-medium rounded-xl hover:bg-orange-600 transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
