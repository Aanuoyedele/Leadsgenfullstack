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
      <div className="bg-white border border-[#e8eef7] rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl shadow-purple-500/10">
        {/* Header */}
        <div className="p-6 border-b border-[#e8eef7] flex items-start justify-between bg-gradient-to-r from-[#f8fafc] to-white">
          <div className="flex-1 pr-4">
            <button 
              onClick={openGoogleProfile}
              className="group"
            >
              <h2 className="text-2xl font-bold text-left text-[#1e1b4b] group-hover:text-[#6366f1] transition flex items-center gap-2">
                {lead.name}
                <ExternalLink className="w-5 h-5 opacity-0 group-hover:opacity-100 transition" />
              </h2>
            </button>
            {lead.category && (
              <p className="text-[#6366f1] font-medium mt-1">{lead.category}</p>
            )}
            {lead.aiScore && (
              <span className={`inline-block mt-2 px-3 py-1 text-sm font-medium rounded-full ${
                lead.aiScore >= 80
                  ? 'bg-[#dcfce7] text-[#22c55e]'
                  : lead.aiScore >= 60
                  ? 'bg-[#fef3c7] text-[#f59e0b]'
                  : 'bg-[#f1f5f9] text-[#64748b]'
              }`}>
                AI Score: {lead.aiScore}%
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-[#f1f5f9] rounded-xl transition text-[#64748b] hover:text-[#1e1b4b]"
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
                className="flex items-start gap-3 p-4 bg-[#f8fafc] rounded-xl hover:bg-[#f1f5f9] transition border border-[#e8eef7]"
              >
                <MapPin className="w-5 h-5 text-[#64748b] mt-0.5" />
                <div>
                  <div className="text-xs text-[#94a3b8] mb-1">Address</div>
                  <div className="text-sm text-[#1e1b4b]">{lead.address}</div>
                </div>
              </a>
            )}
            
            {lead.phone && (
              <a
                href={`tel:${lead.phone}`}
                className="flex items-start gap-3 p-4 bg-[#dcfce7] rounded-xl hover:bg-[#bbf7d0] transition"
              >
                <Phone className="w-5 h-5 text-[#22c55e] mt-0.5" />
                <div>
                  <div className="text-xs text-[#64748b] mb-1">Phone</div>
                  <div className="text-sm font-medium text-[#22c55e]">{lead.phone}</div>
                </div>
              </a>
            )}

            {lead.email && (
              <a
                href={`mailto:${lead.email}`}
                className="flex items-start gap-3 p-4 bg-[#fce7f3] rounded-xl hover:bg-[#fbcfe8] transition"
              >
                <Mail className="w-5 h-5 text-[#ec4899] mt-0.5" />
                <div>
                  <div className="text-xs text-[#64748b] mb-1">Email</div>
                  <div className="text-sm font-medium text-[#ec4899]">{lead.email}</div>
                </div>
              </a>
            )}

            {lead.website && (
              <a
                href={lead.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 p-4 bg-[#ede9fe] rounded-xl hover:bg-[#ddd6fe] transition"
              >
                <Globe className="w-5 h-5 text-[#6366f1] mt-0.5" />
                <div>
                  <div className="text-xs text-[#64748b] mb-1">Website</div>
                  <div className="text-sm font-medium text-[#6366f1] truncate max-w-[200px]">
                    {lead.website.replace(/^https?:\/\//, '')}
                  </div>
                </div>
              </a>
            )}
          </div>

          {/* Rating */}
          {lead.rating && (
            <div className="flex items-center gap-3 p-4 bg-[#f8fafc] rounded-xl mb-6 border border-[#e8eef7]">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-5 h-5 ${
                      star <= Math.round(Number(lead.rating))
                        ? 'text-[#f59e0b] fill-[#f59e0b]'
                        : 'text-[#e2e8f0]'
                    }`}
                  />
                ))}
              </div>
              <span className="font-semibold text-[#1e1b4b]">{Number(lead.rating).toFixed(1)}</span>
              <span className="text-[#64748b]">({lead.reviewCount || 0} reviews)</span>
            </div>
          )}

          {/* Business Details */}
          {(enrichedData.employeeCount || enrichedData.yearEstablished || lead.priceLevel) && (
            <div className="grid grid-cols-3 gap-4 mb-6">
              {enrichedData.employeeCount && (
                <div className="text-center p-4 bg-[#ede9fe] rounded-xl">
                  <Users className="w-6 h-6 mx-auto text-[#6366f1] mb-2" />
                  <div className="text-sm font-medium text-[#1e1b4b]">{enrichedData.employeeCount}</div>
                  <div className="text-xs text-[#64748b]">Employees</div>
                </div>
              )}
              {enrichedData.yearEstablished && (
                <div className="text-center p-4 bg-[#fce7f3] rounded-xl">
                  <Building2 className="w-6 h-6 mx-auto text-[#ec4899] mb-2" />
                  <div className="text-sm font-medium text-[#1e1b4b]">{enrichedData.yearEstablished}</div>
                  <div className="text-xs text-[#64748b]">Established</div>
                </div>
              )}
              {lead.priceLevel && (
                <div className="text-center p-4 bg-[#dcfce7] rounded-xl">
                  <DollarSign className="w-6 h-6 mx-auto text-[#22c55e] mb-2" />
                  <div className="text-sm font-medium text-[#1e1b4b]">{lead.priceLevel}</div>
                  <div className="text-xs text-[#64748b]">Price Level</div>
                </div>
              )}
            </div>
          )}

          {/* Social Media */}
          {enrichedData.socialMedia && Object.values(enrichedData.socialMedia).some(Boolean) && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-[#64748b] mb-3">Social Media</h3>
              <div className="flex flex-wrap gap-2">
                {enrichedData.socialMedia.facebook && (
                  <a
                    href={enrichedData.socialMedia.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 bg-[#1877F2]/10 text-[#1877F2] rounded-xl hover:bg-[#1877F2]/20 transition font-medium text-sm"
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
                    className="flex items-center gap-2 px-4 py-2 bg-[#E4405F]/10 text-[#E4405F] rounded-xl hover:bg-[#E4405F]/20 transition font-medium text-sm"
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
                    className="flex items-center gap-2 px-4 py-2 bg-[#0A66C2]/10 text-[#0A66C2] rounded-xl hover:bg-[#0A66C2]/20 transition font-medium text-sm"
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
                    className="flex items-center gap-2 px-4 py-2 bg-[#1DA1F2]/10 text-[#1DA1F2] rounded-xl hover:bg-[#1DA1F2]/20 transition font-medium text-sm"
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
              <h3 className="text-sm font-semibold text-[#64748b] mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Opening Hours
              </h3>
              <div className="bg-[#f8fafc] rounded-xl p-4 space-y-1 text-sm border border-[#e8eef7]">
                {enrichedData.openingHours.map((hours, idx) => (
                  <div key={idx} className="text-[#1e1b4b]">{hours}</div>
                ))}
              </div>
            </div>
          )}

          {/* AI Summary */}
          <div className="border-t border-[#e8eef7] pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-[#1e1b4b] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#6366f1]" />
                AI Business Summary
              </h3>
              {!aiSummary && (
                <button
                  onClick={generateAISummary}
                  disabled={isLoadingAI}
                  className="px-4 py-2 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white text-sm font-medium rounded-xl hover:shadow-lg hover:shadow-purple-500/30 transition disabled:opacity-50 flex items-center gap-2"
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
              <div className="bg-gradient-to-br from-[#ede9fe] to-[#fce7f3] rounded-xl p-4 text-sm leading-relaxed text-[#1e1b4b]">
                {aiSummary}
              </div>
            ) : (
              <div className="bg-[#f8fafc] rounded-xl p-4 text-sm text-[#64748b] text-center border border-[#e8eef7]">
                Click &quot;Generate Summary&quot; to get AI-powered insights about this business.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#e8eef7] flex items-center justify-between bg-[#f8fafc]">
          <span className={`text-sm font-medium ${
            lead.enrichmentStatus === 'enriched' ? 'text-[#22c55e]' : 'text-[#94a3b8]'
          }`}>
            {lead.enrichmentStatus === 'enriched' ? '✓ Enriched' : 'Basic data only'}
          </span>
          
          <div className="flex items-center gap-2">
            <button
              onClick={openGoogleProfile}
              className="px-4 py-2 bg-white border border-[#e8eef7] font-medium rounded-xl hover:bg-[#f1f5f9] transition flex items-center gap-2 text-[#64748b]"
            >
              <ExternalLink className="w-4 h-4" />
              View on Google
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white font-medium rounded-xl hover:shadow-lg hover:shadow-purple-500/30 transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
