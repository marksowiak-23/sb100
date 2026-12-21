/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { taskApi } from '@/src/services/api';

export type InfoCardPanelKey =
  | 'family'
  | 'residences'
  | 'education'
  | 'employment'
  | 'relationships'
  | 'activities'
  | 'trips'
  | 'specialEvents'
  | 'achievements'
  | 'health';

export type InfoCardPlacement = 'topic_start' | 'topic_end' | 'appendix';

export interface BookInfoCardConfig {
  placement: InfoCardPlacement;
  enabledPanels: Record<InfoCardPanelKey, boolean>;
}

export interface BookInfoCardGridRow {
  col1: string;
  col2: string;
  col3: string;
  detail?: string;
}

export interface BookInfoCardPanelData {
  key: InfoCardPanelKey;
  label: string;
  topicCategory: string;
  description: string;
  columns: [string, string, string];
  rows: BookInfoCardGridRow[];
}

export interface InfoCardPanelDefinition {
  key: InfoCardPanelKey;
  label: string;
  topicCategory: string;
  description: string;
  columns: [string, string, string];
}

export const INFO_CARD_PANEL_DEFS: InfoCardPanelDefinition[] = [
  {
    key: 'family',
    label: 'Family Members',
    topicCategory: 'Family & Heritage',
    description: 'Parents, siblings, spouse, children, and relatives',
    columns: ['Name', 'Relationship', 'Birth Date'],
  },
  {
    key: 'residences',
    label: 'Residences & Hometowns',
    topicCategory: 'Residences & Hometowns',
    description: 'Homes, cities, and places you have lived',
    columns: ['Location', 'Years', 'Notes'],
  },
  {
    key: 'education',
    label: 'Education & Schools',
    topicCategory: 'Education & Learning',
    description: 'Schools attended, degrees, and areas of study',
    columns: ['Institution', 'Degree / Program', 'Years'],
  },
  {
    key: 'employment',
    label: 'Career & Employment',
    topicCategory: 'Career & Vocation',
    description: 'Jobs, organizations, roles, and career timeline',
    columns: ['Position & Company', 'Location', 'Years'],
  },
  {
    key: 'relationships',
    label: 'Meaningful Relationships',
    topicCategory: 'Meaningful Relationships',
    description: 'Friends, mentors, partners, and lifelong bonds',
    columns: ['Name', 'Relationship', 'Location / Years'],
  },
  {
    key: 'activities',
    label: 'Activities & Hobbies',
    topicCategory: 'Activities & Hobbies',
    description: 'Pastimes, clubs, sports, and creative pursuits',
    columns: ['Activity', 'Frequency', 'Description'],
  },
  {
    key: 'trips',
    label: 'Travels & Journeys',
    topicCategory: 'Travels & Journeys',
    description: 'Memorable trips, destinations, and travel companions',
    columns: ['Trip & Destination', 'When', 'Companions / Highlights'],
  },
  {
    key: 'specialEvents',
    label: 'Special Celebrations & Events',
    topicCategory: 'Special Celebrations & Events',
    description: 'Weddings, reunions, graduations, and milestones',
    columns: ['Event', 'Date / Year', 'Location & Role'],
  },
  {
    key: 'achievements',
    label: 'Achievements & Milestones',
    topicCategory: 'Achievements & Milestones',
    description: 'Awards, honors, and proud personal accomplishments',
    columns: ['Achievement', 'Date', 'Details'],
  },
  {
    key: 'health',
    label: 'Health & Resilience',
    topicCategory: 'Health & Resilience',
    description: 'Key health milestones and moments of resilience',
    columns: ['Milestone', 'Type / Status', 'Years'],
  },
];

export const DEFAULT_INFO_CARD_CONFIG: BookInfoCardConfig = {
  placement: 'topic_end',
  enabledPanels: {
    family: false,
    residences: false,
    education: false,
    employment: false,
    relationships: false,
    activities: false,
    trips: false,
    specialEvents: false,
    achievements: false,
    health: false,
  },
};

export function normalizeInfoCardConfig(raw: any): BookInfoCardConfig {
  const validPlacements: InfoCardPlacement[] = ['topic_start', 'topic_end', 'appendix'];
  const placement: InfoCardPlacement = validPlacements.includes(raw?.placement)
    ? raw.placement
    : DEFAULT_INFO_CARD_CONFIG.placement;

  const enabledPanels = { ...DEFAULT_INFO_CARD_CONFIG.enabledPanels };
  if (raw?.enabledPanels && typeof raw.enabledPanels === 'object') {
    for (const def of INFO_CARD_PANEL_DEFS) {
      if (typeof raw.enabledPanels[def.key] === 'boolean') {
        enabledPanels[def.key] = raw.enabledPanels[def.key];
      }
    }
  }
  return { placement, enabledPanels };
}

function fmtYearOrDate(val?: string | number | null): string {
  if (val === null || val === undefined || val === '') return '';
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const [y, m, d] = s.slice(0, 10).split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mi = Number(m) - 1;
    if (mi >= 0 && mi < 12) return `${months[mi]} ${Number(d)}, ${y}`;
    return y;
  }
  return s;
}

function fmtYear(val?: string | number | null): string {
  if (val === null || val === undefined || val === '') return '';
  const s = String(val).trim();
  const match = s.match(/\d{4}/);
  return match ? match[0] : s;
}

function fmtDateRange(start?: string | null, end?: string | null, isCurrent?: boolean): string {
  const s = fmtYear(start);
  const e = isCurrent ? 'Present' : fmtYear(end);
  if (s && e) return s === e ? s : `${s} – ${e}`;
  if (s) return s;
  if (e) return e;
  return '—';
}

function cleanCodeLabel(code?: string | null): string {
  if (!code) return '—';
  return String(code)
    .replace(/^(sb|cd|rel|emp|edu|trip|hlth|evt|act)_?/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase()) || '—';
}

function truncateText(val?: string | null, maxLen = 140): string {
  if (!val) return '';
  const cleaned = String(val).replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return cleaned.slice(0, maxLen - 1).trimEnd() + '…';
}

const SANDBOX_INFO_CARD_ROWS: Partial<Record<InfoCardPanelKey, BookInfoCardGridRow[]>> = {
  family: [
    { col1: 'Harold William Hartwell', col2: 'Grandfather', col3: 'May 14, 1912' },
    { col1: 'Clara Mae Hartwell', col2: 'Mother', col3: 'Oct 3, 1936' },
    { col1: 'Thomas Edward Hartwell', col2: 'Brother', col3: 'Aug 22, 1962' },
  ],
  residences: [
    { col1: 'Coos Bay, OR, USA', col2: '1958 – 1976', col3: 'Birthplace • Hometown' },
    { col1: 'Portland, OR, USA', col2: '1980 – Present', col3: 'Current Home' },
  ],
  education: [
    { col1: 'University of Oregon', col2: 'B.A. Elementary Education', col3: '1976 – 1980' },
    { col1: 'Portland State University', col2: 'M.Ed. Curriculum & Reading', col3: '1988 – 1990' },
  ],
  employment: [
    { col1: 'Fourth-Grade Teacher — Lincoln Elementary', col2: 'Portland, OR', col3: '1985 – 2008' },
    { col1: 'Reading Specialist — Cedar Hills School', col2: 'Beaverton, OR', col3: '2008 – 2018' },
  ],
  trips: [
    { col1: 'Oregon Coast Lighthouse Tour', col2: '1994', col3: 'With family • 7 coastal stops' },
  ],
};

export async function fetchMemberInfoCardPanels(
  mbrId: string,
  isSandbox: boolean
): Promise<BookInfoCardPanelData[]> {
  if (isSandbox) {
    return INFO_CARD_PANEL_DEFS.map((def) => ({
      ...def,
      rows: SANDBOX_INFO_CARD_ROWS[def.key] || [],
    }));
  }

  if (!mbrId) {
    return INFO_CARD_PANEL_DEFS.map((def) => ({ ...def, rows: [] }));
  }

  // Fetch all 10 Info Card datasets concurrently (zero N+1 waterfalls)
  const [
    familyList,
    residencesList,
    educationList,
    employmentList,
    relationshipsList,
    activitiesList,
    tripsList,
    specialEventsList,
    achievementsList,
    healthList,
  ] = await Promise.all([
    taskApi.getFamilyMembers(mbrId).catch(() => []),
    taskApi.getResidences(mbrId).catch(() => []),
    taskApi.getEducations(mbrId).catch(() => []),
    taskApi.getEmployments(mbrId).catch(() => []),
    taskApi.getRelationships(mbrId).catch(() => []),
    taskApi.getActivities(mbrId).catch(() => []),
    taskApi.getMemberTrips(mbrId).catch(() => []),
    taskApi.getMemberSpecialEvents(mbrId).catch(() => []),
    taskApi.getAchievements(mbrId).catch(() => []),
    taskApi.getMemberHealthRecords(mbrId).catch(() => []),
  ]);

  const rowsByKey: Record<InfoCardPanelKey, BookInfoCardGridRow[]> = {
    family: (Array.isArray(familyList) ? familyList : []).map((f: any) => ({
      col1: [f.mbrFamilyFirstNm, f.mbrFamilyMiddleNm, f.mbrFamilyLastNm].filter(Boolean).join(' ') || '—',
      col2: cleanCodeLabel(f.mbrFamilyRelationshipCd),
      col3: fmtYearOrDate(f.mbrFamilyBirthDt) || '—',
    })),

    residences: (Array.isArray(residencesList) ? residencesList : []).map((r: any) => {
      const tags: string[] = [];
      if (r.mbrResidenceBornInd) tags.push('Birthplace');
      if (r.mbrResidenceHomeTownInd) tags.push('Hometown');
      if (r.mbrResidenceCurrentInd) tags.push('Current');
      const loc = [r.mbrResidenceCity, r.mbrResidenceState, r.mbrResidenceCountry].filter(Boolean).join(', ');
      return {
        col1: loc || r.mbrResidenceAddress || '—',
        col2: fmtDateRange(r.mbrResidenceStartDate, r.mbrResidenceEndDate, r.mbrResidenceCurrentInd),
        col3: tags.join(' • ') || truncateText(r.mbrResidenceAddress, 60) || '—',
      };
    }),

    education: (Array.isArray(educationList) ? educationList : []).map((e: any) => ({
      col1: e.mbrEducationInstitutionalNm || '—',
      col2: cleanCodeLabel(e.mbrEducationDegreeCd),
      col3: fmtDateRange(e.mbrEducationStartDate, e.mbrEducationEndDate),
      detail: truncateText(e.mbrEducationDesc, 140) || undefined,
    })),

    employment: (Array.isArray(employmentList) ? employmentList : []).map((e: any) => {
      const pos = e.mbrEmployementPosition || e.mbrEmploymentPosition || '';
      const co = e.mbrEmploymentCompany || '';
      return {
        col1: pos && co ? `${pos} — ${co}` : pos || co || '—',
        col2: e.mbrEmployementLocation || e.mbrEmploymentLocation || cleanCodeLabel(e.mbrEmploymentTypeCd),
        col3: fmtDateRange(e.mbrEmploymentStartDate, e.mbrEmploymentEndDate),
        detail: truncateText(e.mbrEmploymentDescription || e.mbrEmployementPositionResp, 140) || undefined,
      };
    }),

    relationships: (Array.isArray(relationshipsList) ? relationshipsList : []).map((r: any) => ({
      col1:
        [r.mbrRelationshipFirstNm, r.mbrRelationshipMiddleNm, r.mbrRelationshipLastNm]
          .filter(Boolean)
          .join(' ') || '—',
      col2: cleanCodeLabel(r.mbrRelationshipTypeCd),
      col3:
        [r.mbrRelationshipLocation, fmtDateRange(r.mbrRelationshipStartDate, r.mbrRelationshipEndDate, r.mbrRelationshipCurrentInd)]
          .filter((v) => v && v !== '—')
          .join(' • ') || '—',
      detail: truncateText(r.mbrRelationshipHowWeMet || r.mbrRelationshipDescription, 140) || undefined,
    })),

    activities: (Array.isArray(activitiesList) ? activitiesList : []).map((a: any) => ({
      col1: a.mbrActivityName || '—',
      col2: cleanCodeLabel(a.mbrActivityFrequencyCd),
      col3: truncateText(a.mbrActivityDescription, 120) || '—',
    })),

    trips: (Array.isArray(tripsList) ? tripsList : []).map((t: any) => ({
      col1:
        t.mbrTripTitle && t.mbrTripDestination && t.mbrTripTitle !== t.mbrTripDestination
          ? `${t.mbrTripTitle} (${t.mbrTripDestination})`
          : t.mbrTripTitle || t.mbrTripDestination || '—',
      col2:
        t.mbrTripStartDate || t.mbrTripEndDate
          ? fmtDateRange(t.mbrTripStartDate, t.mbrTripEndDate)
          : t.mbrTripYear
            ? String(t.mbrTripYear)
            : '—',
      col3: truncateText(t.mbrTripCompanions || t.mbrTripHighlights || t.mbrTripDescription, 120) || '—',
    })),

    specialEvents: (Array.isArray(specialEventsList) ? specialEventsList : []).map((ev: any) => ({
      col1: ev.mbrSpecialEventTitle || cleanCodeLabel(ev.mbrSpecialEventTypeCd),
      col2: fmtYearOrDate(ev.mbrSpecialEventDate) || (ev.mbrSpecialEventYear ? String(ev.mbrSpecialEventYear) : '—'),
      col3:
        [ev.mbrSpecialEventLocation, ev.mbrSpecialEventRoleCd ? cleanCodeLabel(ev.mbrSpecialEventRoleCd) : '']
          .filter((v) => v && v !== '—')
          .join(' • ') || '—',
      detail: truncateText(ev.mbrSpecialEventHighlights || ev.mbrSpecialEventDescription, 140) || undefined,
    })),

    achievements: (Array.isArray(achievementsList) ? achievementsList : []).map((a: any) => ({
      col1: a.mbrAchievementTitle || '—',
      col2: fmtYearOrDate(a.mbrAchievementDate) || '—',
      col3: truncateText(a.mbrAchievementDescription, 130) || '—',
    })),

    health: (Array.isArray(healthList) ? healthList : []).map((h: any) => ({
      col1: h.mbrHealthTitle || '—',
      col2: [cleanCodeLabel(h.mbrHealthTypeCd), h.mbrHealthStatusCd ? cleanCodeLabel(h.mbrHealthStatusCd) : '']
        .filter((v) => v && v !== '—')
        .join(' • ') || '—',
      col3:
        h.mbrHealthStartDate || h.mbrHealthEndDate
          ? fmtDateRange(h.mbrHealthStartDate, h.mbrHealthEndDate, h.mbrHealthCurrentInd)
          : h.mbrHealthYear
            ? String(h.mbrHealthYear)
            : '—',
      detail: truncateText(h.mbrHealthDescription || h.mbrHealthImpactTreatment, 140) || undefined,
    })),
  };

  return INFO_CARD_PANEL_DEFS.map((def) => ({
    ...def,
    rows: rowsByKey[def.key] || [],
  }));
}

export function estimateInfoCardPages(panels: BookInfoCardPanelData[]): number {
  return panels.reduce((sum, p) => {
    if (!p.rows.length) return sum;
    return sum + Math.max(1, Math.ceil(p.rows.length / 9));
  }, 0);
}
