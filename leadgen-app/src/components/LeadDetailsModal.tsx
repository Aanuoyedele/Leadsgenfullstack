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
  DollarSign,
  Youtube,
  Music2,
  MessageCircle,
  Landmark,
  ShieldAlert,
  UserRound,
  CalendarCheck,
  Copy,
  Check,
  AlertTriangle,
  Search
} from 'lucide-react';
import WhatsAppButton from '@/components/WhatsAppButton';
import {
  ResearchFields,
  PRIORITY,
  WEBSITE_NEED,
  MATCH_CONFIDENCE,
  TRADING_STATUS,
  ADDRESS_TYPE,
  BOOKING_PLATFORM,
} from '@/components/research';

const CONTACT_RULES: Record<string, { label: string; tone: string; detail: string }> = {
  ok: {
    label: 'OK to cold email',
    tone: 'text-[#2f7d4f] bg-[#e6f0ea]',
    detail: 'Business email is permitted. Identify yourself and include an unsubscribe option.',
  },
  consent_required: {
    label: 'Consent required',
    tone: 'text-[#a33636] bg-[#f6e6e6]',
    detail: 'UK sole trader or partnership: PECR requires prior consent for marketing email. Call or write instead.',
  },
  published_only: {
    label: 'Published address only',
    tone: 'text-[#9a6f16] bg-[#fcece6]',
    detail: 'Only email an address the business published itself, about its business, with an unsubscribe link.',
  },
  check_entity: {
    label: 'Check legal form',
    tone: 'text-[#9a6f16] bg-[#fcece6]',
    detail: 'UK business of unknown legal form: email only if it is a limited company or LLP.',
  },
};

const ENTITY_LABELS: Record<string, string> = {
  company: 'Company',
  sole_trader: 'Sole trader',
  partnership: 'Partnership',
  trust: 'Trust',
  other: 'Other',
};

const EMAIL_SOURCE_LABELS: Record<string, string> = {
  website: 'from their website',
  directory: 'from the listing',
  hunter: 'via Hunter',
};

interface Lead extends ResearchFields {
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
  /** Score the list shows; equals aiScore once enriched, a fallback before. */
  qualityScore?: number;
  scoreReasons?: Array<{ label: string; points: number }> | null;
  emailStatus?: 'valid' | 'risky' | 'invalid' | 'unknown' | null;
  emailType?: 'personal' | 'role' | null;
  emailSource?: string | null;
  country?: string | null;
  entityType?: string | null;
  registrationNumber?: string | null;
  incorporatedOn?: string | null;
  decisionMakers?: Array<{ name: string; role?: string; email?: string; appointedOn?: string }> | null;
  contactRestriction?: string | null;
  source?: string;
  sourceUrl?: string | null;
  enrichmentStatus: string;
  placeId?: string;
  // Additional enriched data
  openingHours?: string[];
  priceLevel?: string;
  businessType?: string;
  socialMedia?: SocialLinks;
  // Shape returned by the API: leads.service.ts includes the latest enrichment.
  enrichments?: Array<{ socialLinks?: SocialLinks | null }>;
  aiSummary?: string;
  employeeCount?: string;
  yearEstablished?: string;
}

type SocialLinks = Partial<Record<SocialPlatform, string>>;

type SocialPlatform =
  | 'instagram'
  | 'facebook'
  | 'whatsapp'
  | 'tiktok'
  | 'linkedin'
  | 'twitter'
  | 'youtube';

// Outreach-first ordering: the channels you'd actually DM come before the rest.
const SOCIAL_CHANNELS: Array<{
  key: SocialPlatform;
  label: string;
  color: string;
  Icon: typeof Facebook;
}> = [
  { key: 'instagram', label: 'Instagram', color: '#E4405F', Icon: Instagram },
  { key: 'whatsapp', label: 'WhatsApp', color: '#25D366', Icon: MessageCircle },
  { key: 'facebook', label: 'Facebook', color: '#1877F2', Icon: Facebook },
  { key: 'tiktok', label: 'TikTok', color: '#010101', Icon: Music2 },
  { key: 'linkedin', label: 'LinkedIn', color: '#0A66C2', Icon: Linkedin },
  { key: 'twitter', label: 'X / Twitter', color: '#1DA1F2', Icon: Twitter },
  { key: 'youtube', label: 'YouTube', color: '#FF0000', Icon: Youtube },
];

interface LeadDetailsModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function LeadDetailsModal({ lead, isOpen, onClose }: LeadDetailsModalProps) {
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [lastLeadId, setLastLeadId] = useState<string | null>(null);

  // Reset AI summary when lead changes
  if (lead && lead.id !== lastLeadId) {
    setLastLeadId(lead.id);
    setAiSummary(lead.aiSummary || null);
  }

  // The API nests socials under the newest enrichment record; fall back to the
  // flat `socialMedia` field for callers that pre-normalise it.
  const enrichedData = lead ? {
    socialMedia: lead.socialMedia ?? lead.enrichments?.[0]?.socialLinks ?? undefined,
    employeeCount: lead.employeeCount,
    yearEstablished: lead.yearEstablished,
    openingHours: lead.openingHours,
  } : {};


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
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-2xl flex flex-col max-h-[92vh] max-h-[92dvh] sm:max-h-[90vh] overflow-hidden shadow-2xl rounded-t-[24px] sm:rounded-[24px] pb-[env(safe-area-inset-bottom)] sm:pb-0">
        {/* Header */}
        <div className="shrink-0 p-4 sm:p-6 border-b border-black/[0.05] flex items-start justify-between gap-3 bg-white">
          <div className="flex-1 pr-4">
            <button 
              onClick={openGoogleProfile}
              className="group"
            >
              <h2 className="text-[22px] font-medium tracking-tight text-left text-[#141a16] group-hover:text-primary transition flex items-center gap-2">
                {lead.name}
                <ExternalLink className="w-5 h-5 opacity-0 group-hover:opacity-100 transition" />
              </h2>
            </button>
            {lead.category && (
              <p className="text-primary font-medium mt-1">{lead.category}</p>
            )}
            {(() => {
              const score = lead.aiScore ?? lead.qualityScore;
              if (score == null) return null;
              return (
                <span className={`inline-block mt-2 rounded-full px-3 py-1 text-[13px] font-medium tabular-nums ${
                  score >= 70
                    ? 'bg-[#e6f0ea] text-[#2f7d4f]'
                    : score >= 45
                    ? 'bg-[#f3ecd9] text-[#9a6f16]'
                    : 'bg-[#f6f7f5] text-[#5c665f]'
                }`}>
                  Prospect score: {score}/100
                </span>
              );
            })()}
          </div>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f1f3ef] transition text-black/55 hover:text-black"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 min-h-0 p-4 sm:p-6 overflow-y-auto overscroll-contain">
          <ResearchSection lead={lead} />

          {lead.scoreReasons && lead.scoreReasons.length > 0 && (
            <div className="mb-6 rounded-[18px] border border-black/[0.06] p-4">
              <div className="eyebrow text-[#5c665f] mb-3">Why this score</div>
              <ul className="space-y-1.5">
                {lead.scoreReasons.map((r) => (
                  <li key={r.label} className="flex items-center justify-between gap-4 text-sm">
                    <span className="text-[#14201a]">{r.label}</span>
                    <span
                      className={`tabular-nums font-semibold ${
                        r.points > 0 ? 'text-[#2f7d4f]' : 'text-[#a33636]'
                      }`}
                    >
                      {r.points > 0 ? '+' : ''}
                      {r.points}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Contact Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {lead.address && (
              <a
                href={`https://www.google.com/maps/search/${encodeURIComponent(lead.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 p-4 rounded-[16px] bg-[#f6f7f4] hover:bg-[#eef0ec] transition"
              >
                <MapPin className="w-5 h-5 text-[#5c665f] mt-0.5" />
                <div>
                  <div className="text-xs text-[#8a938c] mb-1">Address</div>
                  <div className="text-sm text-[#14201a]">{lead.address}</div>
                </div>
              </a>
            )}
            
            {lead.phone && (
              <a
                href={`tel:${lead.phone}`}
                className="flex items-start gap-3 p-4 rounded-[16px] bg-[rgba(55,95,68,0.08)] hover:bg-[rgba(55,95,68,0.14)] transition"
              >
                <Phone className="w-5 h-5 text-[#2f7d4f] mt-0.5" />
                <div>
                  <div className="text-xs text-[#5c665f] mb-1">Phone</div>
                  <div className="text-sm font-medium text-[#2f7d4f]">{lead.phone}</div>
                </div>
              </a>
            )}

            <WhatsAppButton phone={lead.phone} country={lead.country} address={lead.address} name={lead.tradingName || lead.name} variant="card" />

            {lead.email && (
              <a
                href={`mailto:${lead.email}`}
                className="flex items-start gap-3 p-4 rounded-[16px] bg-[rgba(228,86,46,0.08)] hover:bg-[rgba(228,86,46,0.14)] transition"
              >
                <Mail className="w-5 h-5 text-[#e4562e] mt-0.5" />
                <div>
                  <div className="text-xs text-[#5c665f] mb-1">
                    Email
                    {lead.emailStatus === 'valid' && (
                      <span className="ml-2 text-[#2f7d4f] font-semibold">
                        ✓ domain accepts mail{lead.emailType === 'role' ? ' · generic inbox' : ''}
                      </span>
                    )}
                    {lead.emailStatus === 'risky' && (
                      <span className="ml-2 text-[#9a6f16] font-semibold">unverified domain</span>
                    )}
                    {lead.emailSource && EMAIL_SOURCE_LABELS[lead.emailSource] && (
                      <span className="ml-2 text-[#8a938c]">{EMAIL_SOURCE_LABELS[lead.emailSource]}</span>
                    )}
                  </div>
                  <div className="text-sm font-medium text-[#e4562e] break-all">{lead.email}</div>
                </div>
              </a>
            )}

            {lead.website && (
              <a
                href={lead.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 p-4 rounded-[16px] bg-[#f6f7f4] hover:bg-[#eef0ec] transition"
              >
                <Globe className="w-5 h-5 text-primary mt-0.5" />
                <div>
                  <div className="text-xs text-[#5c665f] mb-1">Website</div>
                  <div className="text-sm font-medium text-primary truncate max-w-[200px]">
                    {lead.website.replace(/^https?:\/\//, '')}
                  </div>
                </div>
              </a>
            )}
          </div>

          {/* Registry & compliance */}
          {(lead.contactRestriction || lead.registrationNumber || lead.entityType) && (
            <div className="mb-6 rounded-[18px] border border-black/[0.06] p-4 space-y-3">
              {lead.contactRestriction && CONTACT_RULES[lead.contactRestriction] && (
                <div className="flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-[#5c665f] mt-0.5 shrink-0" />
                  <div>
                    <span className={`inline-block px-2 py-0.5 text-xs font-semibold ${CONTACT_RULES[lead.contactRestriction].tone}`}>
                      {CONTACT_RULES[lead.contactRestriction].label}
                    </span>
                    <p className="text-xs text-[#5c665f] mt-1">{CONTACT_RULES[lead.contactRestriction].detail}</p>
                  </div>
                </div>
              )}
              {(lead.registrationNumber || lead.entityType || lead.incorporatedOn) && (
                <div className="flex items-start gap-3">
                  <Landmark className="w-5 h-5 text-[#5c665f] mt-0.5 shrink-0" />
                  <div className="text-sm text-[#14201a] space-y-0.5">
                    {lead.entityType && <div>{ENTITY_LABELS[lead.entityType] ?? lead.entityType}</div>}
                    {lead.registrationNumber && (
                      <div>
                        {lead.sourceUrl ? (
                          <a href={lead.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                            {lead.registrationNumber}
                          </a>
                        ) : (
                          lead.registrationNumber
                        )}
                      </div>
                    )}
                    {lead.incorporatedOn && (
                      <div className="text-[#5c665f]">
                        Registered {new Date(lead.incorporatedOn).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Decision makers */}
          {lead.decisionMakers && lead.decisionMakers.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-[#5c665f] mb-3">Decision makers</h3>
              <ul className="space-y-2">
                {lead.decisionMakers.map((d) => (
                  <li key={d.name} className="flex items-start gap-3 p-3 rounded-[14px] bg-[#f6f7f4]">
                    <UserRound className="w-5 h-5 text-[#5c665f] mt-0.5 shrink-0" />
                    <div className="text-sm">
                      <div className="font-medium text-[#14201a]">{d.name}</div>
                      {d.role && <div className="text-xs text-[#5c665f]">{d.role}</div>}
                      {d.email && (
                        <a href={`mailto:${d.email}`} className="text-xs text-primary hover:underline break-all">{d.email}</a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Rating */}
          {lead.rating && (
            <div className="flex items-center gap-3 p-4 rounded-[16px] bg-[#f6f7f4] mb-6">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-5 h-5 ${
                      star <= Math.round(Number(lead.rating))
                        ? 'text-[#9a6f16] fill-[#9a6f16]'
                        : 'text-[#e3e6e2]'
                    }`}
                  />
                ))}
              </div>
              <span className="font-semibold text-[#14201a]">{Number(lead.rating).toFixed(1)}</span>
              <span className="text-[#5c665f]">({lead.reviewCount || 0} reviews)</span>
            </div>
          )}

          {/* Business Details */}
          {(enrichedData.employeeCount || enrichedData.yearEstablished || lead.priceLevel) && (
            <div className="grid grid-cols-3 gap-4 mb-6">
              {enrichedData.employeeCount && (
                <div className="text-center p-4 rounded-[16px] bg-[#f6f7f4]">
                  <Users className="w-6 h-6 mx-auto text-primary mb-2" />
                  <div className="text-sm font-medium text-[#14201a]">{enrichedData.employeeCount}</div>
                  <div className="text-xs text-[#5c665f]">Employees</div>
                </div>
              )}
              {enrichedData.yearEstablished && (
                <div className="text-center p-4 rounded-[16px] bg-[rgba(228,86,46,0.08)]">
                  <Building2 className="w-6 h-6 mx-auto text-[#e4562e] mb-2" />
                  <div className="text-sm font-medium text-[#14201a]">{enrichedData.yearEstablished}</div>
                  <div className="text-xs text-[#5c665f]">Established</div>
                </div>
              )}
              {lead.priceLevel && (
                <div className="text-center p-4 rounded-[16px] bg-[rgba(55,95,68,0.08)]">
                  <DollarSign className="w-6 h-6 mx-auto text-[#2f7d4f] mb-2" />
                  <div className="text-sm font-medium text-[#14201a]">{lead.priceLevel}</div>
                  <div className="text-xs text-[#5c665f]">Price Level</div>
                </div>
              )}
            </div>
          )}

          {/* Social Media */}
          {enrichedData.socialMedia && Object.values(enrichedData.socialMedia).some(Boolean) && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-[#5c665f] mb-3">Social Media</h3>
              <div className="flex flex-wrap gap-2">
                {SOCIAL_CHANNELS.map(({ key, label, color, Icon }) => {
                  const href = enrichedData.socialMedia?.[key];
                  if (!href) return null;
                  return (
                    <a
                      key={key}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color, backgroundColor: `${color}1a` }}
                      className="flex items-center gap-2 px-4 py-2 hover:opacity-80 transition font-medium text-sm"
                    >
                      <Icon className="w-4 h-4" />
                      {label}
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Opening Hours */}
          {enrichedData.openingHours && enrichedData.openingHours.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-[#5c665f] mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Opening Hours
              </h3>
              <div className="rounded-[16px] bg-[#f6f7f4] p-4 space-y-1 text-sm">
                {enrichedData.openingHours.map((hours, idx) => (
                  <div key={idx} className="text-[#14201a]">{hours}</div>
                ))}
              </div>
            </div>
          )}

          {/* Business summary — only shown when enrichment actually produced one */}
          {aiSummary && (
            <div className="border-t border-black/[0.05] pt-6">
              <h3 className="text-sm font-semibold text-[#5c665f] mb-3">Business summary</h3>
              <div className="rounded-[16px] bg-[#f6f7f4] p-4 text-sm leading-relaxed text-[#141a16]">
                {aiSummary}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 p-4 border-t border-black/[0.05] flex items-center justify-between gap-2 bg-white">
          <span className={`text-sm font-medium ${
            lead.enrichmentStatus === 'enriched' ? 'text-[#2f7d4f]' : 'text-[#8a938c]'
          }`}>
            {lead.enrichmentStatus === 'enriched' ? '✓ Enriched' : 'Basic data only'}
          </span>
          
          <div className="flex items-center gap-2">
            <button
              onClick={openGoogleProfile}
              className="btn-outline"
            >
              <ExternalLink className="w-4 h-4" />
              View on Google
            </button>
            <button
              onClick={onClose}
              className="btn-primary"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ResearchFact({ label, value, warn }: { label: string; value?: string | null; warn?: boolean }) {
  if (!value) return null;
  return (
    <div className="min-w-0">
      <div className="text-[12px] text-[#5c665f]">{label}</div>
      <div className={`text-sm font-medium break-words ${warn ? 'text-[#9a6f16]' : 'text-[#14201a]'}`}>{value}</div>
    </div>
  );
}

function ResearchSection({ lead }: { lead: Lead }) {
  const [copied, setCopied] = useState(false);
  const r = lead.research ?? {};
  const hasAny =
    lead.priority || lead.tradingName || lead.pitchAngle || lead.websiteNeed || r.note || r.evidence;
  if (!hasAny) return null;

  const pr = lead.priority ? PRIORITY[lead.priority] : null;
  const match = lead.matchConfidence ? MATCH_CONFIDENCE[lead.matchConfidence] : null;
  const showTradingAddress = lead.tradingAddress && lead.tradingAddress !== lead.address;

  const copyPitch = async () => {
    if (!lead.pitchAngle) return;
    try {
      await navigator.clipboard.writeText(lead.pitchAngle);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="mb-6 rounded-[18px] border border-black/[0.06] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="eyebrow text-[#5c665f]">Research</div>
        {pr && (
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-[13px] font-medium ${pr.cls}`}>{pr.label}</span>
            <span className="text-[12px] text-[#5c665f] max-sm:hidden">{pr.hint}</span>
          </div>
        )}
      </div>

      {r.skipReason && (
        <div className="flex items-start gap-2 rounded-xl bg-[#f6e6e6] p-3 text-sm text-[#a33636]">
          <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{r.skipReason}</span>
        </div>
      )}

      {match?.warn && (
        <div className="flex items-start gap-2 rounded-xl bg-[#fcece6] p-3 text-sm text-[#9a6f16]">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>Match is {match.label.toLowerCase()}. Check this is the same business before you pitch.</span>
        </div>
      )}

      {lead.pitchAngle && (
        <div className="rounded-xl bg-[rgba(55,95,68,0.08)] p-3">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[12px] font-medium text-[#375F44]">Pitch angle</span>
            <button
              onClick={copyPitch}
              className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[12px] text-[#375F44] hover:bg-[#f1f3ef]"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="text-sm text-[#14201a]">{lead.pitchAngle}</p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <ResearchFact label="Trades as" value={lead.tradingName && lead.tradingName !== lead.name ? lead.tradingName : null} />
        <ResearchFact label="Trading address" value={showTradingAddress ? lead.tradingAddress : null} />
        <ResearchFact label="Website need" value={lead.websiteNeed ? WEBSITE_NEED[lead.websiteNeed] ?? lead.websiteNeed : null} />
        <ResearchFact label="Trading status" value={lead.tradingStatus ? TRADING_STATUS[lead.tradingStatus] ?? lead.tradingStatus : null} />
        <ResearchFact label="Match confidence" value={match?.label} warn={match?.warn} />
        <ResearchFact
          label="Registered address"
          value={lead.registeredAddressType ? ADDRESS_TYPE[lead.registeredAddressType] ?? lead.registeredAddressType : null}
        />
        <ResearchFact label="Company status" value={r.companyStatus} />
        <ResearchFact label="Reviews" value={r.reviews} />
        <ResearchFact label="Hours" value={r.hours} />
      </div>

      {lead.bookingUrl && (
        <a
          href={lead.bookingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 rounded-xl bg-[#f6f7f4] p-3 text-sm text-[#14201a] hover:bg-[#eef0eb]"
        >
          <CalendarCheck className="w-4 h-4 text-[#375F44] shrink-0" />
          <span className="min-w-0 truncate">
            Books through {BOOKING_PLATFORM[lead.bookingPlatform ?? 'other'] ?? 'a booking page'} (not a website)
          </span>
          <ExternalLink className="w-3.5 h-3.5 ml-auto shrink-0 text-black/40" />
        </a>
      )}

      {r.note && (
        <div>
          <div className="text-[12px] text-[#5c665f] mb-0.5">Note</div>
          <p className="text-sm text-[#14201a]">{r.note}</p>
        </div>
      )}
      {r.evidence && (
        <div>
          <div className="text-[12px] text-[#5c665f] mb-0.5">Evidence</div>
          <p className="text-sm text-[#14201a] whitespace-pre-line">{r.evidence}</p>
        </div>
      )}
      {r.companyNotes && (
        <div>
          <div className="text-[12px] text-[#5c665f] mb-0.5">Companies House notes</div>
          <p className="text-sm text-[#14201a]">{r.companyNotes}</p>
        </div>
      )}
      {r.sources && r.sources.length > 0 && (
        <div>
          <div className="flex items-center gap-1 text-[12px] text-[#5c665f] mb-1">
            <Search className="w-3.5 h-3.5" /> Where we looked
          </div>
          <div className="flex flex-wrap gap-1.5">
            {r.sources.map((src) => (
              <span key={src} className="rounded-full bg-[#f1f3ef] px-2.5 py-1 text-[12px] text-[#3b463f] break-all">
                {src}
              </span>
            ))}
          </div>
        </div>
      )}
      {lead.researchedAt && (
        <div className="text-[12px] text-black/40">
          Researched {new Date(lead.researchedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
        </div>
      )}
    </div>
  );
}
