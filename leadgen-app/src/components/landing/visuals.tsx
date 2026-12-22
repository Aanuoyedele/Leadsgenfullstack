/* eslint-disable @next/next/no-img-element */
import { MapPin, Phone, Star, Search, LayoutDashboard, History, Download, Settings, BarChart3, Check, X } from 'lucide-react';

/* Presentational pieces for the landing page. Photos are free-to-use Pexels images served
   from their CDN; business names and numbers are illustrative sample content. */

/** Pexels CDN URL for a photo id at a given width (Pexels resizes and compresses server-side). */
export function px(id: number, w = 800, h?: number) {
  const size = h ? `&w=${w}&h=${h}&fit=crop` : `&w=${w}`;
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb${size}`;
}

export const PHOTOS = {
  shopOwner: 8475183, // smiling shopkeeper in apron at the door
  tailor: 38632982, // tailor at his machine in a textile workshop
  tailorKampala: 41123123,
  florist: 5414041, // florist on the phone
  floristBouquet: 5409689,
  mechanic: 39062397, // mechanic smiling by a van
  baker: 7966491, // baker holding bread
  barber: 19225142, // barber in his shop
  barberDoor: 8867313,
  cafeOwner: 4473399, // cafe owner at the entrance
  cleaner: 6195109,
  cleaners: 9462188,
  designer: 12662813, // web designer on a laptop in a cafe
  laptopWork: 3874620,
  handshake: 5439470,
  street: 15521843, // row of shops, Camden
} as const;

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex w-8 h-8 rounded-[10px] bg-[var(--primary)] items-center justify-center text-white ${className}`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M2 12L12 17L22 12" stroke="#E4562E" strokeWidth="2.2" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export interface SampleLead {
  name: string;
  niche: string;
  city: string;
  rating: number;
  reviews: number;
  fit: number;
  photo: number;
}

/** A real photo of an owner, with a small glass "lead" tag on top. */
export function OwnerPhotoCard({
  lead,
  className = '',
  tilt = 0,
  delay = 0,
}: {
  lead: SampleLead;
  className?: string;
  tilt?: number;
  delay?: number;
}) {
  return (
    <figure
      className={`float-slow relative overflow-hidden rounded-[24px] shadow-[0_30px_60px_-25px_rgba(20,40,25,0.6)] ring-1 ring-black/5 ${className}`}
      style={{ ['--tilt' as string]: `${tilt}deg`, animationDelay: `${delay}s` }}
    >
      <img src={px(lead.photo, 600, 760)} alt={`${lead.niche} owner`} className="h-full w-full object-cover" loading="lazy" />
      <figcaption className="absolute inset-x-2.5 bottom-2.5 glass-light rounded-[16px] p-2.5 text-left">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] font-semibold text-[#141a16] truncate">{lead.name}</p>
          <span className="shrink-0 rounded-[6px] bg-[var(--secondary)] px-1.5 py-0.5 text-[9px] font-semibold text-white">
            No site
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between text-[10px] text-black/60">
          <span className="flex items-center gap-1 truncate">
            <MapPin className="w-3 h-3 shrink-0" />
            {lead.city}
          </span>
          <span className="flex items-center gap-1 shrink-0">
            <Star className="w-3 h-3 fill-[#E4562E] text-[#E4562E]" />
            {lead.rating.toFixed(1)}
          </span>
        </div>
      </figcaption>
    </figure>
  );
}

/** Feature card: full-bleed photo with a glass panel describing what the product found. */
export function FeaturePhotoCard({
  photo,
  title,
  body,
  children,
}: {
  photo: number;
  title: [string, string];
  body: string;
  children: React.ReactNode;
}) {
  return (
    <article className="group relative overflow-hidden rounded-[28px] min-h-[460px] flex flex-col justify-end">
      <img
        src={px(photo, 900, 1100)}
        alt=""
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/0 via-black/10 to-black/75" aria-hidden />
      <div className="relative p-4">
        <div className="glass rounded-[20px] p-4 text-white">{children}</div>
        <div className="mt-4 px-1 pb-1 text-white">
          <h3 className="text-2xl">
            {title[0]} <span className="accent-serif !text-white">{title[1]}</span>
          </h3>
          <p className="mt-2 text-[13px] leading-relaxed text-white/85">{body}</p>
        </div>
      </div>
    </article>
  );
}

export function PresencePanel() {
  const rows = [
    { label: 'Website', ok: false, note: 'None found' },
    { label: 'Facebook page', ok: true, note: 'Active' },
    { label: 'Google reviews', ok: true, note: '4.8★ · 112' },
  ];
  return (
    <ul className="space-y-2 text-[12px]">
      {rows.map((r) => (
        <li key={r.label} className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <span className={`flex h-5 w-5 items-center justify-center rounded-[6px] ${r.ok ? 'bg-white/25' : 'bg-[var(--secondary)]'}`}>
              {r.ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
            </span>
            {r.label}
          </span>
          <span className="text-white/80">{r.note}</span>
        </li>
      ))}
    </ul>
  );
}

export function ScorePanel() {
  return (
    <div>
      <div className="flex items-end justify-between">
        <span className="text-[12px] text-white/80">Fit score</span>
        <span className="text-3xl font-light leading-none">92</span>
      </div>
      <div className="mt-3 h-2 rounded-full bg-white/25 overflow-hidden">
        <div className="h-full w-[92%] rounded-full bg-white" />
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 text-[10px]">
        {['Great reviews', 'No website', 'Open 6 yrs'].map((t) => (
          <span key={t} className="rounded-[6px] bg-white/20 px-2 py-0.5">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ContactPanel() {
  return (
    <div className="flex items-center gap-3">
      <img src={px(PHOTOS.florist, 120, 120)} alt="" className="h-11 w-11 rounded-[12px] object-cover ring-2 ring-white/50" loading="lazy" />
      <div className="min-w-0 text-[12px]">
        <p className="font-semibold">Owner · Bloom &amp; Stem</p>
        <p className="text-white/80 flex items-center gap-1">
          <Phone className="h-3 w-3" /> Mobile verified · email checked
        </p>
      </div>
    </div>
  );
}

/** "AI analyst" chat panel laid over a real photo of someone at work. */
export function AnalystPanel() {
  return (
    <div className="relative overflow-hidden rounded-[28px] min-h-[460px] p-4 sm:p-6 flex items-end">
      <img src={px(PHOTOS.designer, 1000, 1100)} alt="Web designer working on a laptop in a cafe" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" aria-hidden />
      <div className="relative glass rounded-[22px] p-4 sm:p-5 text-white w-full">
        <div className="flex items-center gap-2 text-[13px] font-medium">
          <span className="w-2 h-2 rounded-full bg-[#7CFF9B]" /> AI Analyst — Active session
        </div>
        <div className="mt-3 space-y-2.5 text-[12px] leading-relaxed">
          <p className="text-white/75">› Checking “Bright Path Cleaning”, Salford…</p>
          <p>
            <span className="font-semibold text-[#ffd2c2]">AI ·</span> No website. Facebook page active, 4.9★ from
            38 reviews. Bookings by phone only.
          </p>
          <div className="rounded-[12px] bg-[rgba(55,95,68,0.8)] border border-white/20 p-3">
            <span className="font-semibold">Pitch angle:</span> a one-page booking site with reviews and a quote
            form.
          </div>
        </div>
      </div>
    </div>
  );
}

/** A miniature of the app, framed on a real photo. */
export function DashboardMock() {
  const nav = [LayoutDashboard, Search, BarChart3, History, Download, Settings];
  const bars = [32, 48, 40, 64, 58, 76, 70, 88, 82, 96];
  const recent = [
    { n: 'Oakline Joinery', p: PHOTOS.mechanic },
    { n: 'Bloom & Stem', p: PHOTOS.floristBouquet },
    { n: 'Kwik Fix Auto', p: PHOTOS.barber },
  ];
  return (
    <div className="relative overflow-hidden rounded-[32px] p-3 sm:p-6 md:p-12">
      <img src={px(PHOTOS.laptopWork, 1600, 1000)} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
      <div className="absolute inset-0 bg-[rgba(30,45,35,0.35)]" aria-hidden />
      <div className="relative rounded-[22px] bg-white/92 backdrop-blur shadow-2xl overflow-hidden flex">
        <aside className="hidden sm:flex w-14 flex-col items-center gap-3 py-5 border-r border-black/5 bg-[#f6f7f5]">
          <Logo className="w-8 h-8" />
          {nav.map((Icon, i) => (
            <span
              key={i}
              className={`w-9 h-9 rounded-[10px] flex items-center justify-center ${
                i === 0 ? 'bg-[var(--primary)] text-white' : 'text-black/40'
              }`}
            >
              <Icon className="w-4 h-4" />
            </span>
          ))}
        </aside>
        <div className="flex-1 p-4 sm:p-6 min-w-0">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[15px] sm:text-lg font-medium">Welcome back 👋</p>
              <p className="text-[11px] text-black/50">Your pipeline at a glance</p>
            </div>
            <span className="hidden sm:inline-flex rounded-[12px] bg-[var(--primary)] px-3 py-1.5 text-[11px] text-white">
              + New search
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
            {[
              ['Leads found', '1,284'],
              ['No website', '612'],
              ['Emails found', '418'],
              ['Credits', 'Unlimited'],
            ].map(([k, v]) => (
              <div key={k} className="rounded-[14px] border border-black/5 bg-white p-3">
                <p className="text-[10px] text-black/50">{k}</p>
                <p className="text-base sm:text-xl font-medium mt-1 tabular-nums">{v}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div className="lg:col-span-2 rounded-[14px] border border-black/5 bg-white p-3">
              <p className="text-[11px] text-black/50">Leads per search</p>
              <div className="mt-3 h-24 sm:h-32 flex items-end gap-1.5">
                {bars.map((h, i) => (
                  <div
                    key={i}
                    className={`flex-1 rounded-t-[4px] ${i === bars.length - 1 ? 'bg-[var(--secondary)]' : 'bg-[var(--primary)]/80'}`}
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
            <div className="rounded-[14px] border border-black/5 bg-white p-3">
              <p className="text-[11px] text-black/50">Recent leads</p>
              <ul className="mt-2 space-y-2">
                {recent.map(({ n, p }) => (
                  <li key={n} className="flex items-center gap-2 text-[12px]">
                    <img src={px(p, 80, 80)} alt="" className="h-7 w-7 rounded-[8px] object-cover" loading="lazy" />
                    <span className="truncate flex-1">{n}</span>
                    <span className="rounded-[6px] bg-[rgba(228,86,46,0.12)] px-1.5 py-0.5 text-[10px] text-[#c9461f]">
                      no site
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
