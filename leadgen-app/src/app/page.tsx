/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import {
  ArrowUpRight,
  Check,
  MapPin,
  Landmark,
  Building2,
  Compass,
  AtSign,
  BookOpen,
  BadgeCheck,
  MailCheck,
  Star,
} from 'lucide-react';
import LandingNav from '@/components/landing/LandingNav';
import {
  AnalystPanel,
  ContactPanel,
  DashboardMock,
  FeaturePhotoCard,
  Logo,
  OwnerPhotoCard,
  PHOTOS,
  PresencePanel,
  px,
  SampleLead,
  ScorePanel,
} from '@/components/landing/visuals';

/* All businesses below are illustrative sample data, not real listings. */
const HERO_LEADS: SampleLead[] = [
  { name: 'Corner Store', niche: 'Grocery', city: 'Leeds, GB', rating: 4.7, reviews: 112, fit: 84, photo: PHOTOS.shopOwner },
  { name: 'Ade Couture', niche: 'Tailor', city: 'Lagos, NG', rating: 4.9, reviews: 64, fit: 90, photo: PHOTOS.tailor },
  { name: 'Bloom & Stem', niche: 'Florist', city: 'Bristol, GB', rating: 4.8, reviews: 47, fit: 88, photo: PHOTOS.florist },
  { name: 'Kwik Fix Auto', niche: 'Mechanic', city: 'Toronto, CA', rating: 4.6, reviews: 29, fit: 86, photo: PHOTOS.mechanic },
  { name: 'Golden Crust', niche: 'Bakery', city: 'Perth, AU', rating: 5.0, reviews: 21, fit: 92, photo: PHOTOS.baker },
];

const TICKER = [
  ['Cleaners', 'Manchester', 'GB'],
  ['Barbers', 'Houston', 'US'],
  ['Mobile mechanics', 'Toronto', 'CA'],
  ['Painters', 'Brisbane', 'AU'],
  ['Tailors', 'Lagos', 'NG'],
  ['Landscapers', 'Dublin', 'IE'],
  ['Nail salons', 'Auckland', 'NZ'],
  ['Removals', 'Dubai', 'AE'],
  ['Dog groomers', 'Bristol', 'GB'],
  ['Locksmiths', 'Phoenix', 'US'],
];

const SOURCES = [
  { name: 'Google Maps', Icon: MapPin },
  { name: 'Companies House', Icon: Landmark },
  { name: 'ABN Lookup', Icon: Building2 },
  { name: 'Foursquare', Icon: Compass },
  { name: 'Hunter.io', Icon: AtSign },
  { name: 'Yellow Pages', Icon: BookOpen },
  { name: 'BBB', Icon: BadgeCheck },
  { name: 'Email checks', Icon: MailCheck },
];

const TABLE = [
  { name: 'Bright Path Cleaning', niche: 'Cleaners', city: 'Salford, GB', rating: 4.9, reviews: 38, site: 'None', fit: 92, contact: 'Owner + mobile', photo: PHOTOS.cleaner },
  { name: 'Fade Lab Barbers', niche: 'Barbers', city: 'Leeds, GB', rating: 4.7, reviews: 112, site: 'Facebook only', fit: 84, contact: 'Phone + email', photo: PHOTOS.barber },
  { name: 'Kwik Fix Auto', niche: 'Mechanics', city: 'Austin, US', rating: 5.0, reviews: 21, site: 'None', fit: 90, contact: 'Phone', photo: PHOTOS.mechanic },
  { name: 'Bloom & Stem', niche: 'Florist', city: 'Perth, AU', rating: 4.8, reviews: 47, site: 'Instagram only', fit: 86, contact: 'Owner + email', photo: PHOTOS.floristBouquet },
  { name: 'Ade Couture', niche: 'Tailor', city: 'Lagos, NG', rating: 4.6, reviews: 64, site: 'None', fit: 88, contact: 'WhatsApp', photo: PHOTOS.tailorKampala },
  { name: 'Golden Crust', niche: 'Bakery', city: 'Toronto, CA', rating: 4.5, reviews: 29, site: 'Outdated', fit: 71, contact: 'Phone + email', photo: PHOTOS.baker },
];

const FEATURES = [
  {
    title: ['No-website', 'Detection'] as [string, string],
    body: 'Spot businesses with no site, or only a Facebook or Instagram page, before you pick up the phone.',
    photo: PHOTOS.cafeOwner,
    Panel: PresencePanel,
  },
  {
    title: ['Lead', 'Fit Scoring'] as [string, string],
    body: 'Every lead is scored on reviews, rating, age and online presence, so the best prospects come first.',
    photo: PHOTOS.barber,
    Panel: ScorePanel,
  },
  {
    title: ['Decision-maker', 'Contacts'] as [string, string],
    body: 'Owners and directors from official registries, with verified phones and personal emails where they exist.',
    photo: PHOTOS.floristBouquet,
    Panel: ContactPanel,
  },
];

const COMPLIANCE = [
  'UK sole traders flagged as consent-required',
  'Published-contact-only rules for Canada and Australia',
  'Emails checked before you send',
  'Directors sourced from official registries',
];

const ANALYST = ['Website audit', 'Social media research', 'Email verification', 'Fit scoring', 'Pitch angle for every lead'];

function SectionTag({ children }: { children: React.ReactNode }) {
  return <span className="landing-tag">{children}</span>;
}

function CtaButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="landing-btn landing-btn-dark">
      {children}
      <span className="landing-btn-arrow">
        <ArrowUpRight className="w-4 h-4" />
      </span>
    </Link>
  );
}

export default function LandingPage() {
  return (
    <div id="top" className="landing min-h-screen overflow-x-hidden">
      <div className="mx-auto max-w-[1400px] md:p-3">
        <div className="landing-guides relative md:rounded-[36px] md:border md:border-black/5 bg-[var(--paper)] overflow-hidden">
          <LandingNav />

          {/* ── Hero ─────────────────────────────────────────────── */}
          <section className="relative px-5 pt-8 md:pt-12 text-center">
            <div className="flex justify-center">
              <span className="landing-pill">
                <span className="flex -space-x-1.5">
                  {['#375F44', '#E4562E', '#8DB26A'].map((c) => (
                    <span key={c} className="w-5 h-5 rounded-full border-2 border-white" style={{ background: c }} />
                  ))}
                </span>
                Leads from 8 countries, 6 data sources
              </span>
            </div>
            <h1 className="mt-6 text-[34px] leading-[1.08] sm:text-6xl md:text-7xl">
              Find Clients Smarter,
              <br />
              Faster &amp; <span className="accent-serif">Without Guesswork</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-[14px] sm:text-[15px] leading-relaxed text-black/60">
              Discover local businesses that have no website, see their reviews and phone numbers, reach the
              owner, and pitch them a site before anyone else does.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <CtaButton href="/auth/login?mode=register">Start finding leads</CtaButton>
              <a href="#leads" className="landing-btn landing-btn-light">
                See sample leads
              </a>
            </div>

            {/* Real owners on a real street */}
            <div className="relative mt-10 md:mt-14 -mx-5 h-[440px] sm:h-[480px] md:h-[520px] overflow-hidden">
              <img src={px(PHOTOS.street, 1800, 900)} alt="" className="absolute inset-0 h-full w-full object-cover scale-110 blur-[7px]" />
              <div className="absolute inset-0 bg-gradient-to-b from-[var(--paper)] via-[rgba(244,242,236,0.55)] to-[rgba(20,30,22,0.35)]" aria-hidden />
              <div className="absolute inset-x-0 bottom-0 top-10 mx-auto max-w-6xl px-4">
                <div className="flex h-full items-end justify-center gap-3 md:gap-5 pb-8">
                  <OwnerPhotoCard lead={HERO_LEADS[0]} tilt={-4} className="hidden md:block w-[180px] h-[240px] mb-10" />
                  <OwnerPhotoCard lead={HERO_LEADS[1]} tilt={-2} delay={0.8} className="hidden sm:block w-[200px] h-[280px] mb-2" />
                  <OwnerPhotoCard lead={HERO_LEADS[2]} delay={0.3} className="w-[240px] h-[330px] sm:w-[230px] sm:h-[320px] mb-6" />
                  <OwnerPhotoCard lead={HERO_LEADS[3]} tilt={2} delay={1.4} className="hidden sm:block w-[200px] h-[280px] mb-2" />
                  <OwnerPhotoCard lead={HERO_LEADS[4]} tilt={4} delay={1} className="hidden md:block w-[180px] h-[240px] mb-10" />
                </div>
              </div>
            </div>
          </section>

          {/* ── Ticker ───────────────────────────────────────────── */}
          <div className="relative border-y border-black/5 bg-white/70 py-3 overflow-hidden">
            <div className="marquee-track gap-8 text-[11px] font-mono uppercase tracking-wide">
              {[...TICKER, ...TICKER].map(([niche, city, cc], i) => (
                <span key={i} className="flex items-center gap-2 whitespace-nowrap">
                  <span className="font-semibold text-black/80">{niche}</span>
                  <span className="text-black/45">{city}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      i % 3 === 1 ? 'bg-[rgba(228,86,46,0.12)] text-[#c9461f]' : 'bg-[rgba(55,95,68,0.1)] text-[var(--primary)]'
                    }`}
                  >
                    {cc}
                  </span>
                </span>
              ))}
            </div>
          </div>

          {/* ── Sources ──────────────────────────────────────────── */}
          <section id="sources" className="mx-auto max-w-6xl px-5 md:px-8 py-14 md:py-20 grid gap-8 lg:grid-cols-[1fr_2fr] items-center">
            <h2 className="text-3xl md:text-[34px] leading-tight">
              Built on Data Sources
              <br />
              You Can <span className="accent-serif">Trust</span>
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {SOURCES.map(({ name, Icon }) => (
                <div
                  key={name}
                  className="flex items-center justify-center gap-2 rounded-[14px] border border-black/10 bg-white/70 px-3 py-3.5 text-[13px] font-mono text-black/75"
                >
                  <Icon className="w-4 h-4 shrink-0 text-[var(--primary)]" />
                  <span className="truncate">{name}</span>
                </div>
              ))}
            </div>
          </section>

          {/* ── Features ─────────────────────────────────────────── */}
          <section id="features" className="mx-auto max-w-6xl px-5 md:px-8 pb-16 md:pb-24">
            <div className="text-center">
              <SectionTag>Platform features</SectionTag>
              <h2 className="mt-4 text-3xl sm:text-4xl md:text-5xl leading-tight">
                Everything You Need to
                <br />
                Win <span className="accent-serif">New Clients</span>
              </h2>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {FEATURES.map(({ title, body, photo, Panel }) => (
                <FeaturePhotoCard key={title[1]} photo={photo} title={title} body={body}>
                  <Panel />
                </FeaturePhotoCard>
              ))}
            </div>
          </section>

          {/* ── Lead table ───────────────────────────────────────── */}
          <section id="leads" className="mx-auto max-w-6xl px-5 md:px-8 pb-16 md:pb-24">
            <div className="text-center">
              <SectionTag>Live results</SectionTag>
              <h2 className="mt-4 text-3xl sm:text-4xl md:text-5xl leading-tight">
                Real-Time Lead <span className="accent-serif">Intelligence</span>
              </h2>
              <div className="mt-6 inline-flex flex-wrap justify-center gap-2 text-[12px]">
                {['All leads', 'No website', 'Social only', 'New companies'].map((t, i) => (
                  <span
                    key={t}
                    className={`rounded-full px-3.5 py-1.5 border ${
                      i === 1 ? 'bg-[var(--primary)] text-white border-[var(--primary)]' : 'bg-white border-black/10 text-black/70'
                    }`}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            {/* Desktop table */}
            <div className="mt-8 hidden md:block rounded-[28px] border border-black/10 bg-white p-2 shadow-sm">
              <table className="w-full text-left text-[13px]">
                <thead className="text-[11px] text-black/45">
                  <tr className="bg-[#f4f2ec]">
                    {['#', 'Business', 'Location', 'Rating', 'Website', 'Fit score', 'Contact'].map((h, i) => (
                      <th key={h} className={`px-4 py-3 font-medium ${i === 0 ? 'rounded-l-[18px]' : ''} ${i === 6 ? 'rounded-r-[18px]' : ''}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {TABLE.map((r, i) => (
                    <tr key={r.name} className="border-b border-black/5 last:border-0">
                      <td className="px-4 py-4 text-black/40 font-mono">/{String(i + 1).padStart(2, '0')}</td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <img src={px(r.photo, 96, 96)} alt="" className="h-10 w-10 rounded-[12px] object-cover" loading="lazy" />
                          <div>
                            <p className="font-medium">{r.name}</p>
                            <p className="text-[11px] text-black/45">{r.niche}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-black/70">{r.city}</td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-[#E4562E] text-[#E4562E]" />
                          {r.rating.toFixed(1)}
                          <span className="text-black/40">({r.reviews})</span>
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                            r.site === 'Outdated' ? 'bg-black/5 text-black/60' : 'bg-[rgba(228,86,46,0.12)] text-[#c9461f]'
                          }`}
                        >
                          {r.site}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-20 rounded-full bg-black/10 overflow-hidden">
                            <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${r.fit}%` }} />
                          </div>
                          <span className="tabular-nums">{r.fit}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-black/70">{r.contact}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="mt-8 grid gap-3 md:hidden">
              {TABLE.map((r) => (
                <div key={r.name} className="rounded-[22px] border border-black/10 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <img src={px(r.photo, 96, 96)} alt="" className="h-11 w-11 shrink-0 rounded-[12px] object-cover" loading="lazy" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{r.name}</p>
                      <p className="text-[12px] text-black/50">
                        {r.niche} · {r.city}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                        r.site === 'Outdated' ? 'bg-black/5 text-black/60' : 'bg-[rgba(228,86,46,0.12)] text-[#c9461f]'
                      }`}
                    >
                      {r.site}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[12px] text-black/60">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-[#E4562E] text-[#E4562E]" />
                      {r.rating.toFixed(1)} ({r.reviews})
                    </span>
                    <span>{r.contact}</span>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-[12px]">
                    <div className="h-1.5 flex-1 rounded-full bg-black/10 overflow-hidden">
                      <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${r.fit}%` }} />
                    </div>
                    <span className="tabular-nums">Fit {r.fit}</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-center text-[11px] text-black/40">Sample data for illustration.</p>
          </section>

          {/* ── Compliance ───────────────────────────────────────── */}
          <section id="compliance" className="mx-auto max-w-6xl px-5 md:px-8 pb-16 md:pb-24 grid gap-10 md:grid-cols-2 items-center">
            <div>
              <SectionTag>Compliance</SectionTag>
              <h2 className="mt-4 text-3xl sm:text-4xl md:text-5xl leading-tight">
                Compliance Built Into
                <br />
                Every <span className="accent-serif">Campaign</span>
              </h2>
              <p className="mt-4 max-w-md text-[14px] leading-relaxed text-black/60">
                Cold outreach rules differ by country. Every lead carries a contact rule for its country, so you
                know who you can email, who needs consent first, and who to call instead.
              </p>
              <ul className="mt-6 divide-y divide-black/5 border-y border-black/5">
                {COMPLIANCE.map((c) => (
                  <li key={c} className="flex items-center gap-3 py-3 text-[14px]">
                    <Check className="w-4 h-4 text-[var(--primary)] shrink-0" />
                    {c}
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <CtaButton href="/auth/login?mode=register">Learn more</CtaButton>
              </div>
            </div>
            <div className="relative">
              <img
                src={px(PHOTOS.handshake, 1000, 1100)}
                alt="A business owner shaking hands with a client"
                className="w-full h-[380px] md:h-[480px] rounded-[28px] object-cover"
                loading="lazy"
              />
              <div className="absolute left-4 right-4 bottom-4 sm:left-auto sm:right-5 sm:bottom-5 sm:w-[270px] glass-light rounded-[18px] p-4">
                <p className="text-[11px] uppercase tracking-wider text-black/50">Contact rule</p>
                <p className="mt-1 text-[14px] font-medium">UK limited company · OK to email</p>
                <p className="mt-1 text-[12px] text-black/60">Sole traders are flagged for consent first.</p>
              </div>
            </div>
          </section>

          {/* ── AI analyst ───────────────────────────────────────── */}
          <section id="analyst" className="mx-auto max-w-6xl px-5 md:px-8 pb-16 md:pb-24 grid gap-10 md:grid-cols-2 items-center">
            <div className="md:order-2">
              <SectionTag>AI lead assistant</SectionTag>
              <h2 className="mt-4 text-3xl sm:text-4xl md:text-5xl leading-tight">
                Your Personal Lead
                <br />
                <span className="accent-serif">Analyst</span>
              </h2>
              <p className="mt-4 max-w-md text-[14px] leading-relaxed text-black/60">
                Each lead is researched for you: website, social pages, reviews and contacts, ending with a
                suggested angle for your pitch.
              </p>
              <ul className="mt-6 divide-y divide-black/5 border-y border-black/5">
                {ANALYST.map((c) => (
                  <li key={c} className="flex items-center gap-3 py-3 text-[14px]">
                    <Check className="w-4 h-4 text-[var(--secondary)] shrink-0" />
                    {c}
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <CtaButton href="/auth/login?mode=register">Try the analyst</CtaButton>
              </div>
            </div>
            <div className="md:order-1">
              <AnalystPanel />
            </div>
          </section>

          {/* ── Dashboard preview ────────────────────────────────── */}
          <section className="mx-auto max-w-6xl px-5 md:px-8 pb-16 md:pb-24">
            <div className="text-center">
              <SectionTag>Your dashboard</SectionTag>
              <h2 className="mt-4 text-3xl sm:text-4xl md:text-5xl leading-tight">
                Track and Grow Your <span className="accent-serif">Pipeline</span>
              </h2>
            </div>
            <div className="mt-10">
              <DashboardMock />
            </div>
          </section>

          {/* ── Final CTA ────────────────────────────────────────── */}
          <section className="relative border-t border-black/5">
            <div className="mx-auto max-w-6xl px-5 md:px-8 py-16 md:py-24 grid gap-10 md:grid-cols-2 items-center">
              <div>
                <SectionTag>Get started</SectionTag>
                <h2 className="mt-4 text-3xl sm:text-4xl md:text-5xl leading-tight">
                  Start Your Client Hunt
                  <br />
                  With <span className="accent-serif">Confidence</span>
                </h2>
                <p className="mt-4 max-w-md text-[14px] leading-relaxed text-black/60">
                  Pick a niche and a city. In a few minutes you&apos;ll have a list of businesses without
                  websites, with phones, owners and a reason to call.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <CtaButton href="/auth/login?mode=register">Create free account</CtaButton>
                  <Link href="/auth/login" className="landing-btn landing-btn-light">
                    Sign in
                  </Link>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 h-[380px] sm:h-[420px]">
                <img src={px(PHOTOS.tailorKampala, 700, 900)} alt="Tailor at a sewing machine" className="row-span-2 h-full w-full rounded-[28px] object-cover" loading="lazy" />
                <img src={px(PHOTOS.cleaners, 700, 500)} alt="Cleaning team at work" className="h-full w-full rounded-[28px] object-cover" loading="lazy" />
                <img src={px(PHOTOS.barberDoor, 700, 500)} alt="Barber at his shop door" className="h-full w-full rounded-[28px] object-cover object-top" loading="lazy" />
              </div>
            </div>
          </section>

          {/* ── Footer ───────────────────────────────────────────── */}
          <footer className="border-t border-black/5">
            <div className="mx-auto max-w-6xl px-5 md:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-black/50">
              <div className="flex items-center gap-2 text-black/80">
                <Logo className="w-7 h-7" />
                <span className="font-semibold">LeadGen</span>
              </div>
              <div className="flex flex-wrap justify-center gap-5">
                <a href="#sources" className="hover:text-black">Sources</a>
                <a href="#features" className="hover:text-black">Features</a>
                <a href="#compliance" className="hover:text-black">Compliance</a>
                <Link href="/auth/login" className="hover:text-black">Sign in</Link>
              </div>
              <p>© {new Date().getFullYear()} LeadGen</p>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
