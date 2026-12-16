/**
 * Maps the plain-English categories people type into UK SIC 2007 codes, which
 * is what Companies House filters on. A keyword that is already a 5-digit SIC
 * code is used as-is.
 */
const SIC_BY_KEYWORD: Array<[RegExp, string[]]> = [
  [/restaurant|cafe|café|takeaway|food|catering|bistro/i, ['56101', '56102', '56103', '56210', '56290']],
  [/\bbars?\b|\bpubs?\b/i, ['56302']],
  [/hotel|b&b|bed and breakfast|guest ?house|accommodation/i, ['55100', '55201', '55209']],
  [/dent/i, ['86230']],
  [/doctor|clinic|\bgp\b|medical|physio|health/i, ['86210', '86220', '86900']],
  [/plumb|heating|gas engineer/i, ['43220']],
  [/electric/i, ['43210']],
  [/build|construct|contractor|renovat|roof|carpent|joiner/i, ['41201', '41202', '43910', '43320', '43999']],
  [/paint|decorat/i, ['43341']],
  [/clean/i, ['81210', '81221', '81222', '81229']],
  [/landscap|garden/i, ['81300']],
  [/real estate|estate agent|letting|property/i, ['68310', '68320', '68100']],
  [/gym|fitness|personal train|yoga|pilates/i, ['93130', '93110', '93190']],
  [/salon|hair|barber|beauty|nail|spa/i, ['96020', '96040']],
  [/auto|car repair|mechanic|garage|vehicle/i, ['45200', '45111', '45112']],
  [/lawyer|solicitor|legal|law firm|attorney/i, ['69102', '69101', '69109']],
  [/account|bookkeep|\btax\b|tax advis/i, ['69201', '69202', '69203']],
  [/market|advertis|seo|agency/i, ['73110', '73120', '70210']],
  [/consult/i, ['70229', '70221']],
  [/retail|shop|store|boutique/i, ['47190', '47710', '47910']],
  [/photograph/i, ['74201', '74202', '74209']],
  [/wedding|event/i, ['82302', '96090']],
  [/school|tutor|training|education/i, ['85590', '85600', '85510']],
  [/\bvets?\b|veterinar/i, ['75000']],
  [/pharmac|chemist/i, ['47730']],
  [/software|it services|web|tech/i, ['62012', '62020', '62090']],
  [/transport|haulage|courier|logistic|\btaxis?\b/i, ['49410', '53202']],
  [/care home|nursing|home care|domiciliary/i, ['87100', '87300', '88100']],
];

export function sicCodesForKeywords(keywords: string[]): string[] {
  const codes = new Set<string>();
  for (const raw of keywords) {
    const keyword = raw.trim();
    if (/^\d{5}$/.test(keyword)) {
      codes.add(keyword);
      continue;
    }
    for (const [pattern, sic] of SIC_BY_KEYWORD) {
      if (pattern.test(keyword)) sic.forEach((c) => codes.add(c));
    }
  }
  return [...codes];
}
