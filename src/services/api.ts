/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Short-TTL in-flight request deduplication caches for frequently shared lookups
const _mbrPrefsCache = new Map<string, { fetchedAt: number; promise: Promise<any> }>();
const _mbrByIdCache = new Map<string, { fetchedAt: number; promise: Promise<any> }>();
const _homeStoriesSummaryCache = new Map<string, { fetchedAt: number; promise: Promise<any> }>();
const _cdsCache = new Map<string, { fetchedAt: number; promise: Promise<Cd[]> }>();
const _topicsCache = new Map<string, { fetchedAt: number; promise: Promise<Topic[]> }>();
const _sysConfigByTagCache = new Map<string, { fetchedAt: number; promise: Promise<SysConfig> }>();
let _chWritersCache: { data: any[]; expiresAt: number } | null = null;
let _chWritersInFlight: Promise<any[]> | null = null;
let _groupsGlobalCache: { data: GroupGlobal[]; expiresAt: number } | null = null;
let _groupsGlobalInFlight: Promise<GroupGlobal[]> | null = null;

export interface HealthCheckResponse {
  status: string;
  database: string;
  maintenance_mode?: boolean;
  maintenance_mode_msg?: string;
}

export interface User {
  user_id: string;
  email: string;
  user_typeCd: string;
  password_hash?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Adm {
  admId: string;
  user_id: string;
  admRoleTypeCd: string;
  admFirstName: string;
  admLastName: string;
  email?: string;
  admEmail?: string;
  admTitle?: string;
  admDepartment?: string;
  admPhone?: string;
  admStatusCd: string;
  isSuperAdminInd: boolean;
  lastLoginAt?: string;
  priorLoginAt?: string;
  admCreatedAt: string;
  admUpdatedAt: string;
}

export interface AdmCreate {
  user_id?: string;
  admRoleTypeCd: string;
  admFirstName: string;
  admLastName: string;
  email?: string;
  admEmail?: string;
  admTitle?: string;
  admDepartment?: string;
  admPhone?: string;
  admStatusCd: string;
  isSuperAdminInd: boolean;
  password?: string;
}

export interface AdmUpdate {
  admRoleTypeCd?: string;
  admFirstName?: string;
  admLastName?: string;
  email?: string;
  admEmail?: string;
  admTitle?: string;
  admDepartment?: string;
  admPhone?: string;
  admStatusCd?: string;
  isSuperAdminInd?: boolean;
  password?: string;
  lastLoginAt?: string;
  priorLoginAt?: string;
}

export interface Mbr {
  mbrId: string;
  mbrFirstName: string;
  mbrLastName: string;
  mbrMiddleName?: string;
  mbrBirthDate?: string;
  mbrDeathDate?: string;
  mbrGenderCd?: string;
  mbrRelationshipStatusCd?: string;
  mbrLivesCityState?: string;
  mbrFromCityState?: string;
  mbrWorkAt?: string;
  mbrStudiedAt?: string;
  email?: string;
  mbrEmailAddress?: string;
  mbrIntroduction?: string;
  mbrProfilePic?: string;
  mbrLat?: number;
  mbrLng?: number;
  mbrLocationCanonical?: string;
  mbrRegistrationDt?: string;
  mbrLastLoginDate?: string;
  mbrPriorLoginDate?: string;
  mbrLoginCnt?: number;
  mbrAiProfileInd?: boolean;
  mbrCreatedAt?: string;
  mbrUpdatedAt?: string;
  user_id?: string;
}

export interface MbrStory {
  mbrStoryId: string;
  mbrStoryTypeCd: string;
  mbrStoryPublishStatusCd: string;
  mbrStoryTitle: string;
  mbrStoryTitleSub?: string | null;
  mbrStoryPinnedInd?: boolean;
  mbrStoryContent?: string;
  mbrStoryVersion: number;
  mbrStoryStartDate?: string;
  mbrStoryEndDate?: string;
  mbrStoryPublishedDate?: string;
  mbrStoryPrintDate?: string | null;
  mbrStoryAiVoiceDate?: string | null;
  mbrStoryAiImageDate?: string | null;
  mbrStoryCreatedAt: string;
  mbrStoryUpdatedAt: string;
  mbrStoryThreadID?: string;
  mbrStoryTopicName?: string;
  mbrStoryLayoutCd?: string;
  mbrStoryHeaderPhotoUrl?: string;
  mbrStoryHeaderPhotoCaption?: string;
  mbrStoryHeaderPhotoStyleCd?: string;
  mbrStoryAiVoiceFlag?: boolean;
  mbrStorySubordinateId?: string;
  mbrMbrId: string;
  mbrId?: string;
  chIntentId?: string;
  mbrStoryOriginalId?: string;
  topicId?: string;
  mbrCustomTopicId?: string;
}

export interface MbrMedia {
  mbrMediaId: string;
  mbrId: string;
  mbrMediaSubordinateId?: string;
  mbrMediaPath: string;
  mbrMediaOriginalFilename?: string;
  mbrMediaMimeType?: string;
  mbrMediaCategoryCd?: string;
  mbrMediaDescription?: string;
  mbrMediaSortOrder?: number | null;
  mbrMediaCreatedAt?: string;
  mbrMediaUpdatedAt?: string;
}

export interface Topic {
  topicId: string;
  topicName: string;
  topicFullName?: string;
  topicComponent?: string | null;
  topicCategoryCd?: string | null;
  topicSortOrder?: number | null;
  chIntentId?: string | null;
  topicCreatedAt?: string;
  topicUpdatedAt?: string;
}

export interface TopicSpark {
  sparkId: string;
  topicId: string;
  sparkTitle?: string | null;
  sparkQuestion: string;
  sparkCreatedAt?: string;
  sparkUpdatedAt?: string;
}

export const DEFAULT_TOPIC_LOOKUP: Record<string, { topicId: string; topicName: string; topicFullName: string; chIntentId: string }> = {
  profile: {
    topicId: 'b54e7b10-8725-494b-902e-4b9fff8f3c23',
    topicName: 'Profile',
    topicFullName: 'Profile',
    chIntentId: '0bf92240-a979-4c20-9d6e-4e7060539cae'
  },
  event: {
    topicId: '5d8f6cc7-0db2-4df5-af9b-be55758faca7',
    topicName: 'Event',
    topicFullName: 'Event',
    chIntentId: '04e90094-7ec4-4644-9869-690a0e8185ca'
  },
  events: {
    topicId: '5d8f6cc7-0db2-4df5-af9b-be55758faca7',
    topicName: 'Event',
    topicFullName: 'Event',
    chIntentId: '04e90094-7ec4-4644-9869-690a0e8185ca'
  },
  journal: {
    topicId: 'a7c2e940-6b31-4f82-9d15-2e8a4c71b001',
    topicName: 'Journal',
    topicFullName: 'Journal',
    chIntentId: 'b8d3fa51-7c42-4a93-ae26-3f9b5d82c002'
  },
  journals: {
    topicId: 'a7c2e940-6b31-4f82-9d15-2e8a4c71b001',
    topicName: 'Journal',
    topicFullName: 'Journal',
    chIntentId: 'b8d3fa51-7c42-4a93-ae26-3f9b5d82c002'
  },
  'general living': {
    topicId: 'd0f51c73-9e64-4cb5-8048-51bd7fa4e004',
    topicName: 'General Living',
    topicFullName: 'General Living',
    chIntentId: 'e1062d84-af75-4dc6-9159-62ce80b5f005'
  },
  generalliving: {
    topicId: 'd0f51c73-9e64-4cb5-8048-51bd7fa4e004',
    topicName: 'General Living',
    topicFullName: 'General Living',
    chIntentId: 'e1062d84-af75-4dc6-9159-62ce80b5f005'
  },
  family: {
    topicId: 'a01cfe18-ad54-495b-9636-4b0d5c0aa3c2',
    topicName: 'Family',
    topicFullName: 'Family',
    chIntentId: '1e9238af-c28a-4420-a88a-09b6f3e831ac'
  },
  relationships: {
    topicId: '172dc3fc-ce2d-463b-ad9f-976f893cce5e',
    topicName: 'Relationships',
    topicFullName: 'Relationships',
    chIntentId: '1e9238af-c28a-4420-a88a-09b6f3e831ac'
  },
  relationship: {
    topicId: '172dc3fc-ce2d-463b-ad9f-976f893cce5e',
    topicName: 'Relationships',
    topicFullName: 'Relationships',
    chIntentId: '1e9238af-c28a-4420-a88a-09b6f3e831ac'
  },
  residencies: {
    topicId: '0c56cf6a-64d7-4174-abb0-0a049a40dcd5',
    topicName: 'Residencies',
    topicFullName: 'Residencies',
    chIntentId: '4a5a9260-4627-4bf9-864d-e2f0bb39532f'
  },
  achievements: {
    topicId: '95af15b6-ccd4-4487-8151-aef0ad82b6e8',
    topicName: 'Achievements',
    topicFullName: 'Achievements',
    chIntentId: '050d8d52-eeef-43a9-9fa8-b0da188cb219'
  },
  education: {
    topicId: '196bc8c6-2b8b-4d80-9cc6-1498d37b67a6',
    topicName: 'Education',
    topicFullName: 'Education and Training',
    chIntentId: '9c479e0f-3daa-4f83-af22-08195f9091d3'
  },
  employment: {
    topicId: '272a39fd-9b43-4fee-9c26-dccf1d8edd1e',
    topicName: 'Employment',
    topicFullName: 'Employment and Career',
    chIntentId: 'ecf317b0-c693-44eb-b23b-afe0a7336c13'
  },
  activities: {
    topicId: 'df0744af-1f72-4c4a-b141-05cfdbd2863d',
    topicName: 'Activities',
    topicFullName: 'Activities and Hobbies',
    chIntentId: '3283efe2-a2c7-45fb-b635-0905420999c0'
  },
  activity: {
    topicId: 'df0744af-1f72-4c4a-b141-05cfdbd2863d',
    topicName: 'Activities',
    topicFullName: 'Activities and Hobbies',
    chIntentId: '3283efe2-a2c7-45fb-b635-0905420999c0'
  },
  hobbies: {
    topicId: 'df0744af-1f72-4c4a-b141-05cfdbd2863d',
    topicName: 'Activities',
    topicFullName: 'Activities and Hobbies',
    chIntentId: '3283efe2-a2c7-45fb-b635-0905420999c0'
  },
  hobby: {
    topicId: 'df0744af-1f72-4c4a-b141-05cfdbd2863d',
    topicName: 'Activities',
    topicFullName: 'Activities and Hobbies',
    chIntentId: '3283efe2-a2c7-45fb-b635-0905420999c0'
  },
  'activities and hobbies': {
    topicId: 'df0744af-1f72-4c4a-b141-05cfdbd2863d',
    topicName: 'Activities',
    topicFullName: 'Activities and Hobbies',
    chIntentId: '3283efe2-a2c7-45fb-b635-0905420999c0'
  },
  'activities & hobbies': {
    topicId: 'df0744af-1f72-4c4a-b141-05cfdbd2863d',
    topicName: 'Activities',
    topicFullName: 'Activities and Hobbies',
    chIntentId: '3283efe2-a2c7-45fb-b635-0905420999c0'
  },
  trips: {
    topicId: '5cd2052b-28fc-434f-9ce4-4358ff944576',
    topicName: 'Trips and Vacations',
    topicFullName: 'Trips and Vacations',
    chIntentId: '4a5a9260-4627-4bf9-864d-e2f0bb39532f'
  },
  vacations: {
    topicId: '5cd2052b-28fc-434f-9ce4-4358ff944576',
    topicName: 'Trips and Vacations',
    topicFullName: 'Trips and Vacations',
    chIntentId: '4a5a9260-4627-4bf9-864d-e2f0bb39532f'
  },
  'trips and vacations': {
    topicId: '5cd2052b-28fc-434f-9ce4-4358ff944576',
    topicName: 'Trips and Vacations',
    topicFullName: 'Trips and Vacations',
    chIntentId: '4a5a9260-4627-4bf9-864d-e2f0bb39532f'
  },
  'trips & vacations': {
    topicId: '5cd2052b-28fc-434f-9ce4-4358ff944576',
    topicName: 'Trips and Vacations',
    topicFullName: 'Trips and Vacations',
    chIntentId: '4a5a9260-4627-4bf9-864d-e2f0bb39532f'
  },
  health: {
    topicId: '273184ab-e09d-49ef-b416-3fc3ba0a8161',
    topicName: 'Health',
    topicFullName: 'Health',
    chIntentId: 'b33d14cf-0891-4e1c-802b-05b3e2299c3b'
  },
  wellness: {
    topicId: '273184ab-e09d-49ef-b416-3fc3ba0a8161',
    topicName: 'Health',
    topicFullName: 'Health',
    chIntentId: 'b33d14cf-0891-4e1c-802b-05b3e2299c3b'
  },
  'health and wellness': {
    topicId: '273184ab-e09d-49ef-b416-3fc3ba0a8161',
    topicName: 'Health',
    topicFullName: 'Health',
    chIntentId: 'b33d14cf-0891-4e1c-802b-05b3e2299c3b'
  },
  'health & wellness': {
    topicId: '273184ab-e09d-49ef-b416-3fc3ba0a8161',
    topicName: 'Health',
    topicFullName: 'Health',
    chIntentId: 'b33d14cf-0891-4e1c-802b-05b3e2299c3b'
  },
  'special events': {
    topicId: '223c07b1-a7b0-4ed2-91fb-0bf4da9ba4ff',
    topicName: 'Special Events',
    topicFullName: 'Special Events',
    chIntentId: '6b5b064c-844e-48b8-a04f-a7f1c3c632ae'
  },
  'special event': {
    topicId: '223c07b1-a7b0-4ed2-91fb-0bf4da9ba4ff',
    topicName: 'Special Events',
    topicFullName: 'Special Events',
    chIntentId: '6b5b064c-844e-48b8-a04f-a7f1c3c632ae'
  },
  specialevents: {
    topicId: '223c07b1-a7b0-4ed2-91fb-0bf4da9ba4ff',
    topicName: 'Special Events',
    topicFullName: 'Special Events',
    chIntentId: '6b5b064c-844e-48b8-a04f-a7f1c3c632ae'
  },
  'special-events': {
    topicId: '223c07b1-a7b0-4ed2-91fb-0bf4da9ba4ff',
    topicName: 'Special Events',
    topicFullName: 'Special Events',
    chIntentId: '6b5b064c-844e-48b8-a04f-a7f1c3c632ae'
  },
  milestones: {
    topicId: '223c07b1-a7b0-4ed2-91fb-0bf4da9ba4ff',
    topicName: 'Special Events',
    topicFullName: 'Special Events',
    chIntentId: '6b5b064c-844e-48b8-a04f-a7f1c3c632ae'
  },
  celebrations: {
    topicId: '223c07b1-a7b0-4ed2-91fb-0bf4da9ba4ff',
    topicName: 'Special Events',
    topicFullName: 'Special Events',
    chIntentId: '6b5b064c-844e-48b8-a04f-a7f1c3c632ae'
  },
  'fads and trends': {
    topicId: '6635482f-24c8-4fdd-83d0-c5f86e22442f',
    topicName: 'Fads and Trends',
    topicFullName: 'Fads and Trends',
    chIntentId: '6635482f-24c8-4fdd-83d0-c5f86e22442f'
  },
  'fads & trends': {
    topicId: '6635482f-24c8-4fdd-83d0-c5f86e22442f',
    topicName: 'Fads and Trends',
    topicFullName: 'Fads and Trends',
    chIntentId: '6635482f-24c8-4fdd-83d0-c5f86e22442f'
  },
  fads: {
    topicId: '6635482f-24c8-4fdd-83d0-c5f86e22442f',
    topicName: 'Fads and Trends',
    topicFullName: 'Fads and Trends',
    chIntentId: '6635482f-24c8-4fdd-83d0-c5f86e22442f'
  },
  trends: {
    topicId: '6635482f-24c8-4fdd-83d0-c5f86e22442f',
    topicName: 'Fads and Trends',
    topicFullName: 'Fads and Trends',
    chIntentId: '6635482f-24c8-4fdd-83d0-c5f86e22442f'
  },
  'movies and tv': {
    topicId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e',
    topicName: 'Movies and TV',
    topicFullName: 'Movies and TV',
    chIntentId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e'
  },
  'movies & tv': {
    topicId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e',
    topicName: 'Movies and TV',
    topicFullName: 'Movies and TV',
    chIntentId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e'
  },
  movies: {
    topicId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e',
    topicName: 'Movies and TV',
    topicFullName: 'Movies and TV',
    chIntentId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e'
  },
  tv: {
    topicId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e',
    topicName: 'Movies and TV',
    topicFullName: 'Movies and TV',
    chIntentId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e'
  },
  television: {
    topicId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e',
    topicName: 'Movies and TV',
    topicFullName: 'Movies and TV',
    chIntentId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e'
  },
  'movies and television': {
    topicId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e',
    topicName: 'Movies and TV',
    topicFullName: 'Movies and TV',
    chIntentId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e'
  },
  music: {
    topicId: 'b24de4f6-9029-4665-94bf-f42630baee61',
    topicName: 'Music',
    topicFullName: 'Music',
    chIntentId: 'b24de4f6-9029-4665-94bf-f42630baee61'
  },
  songs: {
    topicId: 'b24de4f6-9029-4665-94bf-f42630baee61',
    topicName: 'Music',
    topicFullName: 'Music',
    chIntentId: 'b24de4f6-9029-4665-94bf-f42630baee61'
  },
  'news of the times': {
    topicId: '99e16767-c945-47f9-8e5e-21c309cceac3',
    topicName: 'News of the Times',
    topicFullName: 'News of the Times',
    chIntentId: '99e16767-c945-47f9-8e5e-21c309cceac3'
  },
  'news of times': {
    topicId: '99e16767-c945-47f9-8e5e-21c309cceac3',
    topicName: 'News of the Times',
    topicFullName: 'News of the Times',
    chIntentId: '99e16767-c945-47f9-8e5e-21c309cceac3'
  },
  news: {
    topicId: '99e16767-c945-47f9-8e5e-21c309cceac3',
    topicName: 'News of the Times',
    topicFullName: 'News of the Times',
    chIntentId: '99e16767-c945-47f9-8e5e-21c309cceac3'
  },
  'pop culture': {
    topicId: '40b046fa-cfae-4821-b3b8-17fda934a61a',
    topicName: 'Pop Culture',
    topicFullName: 'Pop Culture',
    chIntentId: '40b046fa-cfae-4821-b3b8-17fda934a61a'
  },
  popculture: {
    topicId: '40b046fa-cfae-4821-b3b8-17fda934a61a',
    topicName: 'Pop Culture',
    topicFullName: 'Pop Culture',
    chIntentId: '40b046fa-cfae-4821-b3b8-17fda934a61a'
  },
  sports: {
    topicId: 'eeecb988-25d8-45d4-9304-e040aa14a326',
    topicName: 'Sports',
    topicFullName: 'Sports',
    chIntentId: 'eeecb988-25d8-45d4-9304-e040aa14a326'
  },
  sport: {
    topicId: 'eeecb988-25d8-45d4-9304-e040aa14a326',
    topicName: 'Sports',
    topicFullName: 'Sports',
    chIntentId: 'eeecb988-25d8-45d4-9304-e040aa14a326'
  },
  athletics: {
    topicId: 'eeecb988-25d8-45d4-9304-e040aa14a326',
    topicName: 'Sports',
    topicFullName: 'Sports',
    chIntentId: 'eeecb988-25d8-45d4-9304-e040aa14a326'
  },
  technology: {
    topicId: '74e60a94-dd9e-4148-a084-86d41ed9998a',
    topicName: 'Technology',
    topicFullName: 'Technology',
    chIntentId: '74e60a94-dd9e-4148-a084-86d41ed9998a'
  },
  tech: {
    topicId: '74e60a94-dd9e-4148-a084-86d41ed9998a',
    topicName: 'Technology',
    topicFullName: 'Technology',
    chIntentId: '74e60a94-dd9e-4148-a084-86d41ed9998a'
  },
  computers: {
    topicId: '74e60a94-dd9e-4148-a084-86d41ed9998a',
    topicName: 'Technology',
    topicFullName: 'Technology',
    chIntentId: '74e60a94-dd9e-4148-a084-86d41ed9998a'
  },
  inventions: {
    topicId: '74e60a94-dd9e-4148-a084-86d41ed9998a',
    topicName: 'Technology',
    topicFullName: 'Technology',
    chIntentId: '74e60a94-dd9e-4148-a084-86d41ed9998a'
  },
  childhood: {
    topicId: 'd38d5f71-bbb1-4b84-bcc6-63ed19ce7c28',
    topicName: 'Childhood',
    topicFullName: 'Childhood',
    chIntentId: 'd38d5f71-bbb1-4b84-bcc6-63ed19ce7c28'
  },
  childhoood: {
    topicId: 'd38d5f71-bbb1-4b84-bcc6-63ed19ce7c28',
    topicName: 'Childhood',
    topicFullName: 'Childhood',
    chIntentId: 'd38d5f71-bbb1-4b84-bcc6-63ed19ce7c28'
  },
  youth: {
    topicId: 'd38d5f71-bbb1-4b84-bcc6-63ed19ce7c28',
    topicName: 'Childhood',
    topicFullName: 'Childhood',
    chIntentId: 'd38d5f71-bbb1-4b84-bcc6-63ed19ce7c28'
  },
  'early years': {
    topicId: 'd38d5f71-bbb1-4b84-bcc6-63ed19ce7c28',
    topicName: 'Childhood',
    topicFullName: 'Childhood',
    chIntentId: 'd38d5f71-bbb1-4b84-bcc6-63ed19ce7c28'
  },
  'life reflections': {
    topicId: '4cd7ccff-0617-445c-ae72-173daa059500',
    topicName: 'Life Reflections',
    topicFullName: 'Life Reflections',
    chIntentId: '4cd7ccff-0617-445c-ae72-173daa059500'
  },
  'life reflection': {
    topicId: '4cd7ccff-0617-445c-ae72-173daa059500',
    topicName: 'Life Reflections',
    topicFullName: 'Life Reflections',
    chIntentId: '4cd7ccff-0617-445c-ae72-173daa059500'
  },
  reflections: {
    topicId: '4cd7ccff-0617-445c-ae72-173daa059500',
    topicName: 'Life Reflections',
    topicFullName: 'Life Reflections',
    chIntentId: '4cd7ccff-0617-445c-ae72-173daa059500'
  },
  reflection: {
    topicId: '4cd7ccff-0617-445c-ae72-173daa059500',
    topicName: 'Life Reflections',
    topicFullName: 'Life Reflections',
    chIntentId: '4cd7ccff-0617-445c-ae72-173daa059500'
  },
  other: {
    topicId: 'f3bc73b4-d4db-4390-ad3b-6aa07af70e4e',
    topicName: 'Other',
    topicFullName: 'Other',
    chIntentId: 'c75f4efc-8a83-4084-89a4-e3ab49798d60'
  },
  custom: {
    topicId: 'f3bc73b4-d4db-4390-ad3b-6aa07af70e4e',
    topicName: 'Other',
    topicFullName: 'Other',
    chIntentId: 'c75f4efc-8a83-4084-89a4-e3ab49798d60'
  },
  sparks: {
    topicId: 'bee8fe90-e799-4b8a-a52b-cbf390f43d2e',
    topicName: 'Sparks',
    topicFullName: 'Question Spark',
    chIntentId: ''
  },
  'question spark': {
    topicId: 'bee8fe90-e799-4b8a-a52b-cbf390f43d2e',
    topicName: 'Sparks',
    topicFullName: 'Question Spark',
    chIntentId: ''
  },
  'question sparks': {
    topicId: 'bee8fe90-e799-4b8a-a52b-cbf390f43d2e',
    topicName: 'Sparks',
    topicFullName: 'Question Spark',
    chIntentId: ''
  },
  spark: {
    topicId: 'bee8fe90-e799-4b8a-a52b-cbf390f43d2e',
    topicName: 'Sparks',
    topicFullName: 'Question Spark',
    chIntentId: ''
  }
};

export function matchTopicByName(name?: string | null, topicList?: Topic[]): Topic | undefined {
  if (!name || typeof name !== 'string') return undefined;
  const n = name.trim().toLowerCase();
  if (topicList && topicList.length > 0) {
    const found = topicList.find(t => 
      t.topicName?.toLowerCase() === n ||
      t.topicFullName?.toLowerCase() === n ||
      (n === 'hobbies' && t.topicName?.toLowerCase() === 'activities') ||
      (n === 'activities' && t.topicName?.toLowerCase() === 'activities') ||
      (n === 'custom' && t.topicName?.toLowerCase() === 'other') ||
      (n === 'other' && t.topicName?.toLowerCase() === 'other') ||
      (n === 'education and training' && t.topicName?.toLowerCase() === 'education') ||
      (n === 'employment and career' && t.topicName?.toLowerCase() === 'employment') ||
      (n === 'activities and hobbies' && (t.topicName?.toLowerCase() === 'activities' || t.topicName?.toLowerCase() === 'hobbies')) ||
      ((n === 'trips' || n === 'vacations' || n === 'trips and vacations' || n === 'trips & vacations') && (t.topicName?.toLowerCase() === 'trips and vacations' || t.topicName?.toLowerCase() === 'trips')) ||
      ((n === 'fads' || n === 'trends' || n === 'fads and trends' || n === 'fads & trends') && (t.topicName?.toLowerCase() === 'fads and trends' || t.topicFullName?.toLowerCase() === 'fads and trends')) ||
      ((n === 'movies' || n === 'tv' || n === 'television' || n === 'movies and tv' || n === 'movies & tv' || n === 'movies and television') && (t.topicName?.toLowerCase() === 'movies and tv' || t.topicFullName?.toLowerCase() === 'movies and tv')) ||
      ((n === 'music' || n === 'songs') && (t.topicName?.toLowerCase() === 'music' || t.topicFullName?.toLowerCase() === 'music')) ||
      ((n === 'news' || n === 'news of the times' || n === 'news of times' || n === 'news of the time') && (t.topicName?.toLowerCase() === 'news of the times' || t.topicFullName?.toLowerCase() === 'news of the times')) ||
      ((n === 'pop culture' || n === 'popculture' || n === 'pop-culture') && (t.topicName?.toLowerCase() === 'pop culture' || t.topicFullName?.toLowerCase() === 'pop culture')) ||
      ((n === 'sports' || n === 'sport' || n === 'athletics') && (t.topicName?.toLowerCase() === 'sports' || t.topicFullName?.toLowerCase() === 'sports')) ||
      ((n === 'technology' || n === 'tech' || n === 'computers' || n === 'inventions' || n === 'technology and inventions' || n === 'technology & inventions') && (t.topicName?.toLowerCase() === 'technology' || t.topicFullName?.toLowerCase() === 'technology')) ||
      ((n === 'childhood' || n === 'childhoood' || n === 'youth' || n === 'early years') && (t.topicName?.toLowerCase() === 'childhood' || t.topicFullName?.toLowerCase() === 'childhood')) ||
      ((n === 'life reflections' || n === 'life reflection' || n === 'reflections' || n === 'reflection') && (t.topicName?.toLowerCase() === 'life reflections' || t.topicFullName?.toLowerCase() === 'life reflections')) ||
      ((n === 'sparks' || n === 'question spark' || n === 'spark' || n === 'question sparks') && (t.topicName?.toLowerCase() === 'sparks' || t.topicFullName?.toLowerCase() === 'question spark'))
    );
    if (found) return found;
  }
  const fallback = DEFAULT_TOPIC_LOOKUP[n];
  if (fallback) {
    return {
      topicId: fallback.topicId,
      topicName: fallback.topicName,
      topicFullName: fallback.topicFullName,
      chIntentId: fallback.chIntentId
    };
  }
  return undefined;
}

export interface GroupGlobal {
  grpId: string;
  grpName: string;
  grpDescription?: string;
  grpSortOrder?: number | null;
  grpCreatedAt?: string;
  grpUpdatedAt?: string;
}

export interface GroupCustom {
  grpId: string;
  mbrId: string;
  grpName: string;
  grpSortOrder?: number | null;
  grpCreatedAt?: string;
  grpUpdatedAt?: string;
}

export interface MbrTopicGroupPrivs {
  privId: string;
  mbrId: string;
  topicId: string;
  grpId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}

export interface MbrStoryGroupPrivs {
  privId: string;
  mbrStoryId: string;
  grpId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}

export interface MbrStoryConnectionPrivs {
  privId: string;
  mbrId: string;
  mbrStoryId: string;
  mbrConnectionMbrId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}

export interface MbrTopicAchievementsConnectionPrivs {
  privId: string;
  mbrId: string;
  mbrAchievementId: string;
  mbrConnectionMbrId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}

export interface MbrTopicActivityConnectionPrivs {
  privId: string;
  mbrId: string;
  mbrActivityId: string;
  mbrConnectionMbrId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}

export interface MbrTopicEducationConnectionPrivs {
  privId: string;
  mbrId: string;
  mbrEducationId: string;
  mbrConnectionMbrId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}

export interface MbrTopicEmploymentConnectionPrivs {
  privId: string;
  mbrId: string;
  mbrEmploymentId: string;
  mbrConnectionMbrId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}

export interface MbrTopicFamilyConnectionPrivs {
  privId: string;
  mbrId: string;
  mbrFamilyId: string;
  mbrConnectionMbrId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}

export interface MbrTopicHealthConnectionPrivs {
  privId: string;
  mbrId: string;
  mbrHealthId: string;
  mbrConnectionMbrId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}

export interface MbrTopicRelationshipsConnectionPrivs {
  privId: string;
  mbrId: string;
  mbrRelationshipId: string;
  mbrConnectionMbrId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}

export interface MbrTopicResidenceConnectionPrivs {
  privId: string;
  mbrId: string;
  mbrResidenceId: string;
  mbrConnectionMbrId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}

export interface MbrTopicSpecialEventsConnectionPrivs {
  privId: string;
  mbrId: string;
  mbrSpecialEventId: string;
  mbrConnectionMbrId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}

export interface MbrTopicTripsConnectionPrivs {
  privId: string;
  mbrId: string;
  mbrTripId: string;
  mbrConnectionMbrId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}

export interface MbrTopicConnectionPrivs {
  privId: string;
  mbrId: string;
  topicId: string;
  mbrConnectionMbrId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}


export interface MbrProfileGroupPrivs {
  privId: string;
  mbrId: string;
  grpId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}


export interface MbrStoryRead {
  mbrStoryReadId: string;
  mbrStoryId: string;
  mbrId: string;
  mbrStoryReadDt?: string;
  mbrStoryReadLastDt?: string;
  mbrStoryReadCount?: number;
}

export interface MbrStoryLikes {
  mbrStoryLikesId: string;
  mbrStoryId: string;
  mbrStoryLikesCd: string;
  mbrLikesMbrId: string;
  mbrLikesMbrName?: string;
  mbrStoryLikesCreatedAt?: string;
  mbrStoryLikesUpdatedAt?: string;
}

export interface MbrStoryComments {
  mbrCommentsId: string;
  mbrStoryId: string;
  mbrCommentsContent: string;
  mbrCommentsMbrId?: string | null;
  mbrCommentsMbrName?: string;
  mbrCommentsPostDt?: string;
  mbrCommentsParentId?: string | null;
  mbrCommentsCreatedAt?: string;
  mbrCommentsUpdatedAt?: string;
}

export interface TopicCustom {
  topicCustomId: string;
  mbrId: string;
  topicCustomName: string;
  topicCustomTopicDesc?: string;
  topicCustomSortOrder?: number;
  chIntentId?: string;
  topicCustomTopicCreatedAt?: string;
  topicCustomUpdatedAt?: string;
  // Aliases for backward compatibility
  mbrCustomTopicId?: string;
  mbrCustomTopicName?: string;
  mbrCustomTopicDesc?: string;
  mbrCustomTopicCreatedAt?: string;
  mbrCustomTopicUpdatedAt?: string;
}

export type MbrTopicCustom = TopicCustom;

export interface MbrTopicRelationship {
  mbrRelationshipId: string;
  mbrId: string;
  mbrRelationshipTypeCd: string;
  mbrRelationshipFirstNm: string;
  mbrRelationshipMiddleNm?: string | null;
  mbrRelationshipLastNm?: string | null;
  mbrRelationshipNickname?: string | null;
  mbrRelationshipMaidenNm?: string | null;
  mbrRelationshipLocation?: string | null;
  mbrRelationshipStartDate?: string | null;
  mbrRelationshipEndDate?: string | null;
  mbrRelationshipCurrentInd: boolean;
  mbrRelationshipHowWeMet?: string | null;
  mbrRelationshipDescription?: string | null;
  mbrRelationshipCreatedAt?: string;
  mbrRelationshipUpdatedAt?: string;
}

export type MbrTopicRelationships = MbrTopicRelationship;

export interface MbrTopicTrip {
  mbrTripId: string;
  mbrId: string;
  mbrTripTitle: string;
  mbrTripTypeCd: string;
  mbrTripDestination: string;
  mbrTripLocation?: string | null;
  mbrTripStartDate?: string | null;
  mbrTripEndDate?: string | null;
  mbrTripYear?: number | null;
  mbrTripDurationDays?: number | null;
  mbrTripCompanions?: string | null;
  mbrTripModeOfTravelCd?: string | null;
  mbrTripHighlights?: string | null;
  mbrTripDescription?: string | null;
  mbrTripCreatedAt?: string;
  mbrTripUpdatedAt?: string;
}

export type MbrTopicTrips = MbrTopicTrip;
export type MbrTrip = MbrTopicTrip;

export interface MbrTopicHealth {
  mbrHealthId: string;
  mbrId: string;
  mbrHealthTitle: string;
  mbrHealthTypeCd: string;
  mbrHealthStatusCd?: string | null;
  mbrHealthStartDate?: string | null;
  mbrHealthEndDate?: string | null;
  mbrHealthYear?: number | null;
  mbrHealthCurrentInd: boolean;
  mbrHealthImpactTreatment?: string | null;
  mbrHealthDescription?: string | null;
  mbrHealthCreatedAt?: string;
  mbrHealthUpdatedAt?: string;
}

export type MbrTopicHealths = MbrTopicHealth;
export type MbrHealth = MbrTopicHealth;

export interface MbrTopicSpecialEvent {
  mbrSpecialEventId: string;
  mbrId: string;
  mbrSpecialEventTitle: string;
  mbrSpecialEventTypeCd: string;
  mbrSpecialEventRoleCd?: string | null;
  mbrSpecialEventDate?: string | null;
  mbrSpecialEventEndDate?: string | null;
  mbrSpecialEventYear?: number | null;
  mbrSpecialEventLocation?: string | null;
  mbrSpecialEventKeyPeople?: string | null;
  mbrSpecialEventHighlights?: string | null;
  mbrSpecialEventDescription?: string | null;
  mbrSpecialEventCreatedAt?: string;
  mbrSpecialEventUpdatedAt?: string;
}

export type MbrTopicSpecialEvents = MbrTopicSpecialEvent;
export type MbrSpecialEvent = MbrTopicSpecialEvent;




export interface MbrConnection {

  mbrConnectionId: string;
  mbrId: string;
  mbrConnectionMbrId: string;
  mbrConnectionCreatedAt?: string;
  mbrConnectionUpdatedAt?: string;
}

export interface MbrConnectionGrp {
  mbrConnectionGrpId: string;
  mbrConnectionId: string;
  grpId: string;
  mbrConnectionGrpCreatedAt?: string;
  mbrConnectionGrpUpdatedAt?: string;
}

export interface Cd {
  cdId: string;
  cdTag: string;
  cdValue: string;
  cdLabel?: string | null;
  cdSortOrder?: number | null;
  cdDesc?: string | null;
  cdCreatedAt?: string;
  cdUpdatedAt?: string;
}

export interface EventRecord {
  eventId: string;
  eventSiteCd?: string;
  eventActorId?: string;
  eventActorTypeCd?: string;
  eventCd?: string;
  eventDetail?: string;
  eventTagValue?: Record<string, any> | any;
  eventCreatedAt?: string;
  eventUpdatedAt?: string;
}

export interface EventCreate {
  eventSiteCd?: string;
  eventActorId?: string;
  eventActorTypeCd?: string;
  eventCd?: string;
  eventDetail?: string;
  eventTagValue?: Record<string, any>;
}

export type LookupCode = Cd | {
  cdId?: string;
  cdTag: string;
  cdValue: string;
  cdLabel?: string | null;
  cdDescription?: string | null;
  [key: string]: any;
};

export interface MbrContact {
  mbrContactId: string;
  mbrId: string;
  mbrContactEmail?: string;
  mbrContactMsg?: string;
  mbrContactReasonCd?: string;
  mbrContactResponseInd?: number;
  mbrContactResponseDt?: string;
  mbrContactMbrId?: string;
  grpId?: string;
  mbrContactCreatedAt?: string;
  mbrContactUpdatedAt?: string;
}

export interface MbrContactViaEmail {
  mbrContactViaEmailId: string;
  mbrId: string;
  inviteeEmail: string;
  grpId?: string | null;
  templateId?: string | null;
  personalMessage?: string | null;
  inviteStatusCd?: string;
  sentCount?: number;
  lastSentAt?: string;
  convertedMbrId?: string | null;
  convertedContactId?: string | null;
  convertedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface MbrMemorialContact {
  mbrMemorialContactId: string;
  mbrId: string;
  contactMbrId?: string | null;
  contactFirstName: string;
  contactLastName: string;
  contactEmail: string;
  contactPhone?: string | null;
  contactRelationshipCd: string;
  contactPriorityOrder: number;
  contactStatusCd: string;
  allowStoryPublishFlag: boolean;
  allowStoryEditFlag: boolean;
  allowPhotoManageFlag: boolean;
  allowBookOrderFlag: boolean;
  allowDownloadArchiveFlag: boolean;
  personalMessage?: string | null;
  verificationToken?: string | null;
  contactNotifiedDt?: string | null;
  contactConfirmedDt?: string | null;
  activationRequestedDt?: string | null;
  activationApprovedDt?: string | null;
  activationNotes?: string | null;
  mbrMemorialContactCreatedAt?: string;
  mbrMemorialContactUpdatedAt?: string;
}

export interface MbrAcct {
  mbrAcctId: string;
  mbrId: string;
  mbrAcctCreditBalance: number;
  mbrAcctLifetimeCreditsEarned: number;
  mbrAcctLifetimeCreditsUsed: number;
  mbrAcctVoiceCreditBalance?: number;
  mbrAcctLifetimeVoiceCreditsEarned?: number;
  mbrAcctVoiceLifetimeCreditsUsed?: number;
  mbrAcctImageCreditBalance?: number;
  mbrImageLifetimeCreditsEarned?: number;
  mbrImageLifetimeCreditsUse?: number;
  mbrAcctBookOrderCreditBalance?: number;
  mbrAcctLifetimeBookCreditsEarned?: number;
  mbrAcctLifetimeBookCreditsUsed?: number;
  mbrAcctStatusCd: string;
  mbrAcctTypeCd: string;
  mbrAcctLastActivityDate?: string | null;
  mbrAcctCreatedAt?: string;
  mbrAcctUpdatedAt?: string;
}

export interface MbrAcctActivity {
  mbrAcctActivityId: string;
  mbrAcctId: string;
  mbrId: string;
  mbrAcctActivityTypeCd: string;
  mbrAcctActivityDirectionCd: 'ADD' | 'SUB' | string;
  creditAmount: number;
  creditDelta: number;
  balanceBefore: number;
  balanceAfter: number;
  mbrAcctActivityDesc?: string | null;
  referenceTypeCd?: string | null;
  referenceId?: string | null;
  activityMetadata?: Record<string, any> | null;
  mbrAcctActivityCreatedAt?: string;
}

export interface CreditAdjustmentRequest {
  mbrId: string;
  creditAmount: number;
  directionCd: 'ADD' | 'SUB' | string;
  activityTypeCd: string;
  description?: string;
  referenceTypeCd?: string;
  referenceId?: string;
  metadata?: Record<string, any>;
}

export interface CreditAdjustmentResponse {
  account: MbrAcct;
  activity: MbrAcctActivity;
}

export interface AcctEventCredit {
  acctEventCreditId: string;
  eventCd: string;
  acctEventCdAmt: number;
  acctEventCreditDesc?: string | null;
  acctEventCreditCategoryCd: string;
  activeFlag: boolean;
  acctEventCreditCreatedAt?: string;
  acctEventCreditUpdatedAt?: string;
}

export interface MbrStoryActivity {
  actId: string;
  mbrId: string;
  mbrStoryId: string;
  actTypeCd: string;
  actMbrId?: string | null;
  actDate?: string | null;
  actCreatedAt?: string;
  actUpdatedAt?: string;
}

export interface MbrStat {
  statId: string;
  mbrId: string;
  statLastPublishedDt?: string | null;
  statStoriesPublishedCnt: number;
  statStoriesViewedCnt: number;
  statPhotoCnt?: number;
  statPhotoStorageMbAmt?: number;
  statAudioCnt?: number;
  statAudioStorageMbAmt?: number;
  statCreatedAt?: string;
  statUpdatedAt?: string;
}

export interface MbrStoryStat {
  mbrStoryStatId: string;
  mbrId: string;
  mbrStoryId: string;
  mbrStoryStatViewedCnt: number;
  mbrStoryStatCommentCnt: number;
  mbrStoryStatLikedCnt: number;
  mbrStoryStatCreatedAt?: string;
  mbrStoryStatUpdatedAt?: string;
}

export interface MbrAiUsageLog {
  mbrAiUsageLogId: string;
  mbrId: string;
  userId?: string | null;
  sessionId: string;
  sessionDate: string;
  requestCount: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  totalLatencyMs: number;
  successCount: number;
  errorCount: number;
  lastLatencyMs?: number | null;
  lastModelName?: string | null;
  lastStatusCode?: number | null;
  lastErrorMessage?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadataJson?: any;
  createdAt: string;
  lastUsedAt: string;
}

export interface MbrSettings {

  mbrSettingsId: string;
  mbrId: string;
  mbrSettingsAllowPublicFlag: boolean;
  mbrSettingsShowBirthYr: boolean;
  mbrSettingsShowGender: boolean;
  mbrSettingsShowRelationship: boolean;
  mbrSettingsShowTown: boolean;
  mbrSettingsShowWorksAt: boolean;
  mbrSettingsShowStudiedAt: boolean;
  mbrSettingsShowIntroduction: boolean;
  mbrSettingsShowPhotoGallery: boolean;
  mbrSettingsCreatedAt?: string;
  mbrSettingsUpdatedAt?: string;
}



export interface SignedUrlResponse {
  bucket: string;
  object_name: string;
  signed_url: string;
  method: string;
  expiration_minutes: number;
}




/**
 * Resolves the service base URL. If running in a browser accessed via a LAN IP or hostname
 * (e.g. from a mobile phone or another device on the network), and the configured URL targets
 * localhost or 127.0.0.1, this automatically swaps 'localhost' for the current window.location.hostname
 * so all devices on the local network can access backend services seamlessly.
 */
export function getServiceBaseUrl(port: number, envUrl?: string): string {
  if (typeof window !== 'undefined' && window.location) {
    const hostname = window.location.hostname;
    const isLocalAccess = hostname === 'localhost' || hostname === '127.0.0.1';

    if (!isLocalAccess && hostname) {
      // If envUrl is explicitly provided and points to a remote domain (not localhost/127.0.0.1), respect it
      if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
        return envUrl;
      }
      const protocol = window.location.protocol || 'http:';
      return `${protocol}//${hostname}:${port}`;
    }
  }
  return envUrl || `http://localhost:${port}`;
}

export const API_BASE_URL = getServiceBaseUrl(8000, import.meta.env.VITE_API_URL);

export function getAuthHeaders(existingHeaders: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...existingHeaders };
  try {
    const token = sessionStorage.getItem('sb_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  } catch {}
  return headers;
}

// Global module fetch interceptor to automatically attach Authorization Bearer token
const _nativeFetch = typeof window !== 'undefined' ? window.fetch.bind(window) : globalThis.fetch;
let _tokenRefreshPromise: Promise<string | null> | null = null;

async function ensureSessionToken(forceRefresh = false): Promise<string | null> {
  try {
    if (typeof window === 'undefined') return null;
    if (!forceRefresh) {
      const existing = sessionStorage.getItem('sb_token');
      if (existing) return existing;
    } else {
      sessionStorage.removeItem('sb_token');
    }

    let email: string | undefined;
    const userRaw = sessionStorage.getItem('user');
    if (userRaw) {
      try {
        const parsedUser = JSON.parse(userRaw);
        email = parsedUser?.email;
      } catch {}
    }
    if (!email) {
      const mbrRaw = sessionStorage.getItem('sb_current_mbr') || sessionStorage.getItem('mbr') || sessionStorage.getItem('sandbox_mbr');
      if (mbrRaw) {
        try {
          const parsedMbr = JSON.parse(mbrRaw);
          email = parsedMbr?.mbrEmailAddress || parsedMbr?.email;
        } catch {}
      }
    }
    if (!email) return null;

    if (!_tokenRefreshPromise) {
      _tokenRefreshPromise = _nativeFetch(`${API_BASE_URL}/users/social-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ email, is_token_refresh: true })
      })
        .then(async (res) => {
          if (!res.ok) return null;
          const data = await res.json();
          if (data?.access_token) {
            sessionStorage.setItem('sb_token', data.access_token);
            return data.access_token as string;
          }
          return null;
        })
        .catch(() => null)
        .finally(() => {
          _tokenRefreshPromise = null;
        });
    }
    return await _tokenRefreshPromise;
  } catch {
    return null;
  }
}

let _activeJwtRefreshPromise: Promise<string | null> | null = null;

/**
 * Proactively refreshes an active, still-valid JWT via POST /users/refresh
 * so active users are not abruptly logged out at the hard token TTL.
 */
export async function refreshActiveSessionToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const token = sessionStorage.getItem('sb_token');
  if (!token) return null;
  if (_activeJwtRefreshPromise) return await _activeJwtRefreshPromise;

  _activeJwtRefreshPromise = _nativeFetch(`${API_BASE_URL}/users/refresh`, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  })
    .then(async (res) => {
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.access_token) {
        sessionStorage.setItem('sb_token', data.access_token);
        return data.access_token as string;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      _activeJwtRefreshPromise = null;
    });

  return await _activeJwtRefreshPromise;
}

let _sessionExpiredDispatchedAt = 0;

const fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const headers = new Headers(init?.headers);
  const urlStr = typeof input === 'string' ? input : input.toString();
  const isAuthOrHealth =
    urlStr.includes('/users/login') ||
    urlStr.includes('/users/social-login') ||
    urlStr.includes('/users/refresh') ||
    urlStr.includes('/admins/login') ||
    urlStr.includes('/health');
  try {
    if (typeof window !== 'undefined' && !headers.has('x-session-id')) {
      let sid = sessionStorage.getItem('sb_session_id');
      if (!sid) {
        sid = 'sess_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now();
        sessionStorage.setItem('sb_session_id', sid);
      }
      headers.set('x-session-id', sid);
    }
  } catch {}
  try {
    if (typeof window !== 'undefined' && !headers.has('Authorization')) {
      const token = sessionStorage.getItem('sb_token');
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }
  } catch {}
  const response = await _nativeFetch(input, { ...init, headers });
  if (response.status === 401 && !isAuthOrHealth && typeof window !== 'undefined') {
    const hadLoggedInUser = Boolean(sessionStorage.getItem('user'));
    try {
      sessionStorage.removeItem('sb_token');
    } catch {}
    if (hadLoggedInUser && Date.now() - _sessionExpiredDispatchedAt > 2000) {
      _sessionExpiredDispatchedAt = Date.now();
      window.dispatchEvent(new CustomEvent('session-expired', { detail: { reason: 'unauthorized', url: urlStr } }));
    }
  }
  return response;
};


async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let errorMessage = `HTTP error! status: ${response.status}`;
    try {
      const errorData = await response.json();
      if (errorData?.detail) {
        errorMessage = Array.isArray(errorData.detail)
          ? errorData.detail.map((d: any) => d.msg || JSON.stringify(d)).join(', ')
          : errorData.detail;
      }
    } catch {
      // JSON parsing failed, use fallback message
    }
    const err: any = new Error(errorMessage);
    err.status = response.status;
    throw err;
  }
  return response.json();
}

export const taskApi = {
  /**
   * Check connection health of FastAPI server and database.
   */
  async checkHealth(): Promise<HealthCheckResponse> {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<HealthCheckResponse>(response);
  },

  /**
   * Fetch list of user accounts, optionally filtered by email (with wildcards).
   */
  async getUsers(email?: string): Promise<User[]> {
    let url = `${API_BASE_URL}/users`;
    if (email) {
      url += `?email=${encodeURIComponent(email)}`;
    }
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<User[]>(response);
  },

  /**
   * Fetch a user account by email address.
   */
  async getUserByEmail(email: string): Promise<User> {
    const response = await fetch(`${API_BASE_URL}/users/email/${encodeURIComponent(email)}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<User>(response);
  },

  /**
   * Fetch a member profile by member ID (mbrId) with short-TTL in-flight deduplication.
   */
  async getMemberById(mbrId: string): Promise<any> {
    const now = Date.now();
    const cached = _mbrByIdCache.get(mbrId);
    if (cached && now - cached.fetchedAt < 15000) {
      return cached.promise;
    }
    const promise = fetch(`${API_BASE_URL}/mbrs/${mbrId}?t=${now}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    })
      .then((response) => handleResponse<any>(response))
      .catch((err) => {
        _mbrByIdCache.delete(mbrId);
        throw err;
      });
    _mbrByIdCache.set(mbrId, { fetchedAt: now, promise });
    return promise;
  },

  /**
   * Fetch members list with optional query, name, location filters, proximity, and limit/skip.
   */
  async getMembers(params?: {
    query?: string;
    name?: string;
    location?: string;
    proximity?: string;
    proximity_lat?: number;
    proximity_lng?: number;
    public_only?: boolean;
    viewer_mbr_id?: string;
    connected_only?: boolean;
    exclude_connected_mbr_id?: string;
    limit?: number;
    skip?: number;
    signal?: AbortSignal;
  }): Promise<any[]> {
    const searchParams = new URLSearchParams();
    if (params?.query) searchParams.append('query', params.query);
    if (params?.name) searchParams.append('name', params.name);
    if (params?.location) searchParams.append('location', params.location);
    if (params?.proximity) searchParams.append('proximity', params.proximity);
    if (params?.proximity_lat !== undefined && params?.proximity_lat !== null) searchParams.append('proximity_lat', params.proximity_lat.toString());
    if (params?.proximity_lng !== undefined && params?.proximity_lng !== null) searchParams.append('proximity_lng', params.proximity_lng.toString());
    if (params?.public_only !== undefined) searchParams.append('public_only', params.public_only.toString());
    if (params?.viewer_mbr_id) searchParams.append('viewer_mbr_id', params.viewer_mbr_id);
    if (params?.connected_only !== undefined) searchParams.append('connected_only', params.connected_only.toString());
    if (params?.exclude_connected_mbr_id) searchParams.append('exclude_connected_mbr_id', params.exclude_connected_mbr_id);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbrs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      },
      signal: params?.signal
    });
    return handleResponse<any[]>(response);
  },

  /**
   * Fetch member profile by their associated user ID.
   */
  async getMemberByUserId(userId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbrs/user/${userId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<any>(response);
  },

  /**
   * Update an existing member profile record.
   */
  async updateMember(mbrId: string, member: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbrs/${mbrId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(member),
    });
    const res = await handleResponse<any>(response);
    _mbrByIdCache.set(mbrId, { fetchedAt: Date.now(), promise: Promise.resolve(res) });
    return res;
  },

  /**
   * Fetch list of family members for a given member ID.
   */
  async getFamilyMembers(mbrId: string): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-families/member/${mbrId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<any[]>(response);
  },

  /**
   * Create a new family member record.
   */
  async createFamilyMember(familyMember: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-families`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(familyMember),
    });
    return handleResponse<any>(response);
  },

  /**
   * Update an existing family member record.
   */
  async updateFamilyMember(mbrFamilyId: string, familyMember: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-families/${mbrFamilyId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(familyMember),
    });
    return handleResponse<any>(response);
  },

  /**
   * Delete a family member record.
   */
  async deleteFamilyMember(mbrFamilyId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-families/${mbrFamilyId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<any>(response);
  },

  /**
   * Fetch list of story craft writer personas.
   */
  async getChWriters(): Promise<any[]> {
    const now = Date.now();
    if (_chWritersCache && now < _chWritersCache.expiresAt) {
      return _chWritersCache.data;
    }
    if (_chWritersInFlight) return _chWritersInFlight;
    _chWritersInFlight = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/chWriters`, {
          method: 'GET',
          headers: { 'Accept': 'application/json' }
        });
        const data = await handleResponse<any[]>(response);
        _chWritersCache = { data, expiresAt: Date.now() + 300_000 };
        return data;
      } finally {
        _chWritersInFlight = null;
      }
    })();
    return _chWritersInFlight;
  },

  /**
   * Fetch preferences for a given member ID.
   */
  async getMemberPreferences(mbrId: string): Promise<any> {
    const now = Date.now();
    const cached = _mbrPrefsCache.get(mbrId);
    if (cached && now - cached.fetchedAt < 15000) {
      return cached.promise;
    }
    const promise = fetch(`${API_BASE_URL}/mbr-preferences/member/${mbrId}?t=${now}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache'
      }
    })
      .then((response) => handleResponse<any>(response))
      .catch((err) => {
        _mbrPrefsCache.delete(mbrId);
        throw err;
      });
    _mbrPrefsCache.set(mbrId, { fetchedAt: now, promise });
    return promise;
  },

  /**
   * Save member preferences (Create or Update).
   */
  async saveMemberPreferences(mbrPrefId: string | null, payload: any): Promise<any> {
    const method = mbrPrefId ? 'PUT' : 'POST';
    const url = mbrPrefId ? `${API_BASE_URL}/mbr-preferences/${mbrPrefId}` : `${API_BASE_URL}/mbr-preferences`;
    const response = await fetch(url, {
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    const res = await handleResponse<any>(response);
    if (payload?.mbrId) {
      _mbrPrefsCache.set(payload.mbrId, { fetchedAt: Date.now(), promise: Promise.resolve(res) });
    } else {
      _mbrPrefsCache.clear();
    }
    return res;
  },

  /**
   * Fetch lookup codes by category tag.
   */
  async getLookupCodes(tag: string): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/cds?tag=${encodeURIComponent(tag)}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<any[]>(response);
  },

  /**
   * Fetch all residences for a given member.
   */
  async getResidences(mbrId: string): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-residences/member/${mbrId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<any[]>(response);
  },

  /**
   * Create a new residence record.
   */
  async createResidence(residence: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-residences`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(residence),
    });
    return handleResponse<any>(response);
  },

  /**
   * Update an existing residence record.
   */
  async updateResidence(mbrResidenceId: string, residence: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-residences/${mbrResidenceId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(residence),
    });
    return handleResponse<any>(response);
  },

  /**
   * Delete a residence record.
   */
  async deleteResidence(mbrResidenceId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-residences/${mbrResidenceId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<any>(response);
  },

  /**
   * Fetch all activities for a given member.
   */
  async getActivities(mbrId: string): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-activities/member/${mbrId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<any[]>(response);
  },

  /**
   * Create a new activity record.
   */
  async createActivity(activity: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-activities`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(activity),
    });
    return handleResponse<any>(response);
  },

  /**
   * Update an existing activity record.
   */
  async updateActivity(mbrActivityId: string, activity: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-activities/${mbrActivityId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(activity),
    });
    return handleResponse<any>(response);
  },

  /**
   * Delete an activity record.
   */
  async deleteActivity(mbrActivityId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-activities/${mbrActivityId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<any>(response);
  },

  /**
   * Fetch all relationships for a given member.
   */
  async getRelationships(mbrId: string): Promise<MbrTopicRelationship[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-relationships/member/${mbrId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicRelationship[]>(response);
  },

  /**
   * Create a new relationship record.
   */
  async createRelationship(relationship: Partial<MbrTopicRelationship>): Promise<MbrTopicRelationship> {
    const response = await fetch(`${API_BASE_URL}/mbr-relationships`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(relationship),
    });
    return handleResponse<MbrTopicRelationship>(response);
  },

  /**
   * Update an existing relationship record.
   */
  async updateRelationship(mbrRelationshipId: string, relationship: Partial<MbrTopicRelationship>): Promise<MbrTopicRelationship> {
    const response = await fetch(`${API_BASE_URL}/mbr-relationships/${mbrRelationshipId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(relationship),
    });
    return handleResponse<MbrTopicRelationship>(response);
  },

  /**
   * Delete a relationship record.
   */
  async deleteRelationship(mbrRelationshipId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-relationships/${mbrRelationshipId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<any>(response);
  },

  /**
   * Fetch all trips for a given member.
   */
  async getMemberTrips(mbrId: string): Promise<MbrTopicTrip[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-trips/member/${mbrId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicTrip[]>(response);
  },

  /**
   * Create a new trip record.
   */
  async createTrip(trip: Partial<MbrTopicTrip>): Promise<MbrTopicTrip> {
    const response = await fetch(`${API_BASE_URL}/mbr-trips`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(trip),
    });
    return handleResponse<MbrTopicTrip>(response);
  },

  /**
   * Update an existing trip record.
   */
  async updateTrip(tripId: string, trip: Partial<MbrTopicTrip>): Promise<MbrTopicTrip> {
    const response = await fetch(`${API_BASE_URL}/mbr-trips/${tripId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(trip),
    });
    return handleResponse<MbrTopicTrip>(response);
  },

  /**
   * Delete a trip record.
   */
  async deleteTrip(tripId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-trips/${tripId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<any>(response);
  },

  /**
   * Fetch all health records for a given member.
   */
  async getMemberHealthRecords(mbrId: string): Promise<MbrTopicHealth[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-health/member/${mbrId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicHealth[]>(response);
  },

  /**
   * Create a new health record.
   */
  async createHealthRecord(health: Partial<MbrTopicHealth>): Promise<MbrTopicHealth> {
    const response = await fetch(`${API_BASE_URL}/mbr-health`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(health),
    });
    return handleResponse<MbrTopicHealth>(response);
  },

  /**
   * Update an existing health record.
   */
  async updateHealthRecord(mbrHealthId: string, health: Partial<MbrTopicHealth>): Promise<MbrTopicHealth> {
    const response = await fetch(`${API_BASE_URL}/mbr-health/${mbrHealthId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(health),
    });
    return handleResponse<MbrTopicHealth>(response);
  },

  /**
   * Delete a health record.
   */
  async deleteHealthRecord(mbrHealthId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-health/${mbrHealthId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<any>(response);
  },

  /**
   * Fetch all special event records for a given member.
   */
  async getMemberSpecialEvents(mbrId: string): Promise<MbrTopicSpecialEvent[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-special-events/member/${mbrId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicSpecialEvent[]>(response);
  },

  async getSpecialEvents(mbrId: string): Promise<MbrTopicSpecialEvent[]> {
    return this.getMemberSpecialEvents(mbrId);
  },

  /**
   * Create a new special event record.
   */
  async createSpecialEvent(event: Partial<MbrTopicSpecialEvent>): Promise<MbrTopicSpecialEvent> {
    const response = await fetch(`${API_BASE_URL}/mbr-special-events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(event),
    });
    return handleResponse<MbrTopicSpecialEvent>(response);
  },

  /**
   * Update an existing special event record.
   */
  async updateSpecialEvent(mbrSpecialEventId: string, event: Partial<MbrTopicSpecialEvent>): Promise<MbrTopicSpecialEvent> {
    const response = await fetch(`${API_BASE_URL}/mbr-special-events/${mbrSpecialEventId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(event),
    });
    return handleResponse<MbrTopicSpecialEvent>(response);
  },

  /**
   * Delete a special event record.
   */
  async deleteSpecialEvent(mbrSpecialEventId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-special-events/${mbrSpecialEventId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<any>(response);
  },





  /**
   * Fetch all achievements for a given member.
   */
  async getAchievements(mbrId: string): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-achievements/member/${mbrId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<any[]>(response);
  },

  /**
   * Create a new achievement record.
   */
  async createAchievement(achievement: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-achievements`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(achievement),
    });
    return handleResponse<any>(response);
  },

  /**
   * Update an existing achievement record.
   */
  async updateAchievement(mbrAchievementId: string, achievement: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-achievements/${mbrAchievementId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(achievement),
    });
    return handleResponse<any>(response);
  },

  /**
   * Delete an achievement record.
   */
  async deleteAchievement(mbrAchievementId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-achievements/${mbrAchievementId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<any>(response);
  },

  /**
   * Fetch all education records for a given member.
   */
  async getEducations(mbrId: string): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-educations/member/${mbrId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<any[]>(response);
  },

  /**
   * Create a new education record.
   */
  async createEducation(education: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-educations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(education),
    });
    return handleResponse<any>(response);
  },

  /**
   * Update an existing education record.
   */
  async updateEducation(mbrEducationId: string, education: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-educations/${mbrEducationId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(education),
    });
    return handleResponse<any>(response);
  },

  /**
   * Delete an education record.
   */
  async deleteEducation(mbrEducationId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-educations/${mbrEducationId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<any>(response);
  },

  /**
   * Fetch all employment records for a given member.
   */
  async getEmployments(mbrId: string): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-employments/member/${mbrId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<any[]>(response);
  },

  /**
   * Create a new employment record.
   */
  async createEmployment(employment: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-employments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(employment),
    });
    return handleResponse<any>(response);
  },

  /**
   * Update an existing employment record.
   */
  async updateEmployment(mbrEmploymentId: string, employment: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-employments/${mbrEmploymentId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(employment),
    });
    return handleResponse<any>(response);
  },

  /**
   * Reorder a member's employment records in a single atomic request.
   */
  async reorderEmployments(mbrId: string, orderedIds: string[]): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-employments/reorder`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ mbrId, orderedIds }),
    });
    return handleResponse<any[]>(response);
  },

  /**
   * Delete an employment record.
   */
  async deleteEmployment(mbrEmploymentId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/mbr-employments/${mbrEmploymentId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<any>(response);
  },

  /**
   * Fetch all custom topics for a given member.
   */
  async getCustomTopics(mbrId: string): Promise<TopicCustom[]> {
    const response = await fetch(`${API_BASE_URL}/topic-customs/member/${mbrId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<TopicCustom[]>(response);
  },

  /**
   * Fetch a single custom topic by ID.
   */
  async getCustomTopic(topicCustomId: string): Promise<TopicCustom> {
    const response = await fetch(`${API_BASE_URL}/topic-customs/${topicCustomId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      }
    });
    return handleResponse<TopicCustom>(response);
  },

  /**
   * Create a new custom topic record.
   */
  async createCustomTopic(customTopic: Partial<TopicCustom>): Promise<TopicCustom> {
    const response = await fetch(`${API_BASE_URL}/topic-customs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(customTopic),
    });
    return handleResponse<TopicCustom>(response);
  },

  /**
   * Update an existing custom topic record.
   */
  async updateCustomTopic(topicCustomId: string, customTopic: Partial<TopicCustom>): Promise<TopicCustom> {
    const response = await fetch(`${API_BASE_URL}/topic-customs/${topicCustomId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(customTopic),
    });
    return handleResponse<TopicCustom>(response);
  },

  /**
   * Delete a custom topic record.
   */
  async deleteCustomTopic(topicCustomId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/topic-customs/${topicCustomId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<any>(response);
  },

  /**
   * Fetch all stories, optionally filtered by a specific member ID.
   */
  /**
   * Lightweight composite Home page summary (top N own stories + top N connected feed stories,
   * metadata only — zero full story bodies). Deduplicated in-flight across Home cards.
   */
  async getHomeStoriesSummary(
    mbrId: string,
    limit: number = 5,
    forceRefresh: boolean = false
  ): Promise<{
    recentOwnStories: Array<{
      mbrStoryId: string;
      mbrStoryTitle: string;
      topicLabel: string;
      navSection: string;
      mbrStoryPublishStatusCd?: string;
      mbrStoryPublishedDate?: string | null;
      mbrStoryUpdatedAt?: string | null;
      mbrStoryCreatedAt?: string | null;
      hasPhoto: boolean;
    }>;
    recentFeedStories: Array<{
      mbrStoryId: string;
      mbrStoryTitle: string;
      authorMbrId: string;
      authorName: string;
      mbrStoryPublishedDate?: string | null;
      mbrStoryUpdatedAt?: string | null;
      mbrStoryCreatedAt?: string | null;
      hasPhoto: boolean;
      isUnread: boolean;
    }>;
  }> {
    const cacheKey = `${mbrId}|${limit}`;
    const now = Date.now();
    if (!forceRefresh) {
      const cached = _homeStoriesSummaryCache.get(cacheKey);
      if (cached && now - cached.fetchedAt < 15000) {
        return cached.promise;
      }
    }
    const promise = fetch(
      `${API_BASE_URL}/mbr-stories/home-summary/${encodeURIComponent(mbrId)}?limit=${limit}`,
      {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      }
    )
      .then((response) => handleResponse<any>(response))
      .catch((err) => {
        _homeStoriesSummaryCache.delete(cacheKey);
        throw err;
      });
    _homeStoriesSummaryCache.set(cacheKey, { fetchedAt: now, promise });
    return promise;
  },

  /**
   * Fetch pre-aggregated, access-filtered Member Story Feed for a viewer in a single request.
   */
  async getMemberStoryFeed(viewerMbrId: string, limit: number = 200, authorMbrId?: string): Promise<{
    stories: any[];
    readStoryIds: string[];
    connectedCirclesCount: number;
  }> {
    const params = new URLSearchParams({ limit: String(limit) });
    if (authorMbrId) {
      params.set('author_mbr_id', authorMbrId);
    }
    const response = await fetch(
      `${API_BASE_URL}/mbr-stories/feed/${encodeURIComponent(viewerMbrId)}?${params.toString()}`,
      {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      }
    );
    return handleResponse<{
      stories: any[];
      readStoryIds: string[];
      connectedCirclesCount: number;
    }>(response);
  },

  async getStories(mbrId?: string, limit: number = 200, skip: number = 0): Promise<MbrStory[]> {
    const url = mbrId
      ? `${API_BASE_URL}/mbr-stories/member/${mbrId}?t=${Date.now()}`
      : `${API_BASE_URL}/mbr-stories?skip=${skip}&limit=${limit}&t=${Date.now()}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrStory[]>(response);
  },

  /**
   * Fetch a single story by ID, with optional viewer tracking.
   */
  async getStoryById(mbrStoryId: string, viewerMbrId?: string): Promise<MbrStory> {
    const url = viewerMbrId
      ? `${API_BASE_URL}/mbr-stories/${mbrStoryId}?viewer_mbr_id=${encodeURIComponent(viewerMbrId)}&t=${Date.now()}`
      : `${API_BASE_URL}/mbr-stories/${mbrStoryId}?t=${Date.now()}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrStory>(response);
  },

  /**
   * Create a new member story record.
   */
  async createStory(story: Partial<MbrStory>): Promise<MbrStory> {
    const response = await fetch(`${API_BASE_URL}/mbr-stories`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(story),
    });
    return handleResponse<MbrStory>(response);
  },

  /**
   * Update an existing story record.
   */
  async updateStory(mbrStoryId: string, story: Partial<MbrStory>): Promise<MbrStory> {
    const response = await fetch(`${API_BASE_URL}/mbr-stories/${mbrStoryId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(story),
    });
    return handleResponse<MbrStory>(response);
  },

  /**
   * Delete a story record.
   */
  async deleteStory(mbrStoryId: string): Promise<MbrStory> {
    const response = await fetch(`${API_BASE_URL}/mbr-stories/${mbrStoryId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrStory>(response);
  },

  /**
   * Notify selected connected members about a published story via BackStory Messaging Inbox,
   * and optionally send them an email teaser alert.
   */
  async notifyStoryConnections(
    mbrStoryId: string,
    payload: {
      recipientMbrIds: string[];
      sendEmail?: boolean;
      personalMessage?: string;
      storyExcerpt?: string;
    }
  ): Promise<{
    notifiedCount: number;
    emailedCount: number;
    recipientNames: string[];
    mbrMessageId?: string | null;
    message: string;
  }> {
    const response = await fetch(`${API_BASE_URL}/mbr-stories/${mbrStoryId}/notify-connections`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  /**
   * Fetch all media records for a specific member ID.
   */
  async getMemberMedia(
    mbrId: string,
    options?: { excludeAudio?: boolean; categoryCd?: string; mediaType?: string }
  ): Promise<MbrMedia[]> {
    if (!mbrId) return [];
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(mbrId);
    if (!isUuid) return [];
    try {
      const params = new URLSearchParams();
      if (options?.excludeAudio) params.append('exclude_audio', 'true');
      if (options?.categoryCd) params.append('category_cd', options.categoryCd);
      if (options?.mediaType) params.append('media_type', options.mediaType);
      const queryStr = params.toString() ? `?${params.toString()}` : '';

      const response = await fetch(`${API_BASE_URL}/mbr-media/member/${mbrId}${queryStr}`, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          'Accept': 'application/json',
        },
      });
      if (response.status === 404) {
        return [];
      }
      return await handleResponse<MbrMedia[]>(response);
    } catch (e) {
      console.warn(`Could not fetch media for member ${mbrId}:`, e);
      return [];
    }
  },

  /**
   * Fetch a single member media record by ID.
   */
  async getMemberMediaById(mbrMediaId: string): Promise<MbrMedia> {
    const response = await fetch(`${API_BASE_URL}/mbr-media/${mbrMediaId}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrMedia>(response);
  },

  /**
   * Create a new member media record.
   */
  async createMemberMedia(mbrMedia: Partial<MbrMedia>): Promise<MbrMedia> {
    const response = await fetch(`${API_BASE_URL}/mbr-media`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(mbrMedia),
    });
    return handleResponse<MbrMedia>(response);
  },

  /**
   * Update an existing member media record.
   */
  async updateMemberMedia(mbrMediaId: string, mbrMedia: Partial<MbrMedia>): Promise<MbrMedia> {
    const response = await fetch(`${API_BASE_URL}/mbr-media/${mbrMediaId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(mbrMedia),
    });
    return handleResponse<MbrMedia>(response);
  },

  async reorderMemberMedia(mbrId: string, orderedMediaIds: string[]): Promise<{ success: boolean; updatedCount: number }> {
    const response = await fetch(`${API_BASE_URL}/mbr-media/member/${mbrId}/reorder`, {
      method: 'PUT',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      }),
      body: JSON.stringify({ orderedMediaIds }),
    });
    return handleResponse<{ success: boolean; updatedCount: number }>(response);
  },

  /**
   * Delete a member media record.
   */
  async deleteMemberMedia(mbrMediaId: string): Promise<MbrMedia> {
    const response = await fetch(`${API_BASE_URL}/mbr-media/${mbrMediaId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrMedia>(response);
  },

  /**
   * Fetch code lookup records from the cd table, optionally filtered by cdTag.
   */
  async getCds(tag?: string, limit: number = 200, skip: number = 0): Promise<Cd[]> {
    const cacheKey = `${(tag || '').trim()}|${limit}|${skip}`;
    const now = Date.now();
    const cached = _cdsCache.get(cacheKey);
    if (cached && now - cached.fetchedAt < 60000) {
      return cached.promise;
    }
    let url = `${API_BASE_URL}/cds?skip=${skip}&limit=${limit}`;
    if (tag && tag.trim() !== '') {
      url += `&tag=${encodeURIComponent(tag.trim())}`;
    }
    const promise = fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    })
      .then((response) => handleResponse<Cd[]>(response))
      .catch((err) => {
        _cdsCache.delete(cacheKey);
        throw err;
      });
    _cdsCache.set(cacheKey, { fetchedAt: now, promise });
    return promise;
  },

  /**
   * Fetch a single code record by cdId.
   */
  async getCdById(cdId: string): Promise<Cd> {
    const response = await fetch(`${API_BASE_URL}/cds/${cdId}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<Cd>(response);
  },

  /**
   * Create a new code record.
   */
  async createCd(cd: Partial<Cd>): Promise<Cd> {
    const response = await fetch(`${API_BASE_URL}/cds`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(cd),
    });
    return handleResponse<Cd>(response);
  },

  /**
   * Update an existing code record.
   */
  async updateCd(cdId: string, cd: Partial<Cd>): Promise<Cd> {
    const response = await fetch(`${API_BASE_URL}/cds/${cdId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(cd),
    });
    return handleResponse<Cd>(response);
  },

  /**
   * Delete a code record.
   */
  async deleteCd(cdId: string): Promise<Cd> {
    const response = await fetch(`${API_BASE_URL}/cds/${cdId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<Cd>(response);
  },

  /**
   * Fetch all topics.
   */
  async getTopics(query?: string, limit: number = 100, skip: number = 0): Promise<Topic[]> {
    const cacheKey = `${(query || '').trim()}|${limit}|${skip}`;
    const now = Date.now();
    const cached = _topicsCache.get(cacheKey);
    if (cached && now - cached.fetchedAt < 60000) {
      return cached.promise;
    }
    let url = `${API_BASE_URL}/topics?skip=${skip}&limit=${limit}`;
    if (query && query.trim() !== '') {
      url += `&query=${encodeURIComponent(query.trim())}`;
    }
    const promise = fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    })
      .then((response) => handleResponse<Topic[]>(response))
      .catch((err) => {
        _topicsCache.delete(cacheKey);
        throw err;
      });
    _topicsCache.set(cacheKey, { fetchedAt: now, promise });
    return promise;
  },

  /**
   * Fetch all global groups.
   */
  async getGroupsGlobal(query?: string, limit: number = 100, skip: number = 0): Promise<GroupGlobal[]> {
    const isDefaultLookup = (!query || query.trim() === '') && skip === 0 && limit === 100;
    if (isDefaultLookup) {
      const now = Date.now();
      if (_groupsGlobalCache && now < _groupsGlobalCache.expiresAt) {
        return _groupsGlobalCache.data;
      }
      if (_groupsGlobalInFlight) return _groupsGlobalInFlight;
    }
    const fetchPromise = (async () => {
      try {
        let url = `${API_BASE_URL}/groupGlobals?skip=${skip}&limit=${limit}`;
        if (query && query.trim() !== '') {
          url += `&query=${encodeURIComponent(query.trim())}`;
        }
        const response = await fetch(url, {
          method: 'GET',
          headers: { 'Accept': 'application/json' }
        });
        const data = await handleResponse<GroupGlobal[]>(response);
        if (isDefaultLookup) {
          _groupsGlobalCache = { data, expiresAt: Date.now() + 60_000 };
        }
        return data;
      } finally {
        if (isDefaultLookup) _groupsGlobalInFlight = null;
      }
    })();
    if (isDefaultLookup) _groupsGlobalInFlight = fetchPromise;
    return fetchPromise;
  },

  /**
   * Alias for getGroupsGlobal.
   */
  async getGlobalGroups(query?: string, limit: number = 100, skip: number = 0): Promise<GroupGlobal[]> {
    return this.getGroupsGlobal(query, limit, skip);
  },

  /**
   * Fetch custom groups for a specific member.
   */
  async getGroupsCustom(mbrId: string, query?: string, limit: number = 100, skip: number = 0): Promise<GroupCustom[]> {
    let url = `${API_BASE_URL}/groupCustoms?mbr_id=${encodeURIComponent(mbrId)}&skip=${skip}&limit=${limit}&t=${Date.now()}`;
    if (query && query.trim() !== '') {
      url += `&query=${encodeURIComponent(query.trim())}`;
    }
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<GroupCustom[]>(response);
  },

  /**
   * Alias for getGroupsCustom.
   */
  async getMemberCustomGroups(mbrId: string, query?: string, limit: number = 100, skip: number = 0): Promise<GroupCustom[]> {
    return this.getGroupsCustom(mbrId, query, limit, skip);
  },

  /**
   * Fetch member topic group privilege records.
   */
  async getMemberTopicGroupPrivs(params?: { mbrId?: string; topicId?: string; grpId?: string; limit?: number; skip?: number }): Promise<MbrTopicGroupPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.topicId) searchParams.append('topic_id', params.topicId);
    if (params?.grpId) searchParams.append('grp_id', params.grpId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-topic-group-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicGroupPrivs[]>(response);
  },

  /**
   * Create a single member topic group privilege record.
   */
  async createMemberTopicGroupPriv(priv: Partial<MbrTopicGroupPrivs>): Promise<MbrTopicGroupPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-group-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicGroupPrivs>(response);
  },

  /**
   * Update a member topic group privilege record.
   */
  async updateMemberTopicGroupPriv(privId: string, priv: Partial<MbrTopicGroupPrivs>): Promise<MbrTopicGroupPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-group-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicGroupPrivs>(response);
  },

  /**
   * Delete a member topic group privilege record.
   */
  async deleteMemberTopicGroupPriv(privId: string): Promise<MbrTopicGroupPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-group-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrTopicGroupPrivs>(response);
  },

  /**
   * Fetch member story group privilege records.
   */
  async getMemberAlbumGroupPrivs(params?: { mbrId?: string; albumId?: string; grpId?: string; limit?: number; skip?: number }): Promise<MbrAlbumGroupPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.albumId) searchParams.append('album_id', params.albumId);
    if (params?.grpId) searchParams.append('grp_id', params.grpId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-album-group-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrAlbumGroupPrivs[]>(response);
  },

  async createMemberAlbumGroupPriv(priv: Partial<MbrAlbumGroupPrivs>): Promise<MbrAlbumGroupPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-album-group-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrAlbumGroupPrivs>(response);
  },

  async updateMemberAlbumGroupPriv(privId: string, priv: Partial<MbrAlbumGroupPrivs>): Promise<MbrAlbumGroupPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-album-group-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrAlbumGroupPrivs>(response);
  },

  async deleteMemberAlbumGroupPriv(privId: string): Promise<MbrAlbumGroupPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-album-group-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrAlbumGroupPrivs>(response);
  },

  async getMemberAlbumConnectionPrivs(params?: { mbrId?: string; albumId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrAlbumConnectionPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.albumId) searchParams.append('album_id', params.albumId);
    if (params?.mbrConnectionMbrId) searchParams.append('mbr_connection_mbr_id', params.mbrConnectionMbrId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-album-connection-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrAlbumConnectionPrivs[]>(response);
  },

  async createMemberAlbumConnectionPriv(priv: Partial<MbrAlbumConnectionPrivs>): Promise<MbrAlbumConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-album-connection-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrAlbumConnectionPrivs>(response);
  },

  async updateMemberAlbumConnectionPriv(privId: string, priv: Partial<MbrAlbumConnectionPrivs>): Promise<MbrAlbumConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-album-connection-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrAlbumConnectionPrivs>(response);
  },

  async deleteMemberAlbumConnectionPriv(privId: string): Promise<MbrAlbumConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-album-connection-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrAlbumConnectionPrivs>(response);
  },

  async getMemberStoryGroupPrivs(params?: { mbrId?: string; mbrStoryId?: string; grpId?: string; limit?: number; skip?: number }): Promise<MbrStoryGroupPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.mbrStoryId) searchParams.append('mbr_story_id', params.mbrStoryId);
    if (params?.grpId) searchParams.append('grp_id', params.grpId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-story-group-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrStoryGroupPrivs[]>(response);
  },

  /**
   * Create a single member story group privilege record.
   */
  async createMemberStoryGroupPriv(priv: Partial<MbrStoryGroupPrivs>): Promise<MbrStoryGroupPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-group-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrStoryGroupPrivs>(response);
  },

  /**
   * Update a member story group privilege record.
   */
  async updateMemberStoryGroupPriv(privId: string, priv: Partial<MbrStoryGroupPrivs>): Promise<MbrStoryGroupPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-group-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrStoryGroupPrivs>(response);
  },

  /**
   * Delete a member story group privilege record.
   */
  async deleteMemberStoryGroupPriv(privId: string): Promise<MbrStoryGroupPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-group-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrStoryGroupPrivs>(response);
  },

  /**
   * Fetch member story connection privilege records.
   */
  async getMemberStoryConnectionPrivs(params?: { mbrId?: string; mbrStoryId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrStoryConnectionPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.mbrStoryId) searchParams.append('mbr_story_id', params.mbrStoryId);
    if (params?.mbrConnectionMbrId) searchParams.append('mbr_connection_mbr_id', params.mbrConnectionMbrId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-story-connection-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrStoryConnectionPrivs[]>(response);
  },

  /**
   * Create a single member story connection privilege record.
   */
  async createMemberStoryConnectionPriv(priv: Partial<MbrStoryConnectionPrivs>): Promise<MbrStoryConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-connection-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrStoryConnectionPrivs>(response);
  },

  /**
   * Fetch TopicAchievementsConnectionPriv records.
   */
  async getMemberTopicAchievementsConnectionPrivs(params?: { mbrId?: string; mbrAchievementId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicAchievementsConnectionPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.mbrAchievementId) searchParams.append('mbr_achievement_id', params.mbrAchievementId);
    if (params?.mbrConnectionMbrId) searchParams.append('mbr_connection_mbr_id', params.mbrConnectionMbrId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-topic-achievements-connection-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicAchievementsConnectionPrivs[]>(response);
  },

  /**
   * Create TopicAchievementsConnectionPriv record.
   */
  async createMemberTopicAchievementsConnectionPriv(priv: Partial<MbrTopicAchievementsConnectionPrivs>): Promise<MbrTopicAchievementsConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-achievements-connection-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicAchievementsConnectionPrivs>(response);
  },

  /**
   * Update TopicAchievementsConnectionPriv record.
   */
  async updateMemberTopicAchievementsConnectionPriv(privId: string, priv: Partial<MbrTopicAchievementsConnectionPrivs>): Promise<MbrTopicAchievementsConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-achievements-connection-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicAchievementsConnectionPrivs>(response);
  },

  /**
   * Delete TopicAchievementsConnectionPriv record.
   */
  async deleteMemberTopicAchievementsConnectionPriv(privId: string): Promise<MbrTopicAchievementsConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-achievements-connection-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrTopicAchievementsConnectionPrivs>(response);
  },

  /**
   * Fetch TopicActivityConnectionPriv records.
   */
  async getMemberTopicActivityConnectionPrivs(params?: { mbrId?: string; mbrActivityId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicActivityConnectionPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.mbrActivityId) searchParams.append('mbr_activity_id', params.mbrActivityId);
    if (params?.mbrConnectionMbrId) searchParams.append('mbr_connection_mbr_id', params.mbrConnectionMbrId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-topic-activity-connection-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicActivityConnectionPrivs[]>(response);
  },

  /**
   * Create TopicActivityConnectionPriv record.
   */
  async createMemberTopicActivityConnectionPriv(priv: Partial<MbrTopicActivityConnectionPrivs>): Promise<MbrTopicActivityConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-activity-connection-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicActivityConnectionPrivs>(response);
  },

  /**
   * Update TopicActivityConnectionPriv record.
   */
  async updateMemberTopicActivityConnectionPriv(privId: string, priv: Partial<MbrTopicActivityConnectionPrivs>): Promise<MbrTopicActivityConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-activity-connection-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicActivityConnectionPrivs>(response);
  },

  /**
   * Delete TopicActivityConnectionPriv record.
   */
  async deleteMemberTopicActivityConnectionPriv(privId: string): Promise<MbrTopicActivityConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-activity-connection-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrTopicActivityConnectionPrivs>(response);
  },

  /**
   * Fetch TopicEducationConnectionPriv records.
   */
  async getMemberTopicEducationConnectionPrivs(params?: { mbrId?: string; mbrEducationId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicEducationConnectionPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.mbrEducationId) searchParams.append('mbr_education_id', params.mbrEducationId);
    if (params?.mbrConnectionMbrId) searchParams.append('mbr_connection_mbr_id', params.mbrConnectionMbrId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-topic-education-connection-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicEducationConnectionPrivs[]>(response);
  },

  /**
   * Create TopicEducationConnectionPriv record.
   */
  async createMemberTopicEducationConnectionPriv(priv: Partial<MbrTopicEducationConnectionPrivs>): Promise<MbrTopicEducationConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-education-connection-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicEducationConnectionPrivs>(response);
  },

  /**
   * Update TopicEducationConnectionPriv record.
   */
  async updateMemberTopicEducationConnectionPriv(privId: string, priv: Partial<MbrTopicEducationConnectionPrivs>): Promise<MbrTopicEducationConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-education-connection-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicEducationConnectionPrivs>(response);
  },

  /**
   * Delete TopicEducationConnectionPriv record.
   */
  async deleteMemberTopicEducationConnectionPriv(privId: string): Promise<MbrTopicEducationConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-education-connection-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrTopicEducationConnectionPrivs>(response);
  },

  /**
   * Fetch TopicEmploymentConnectionPriv records.
   */
  async getMemberTopicEmploymentConnectionPrivs(params?: { mbrId?: string; mbrEmploymentId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicEmploymentConnectionPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.mbrEmploymentId) searchParams.append('mbr_employment_id', params.mbrEmploymentId);
    if (params?.mbrConnectionMbrId) searchParams.append('mbr_connection_mbr_id', params.mbrConnectionMbrId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-topic-employment-connection-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicEmploymentConnectionPrivs[]>(response);
  },

  /**
   * Create TopicEmploymentConnectionPriv record.
   */
  async createMemberTopicEmploymentConnectionPriv(priv: Partial<MbrTopicEmploymentConnectionPrivs>): Promise<MbrTopicEmploymentConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-employment-connection-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicEmploymentConnectionPrivs>(response);
  },

  /**
   * Update TopicEmploymentConnectionPriv record.
   */
  async updateMemberTopicEmploymentConnectionPriv(privId: string, priv: Partial<MbrTopicEmploymentConnectionPrivs>): Promise<MbrTopicEmploymentConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-employment-connection-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicEmploymentConnectionPrivs>(response);
  },

  /**
   * Delete TopicEmploymentConnectionPriv record.
   */
  async deleteMemberTopicEmploymentConnectionPriv(privId: string): Promise<MbrTopicEmploymentConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-employment-connection-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrTopicEmploymentConnectionPrivs>(response);
  },

  /**
   * Fetch TopicFamilyConnectionPriv records.
   */
  async getMemberTopicFamilyConnectionPrivs(params?: { mbrId?: string; mbrFamilyId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicFamilyConnectionPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.mbrFamilyId) searchParams.append('mbr_family_id', params.mbrFamilyId);
    if (params?.mbrConnectionMbrId) searchParams.append('mbr_connection_mbr_id', params.mbrConnectionMbrId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-topic-family-connection-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicFamilyConnectionPrivs[]>(response);
  },

  /**
   * Create TopicFamilyConnectionPriv record.
   */
  async createMemberTopicFamilyConnectionPriv(priv: Partial<MbrTopicFamilyConnectionPrivs>): Promise<MbrTopicFamilyConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-family-connection-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicFamilyConnectionPrivs>(response);
  },

  /**
   * Update TopicFamilyConnectionPriv record.
   */
  async updateMemberTopicFamilyConnectionPriv(privId: string, priv: Partial<MbrTopicFamilyConnectionPrivs>): Promise<MbrTopicFamilyConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-family-connection-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicFamilyConnectionPrivs>(response);
  },

  /**
   * Delete TopicFamilyConnectionPriv record.
   */
  async deleteMemberTopicFamilyConnectionPriv(privId: string): Promise<MbrTopicFamilyConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-family-connection-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrTopicFamilyConnectionPrivs>(response);
  },

  /**
   * Fetch TopicHealthConnectionPriv records.
   */
  async getMemberTopicHealthConnectionPrivs(params?: { mbrId?: string; mbrHealthId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicHealthConnectionPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.mbrHealthId) searchParams.append('mbr_health_id', params.mbrHealthId);
    if (params?.mbrConnectionMbrId) searchParams.append('mbr_connection_mbr_id', params.mbrConnectionMbrId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-topic-health-connection-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicHealthConnectionPrivs[]>(response);
  },

  /**
   * Create TopicHealthConnectionPriv record.
   */
  async createMemberTopicHealthConnectionPriv(priv: Partial<MbrTopicHealthConnectionPrivs>): Promise<MbrTopicHealthConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-health-connection-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicHealthConnectionPrivs>(response);
  },

  /**
   * Update TopicHealthConnectionPriv record.
   */
  async updateMemberTopicHealthConnectionPriv(privId: string, priv: Partial<MbrTopicHealthConnectionPrivs>): Promise<MbrTopicHealthConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-health-connection-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicHealthConnectionPrivs>(response);
  },

  /**
   * Delete TopicHealthConnectionPriv record.
   */
  async deleteMemberTopicHealthConnectionPriv(privId: string): Promise<MbrTopicHealthConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-health-connection-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrTopicHealthConnectionPrivs>(response);
  },

  /**
   * Fetch TopicRelationshipsConnectionPriv records.
   */
  async getMemberTopicRelationshipsConnectionPrivs(params?: { mbrId?: string; mbrRelationshipId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicRelationshipsConnectionPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.mbrRelationshipId) searchParams.append('mbr_relationship_id', params.mbrRelationshipId);
    if (params?.mbrConnectionMbrId) searchParams.append('mbr_connection_mbr_id', params.mbrConnectionMbrId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-topic-relationships-connection-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicRelationshipsConnectionPrivs[]>(response);
  },

  /**
   * Create TopicRelationshipsConnectionPriv record.
   */
  async createMemberTopicRelationshipsConnectionPriv(priv: Partial<MbrTopicRelationshipsConnectionPrivs>): Promise<MbrTopicRelationshipsConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-relationships-connection-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicRelationshipsConnectionPrivs>(response);
  },

  /**
   * Update TopicRelationshipsConnectionPriv record.
   */
  async updateMemberTopicRelationshipsConnectionPriv(privId: string, priv: Partial<MbrTopicRelationshipsConnectionPrivs>): Promise<MbrTopicRelationshipsConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-relationships-connection-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicRelationshipsConnectionPrivs>(response);
  },

  /**
   * Delete TopicRelationshipsConnectionPriv record.
   */
  async deleteMemberTopicRelationshipsConnectionPriv(privId: string): Promise<MbrTopicRelationshipsConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-relationships-connection-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrTopicRelationshipsConnectionPrivs>(response);
  },

  /**
   * Fetch TopicResidenceConnectionPriv records.
   */
  async getMemberTopicResidenceConnectionPrivs(params?: { mbrId?: string; mbrResidenceId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicResidenceConnectionPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.mbrResidenceId) searchParams.append('mbr_residence_id', params.mbrResidenceId);
    if (params?.mbrConnectionMbrId) searchParams.append('mbr_connection_mbr_id', params.mbrConnectionMbrId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-topic-residence-connection-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicResidenceConnectionPrivs[]>(response);
  },

  /**
   * Create TopicResidenceConnectionPriv record.
   */
  async createMemberTopicResidenceConnectionPriv(priv: Partial<MbrTopicResidenceConnectionPrivs>): Promise<MbrTopicResidenceConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-residence-connection-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicResidenceConnectionPrivs>(response);
  },

  /**
   * Update TopicResidenceConnectionPriv record.
   */
  async updateMemberTopicResidenceConnectionPriv(privId: string, priv: Partial<MbrTopicResidenceConnectionPrivs>): Promise<MbrTopicResidenceConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-residence-connection-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicResidenceConnectionPrivs>(response);
  },

  /**
   * Delete TopicResidenceConnectionPriv record.
   */
  async deleteMemberTopicResidenceConnectionPriv(privId: string): Promise<MbrTopicResidenceConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-residence-connection-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrTopicResidenceConnectionPrivs>(response);
  },

  /**
   * Fetch TopicSpecialEventsConnectionPriv records.
   */
  async getMemberTopicSpecialEventsConnectionPrivs(params?: { mbrId?: string; mbrSpecialEventId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicSpecialEventsConnectionPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.mbrSpecialEventId) searchParams.append('mbr_special_event_id', params.mbrSpecialEventId);
    if (params?.mbrConnectionMbrId) searchParams.append('mbr_connection_mbr_id', params.mbrConnectionMbrId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-topic-special-events-connection-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicSpecialEventsConnectionPrivs[]>(response);
  },

  /**
   * Create TopicSpecialEventsConnectionPriv record.
   */
  async createMemberTopicSpecialEventsConnectionPriv(priv: Partial<MbrTopicSpecialEventsConnectionPrivs>): Promise<MbrTopicSpecialEventsConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-special-events-connection-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicSpecialEventsConnectionPrivs>(response);
  },

  /**
   * Update TopicSpecialEventsConnectionPriv record.
   */
  async updateMemberTopicSpecialEventsConnectionPriv(privId: string, priv: Partial<MbrTopicSpecialEventsConnectionPrivs>): Promise<MbrTopicSpecialEventsConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-special-events-connection-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicSpecialEventsConnectionPrivs>(response);
  },

  /**
   * Delete TopicSpecialEventsConnectionPriv record.
   */
  async deleteMemberTopicSpecialEventsConnectionPriv(privId: string): Promise<MbrTopicSpecialEventsConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-special-events-connection-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrTopicSpecialEventsConnectionPrivs>(response);
  },

  /**
   * Fetch TopicTripsConnectionPriv records.
   */
  async getMemberTopicTripsConnectionPrivs(params?: { mbrId?: string; mbrTripId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicTripsConnectionPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.mbrTripId) searchParams.append('mbr_trip_id', params.mbrTripId);
    if (params?.mbrConnectionMbrId) searchParams.append('mbr_connection_mbr_id', params.mbrConnectionMbrId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-topic-trips-connection-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicTripsConnectionPrivs[]>(response);
  },

  /**
   * Create TopicTripsConnectionPriv record.
   */
  async createMemberTopicTripsConnectionPriv(priv: Partial<MbrTopicTripsConnectionPrivs>): Promise<MbrTopicTripsConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-trips-connection-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicTripsConnectionPrivs>(response);
  },

  /**
   * Update TopicTripsConnectionPriv record.
   */
  async updateMemberTopicTripsConnectionPriv(privId: string, priv: Partial<MbrTopicTripsConnectionPrivs>): Promise<MbrTopicTripsConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-trips-connection-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicTripsConnectionPrivs>(response);
  },

  /**
   * Delete TopicTripsConnectionPriv record.
   */
  async deleteMemberTopicTripsConnectionPriv(privId: string): Promise<MbrTopicTripsConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-trips-connection-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrTopicTripsConnectionPrivs>(response);
  },

  /**
   * Fetch TopicConnectionPriv records.
   */
  async getMemberTopicConnectionPrivs(params?: { mbrId?: string; topicId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicConnectionPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.topicId) searchParams.append('topic_id', params.topicId);
    if (params?.mbrConnectionMbrId) searchParams.append('mbr_connection_mbr_id', params.mbrConnectionMbrId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-topic-connection-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicConnectionPrivs[]>(response);
  },

  /**
   * Create TopicConnectionPriv record.
   */
  async createMemberTopicConnectionPriv(priv: Partial<MbrTopicConnectionPrivs>): Promise<MbrTopicConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-connection-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicConnectionPrivs>(response);
  },

  /**
   * Update TopicConnectionPriv record.
   */
  async updateMemberTopicConnectionPriv(privId: string, priv: Partial<MbrTopicConnectionPrivs>): Promise<MbrTopicConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-connection-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrTopicConnectionPrivs>(response);
  },

  /**
   * Delete TopicConnectionPriv record.
   */
  async deleteMemberTopicConnectionPriv(privId: string): Promise<MbrTopicConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-topic-connection-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrTopicConnectionPrivs>(response);
  },


  /**
   * Update a member story connection privilege record.
   */
  async updateMemberStoryConnectionPriv(privId: string, priv: Partial<MbrStoryConnectionPrivs>): Promise<MbrStoryConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-connection-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrStoryConnectionPrivs>(response);
  },

  /**
   * Delete a member story connection privilege record.
   */
  async deleteMemberStoryConnectionPriv(privId: string): Promise<MbrStoryConnectionPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-connection-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrStoryConnectionPrivs>(response);
  },

  /**
   * Fetch member profile group privileges with optional filtering.
   */
  async getMemberProfileGroupPrivs(params?: { mbrId?: string; grpId?: string; limit?: number; skip?: number }): Promise<MbrProfileGroupPrivs[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.grpId) searchParams.append('grp_id', params.grpId);
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-profile-group-privs${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrProfileGroupPrivs[]>(response);
  },

  /**
   * Create a single member profile group privilege record.
   */
  async createMemberProfileGroupPriv(priv: Partial<MbrProfileGroupPrivs>): Promise<MbrProfileGroupPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-profile-group-privs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrProfileGroupPrivs>(response);
  },

  /**
   * Update a member profile group privilege record.
   */
  async updateMemberProfileGroupPriv(privId: string, priv: Partial<MbrProfileGroupPrivs>): Promise<MbrProfileGroupPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-profile-group-privs/${privId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(priv),
    });
    return handleResponse<MbrProfileGroupPrivs>(response);
  },

  /**
   * Delete a member profile group privilege record.
   */
  async deleteMemberProfileGroupPriv(privId: string): Promise<MbrProfileGroupPrivs> {
    const response = await fetch(`${API_BASE_URL}/mbr-profile-group-privs/${privId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrProfileGroupPrivs>(response);
  },

  /**
   * Fetch member connections with optional filtering.
   */
  async getMemberConnections(params?: { mbrId?: string; connectedMbrId?: string; skip?: number; limit?: number }): Promise<MbrConnection[]> {
    const query = new URLSearchParams();
    if (params?.mbrId) query.append('mbr_id', params.mbrId);
    if (params?.connectedMbrId) query.append('connected_mbr_id', params.connectedMbrId);
    if (params?.skip !== undefined) query.append('skip', params.skip.toString());
    if (params?.limit !== undefined) query.append('limit', params.limit.toString());
    query.append('t', Date.now().toString());

    const url = `${API_BASE_URL}/mbr-connections${query.toString() ? `?${query.toString()}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrConnection[]>(response);
  },

  async getMemberConnectionsSummary(mbrId: string): Promise<Array<{
    mbrId: string;
    name: string;
    location: string;
    mbrProfilePic?: string | null;
    relationship: string;
    storiesPublishedCnt: number;
    lastPublishedDt?: string | null;
  }>> {
    const response = await fetch(`${API_BASE_URL}/mbr-connections/summary/${mbrId}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
    return handleResponse(response);
  },

  async getMemberConnectionsWorkspace(mbrId: string): Promise<{
    connections: MbrConnection[];
    connectionGrps: MbrConnectionGrp[];
    groupsGlobal: GroupGlobal[];
    groupsCustom: GroupCustom[];
    contacts: MbrContact[];
    members: Record<string, Mbr>;
  }> {
    const response = await fetch(`${API_BASE_URL}/mbr-connections/workspace/${mbrId}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
    return handleResponse(response);
  },

  /**
   * Create a new member connection.
   */
  async createMemberConnection(conn: Partial<MbrConnection>): Promise<MbrConnection> {
    const response = await fetch(`${API_BASE_URL}/mbr-connections`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(conn),
    });
    return handleResponse<MbrConnection>(response);
  },

  /**
   * Update a member connection.
   */
  async updateMemberConnection(connectionId: string, conn: Partial<MbrConnection>): Promise<MbrConnection> {
    const response = await fetch(`${API_BASE_URL}/mbr-connections/${connectionId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(conn),
    });
    return handleResponse<MbrConnection>(response);
  },

  /**
   * Delete a member connection.
   */
  async deleteMemberConnection(connectionId: string): Promise<MbrConnection> {
    const response = await fetch(`${API_BASE_URL}/mbr-connections/${connectionId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrConnection>(response);
  },

  /**
   * Fetch member connection group associations.
   */
  async getMemberConnectionGrps(params?: { connectionId?: string; grpId?: string; mbrId?: string; skip?: number; limit?: number }): Promise<MbrConnectionGrp[]> {
    const query = new URLSearchParams();
    if (params?.connectionId) query.append('connection_id', params.connectionId);
    if (params?.grpId) query.append('grp_id', params.grpId);
    if (params?.mbrId) query.append('mbr_id', params.mbrId);
    if (params?.skip !== undefined) query.append('skip', params.skip.toString());
    if (params?.limit !== undefined) query.append('limit', params.limit.toString());
    query.append('t', Date.now().toString());

    const url = `${API_BASE_URL}/mbr-connection-grps${query.toString() ? `?${query.toString()}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrConnectionGrp[]>(response);
  },

  /**
   * Create a member connection group assignment.
   */
  async createMemberConnectionGrp(connGrp: Partial<MbrConnectionGrp>): Promise<MbrConnectionGrp> {
    const response = await fetch(`${API_BASE_URL}/mbr-connection-grps`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(connGrp),
    });
    return handleResponse<MbrConnectionGrp>(response);
  },

  /**
   * Update a member connection group assignment.
   */
  async updateMemberConnectionGrp(connectionGrpId: string, connGrp: Partial<MbrConnectionGrp>): Promise<MbrConnectionGrp> {
    const response = await fetch(`${API_BASE_URL}/mbr-connection-grps/${connectionGrpId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(connGrp),
    });
    return handleResponse<MbrConnectionGrp>(response);
  },

  /**
   * Delete a member connection group assignment.
   */
  async deleteMemberConnectionGrp(connectionGrpId: string): Promise<MbrConnectionGrp> {
    const response = await fetch(`${API_BASE_URL}/mbr-connection-grps/${connectionGrpId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrConnectionGrp>(response);
  },

  /**
   * Fetch member contact records for a given member ID.
   */
  async getMemberContacts(mbrId: string): Promise<MbrContact[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-contacts/member/${mbrId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });
    return handleResponse<MbrContact[]>(response);
  },

  /**
   * Fetch member contact records where contactMbrId is the recipient member.
   */
  async getMemberContactsByRecipient(contactMbrId: string): Promise<MbrContact[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-contacts?contact_mbr_id=${contactMbrId}&limit=100&t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });
    return handleResponse<MbrContact[]>(response);
  },

  /**
   * Fetch all member contact records.
   */
  async getAllMemberContacts(): Promise<MbrContact[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-contacts?limit=200&t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });
    return handleResponse<MbrContact[]>(response);
  },

  /**
   * Create a member contact inquiry record.
   */
  async createMemberContact(contact: Partial<MbrContact>): Promise<MbrContact> {
    const response = await fetch(`${API_BASE_URL}/mbr-contacts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(contact)
    });
    return handleResponse<MbrContact>(response);
  },

  /**
   * Update a member contact record.
   */
  async updateMemberContact(contactId: string, contact: Partial<MbrContact>): Promise<MbrContact> {
    const response = await fetch(`${API_BASE_URL}/mbr-contacts/${contactId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(contact)
    });
    return handleResponse<MbrContact>(response);
  },

  /**
   * Delete a member contact record.
   */
  async deleteMemberContact(contactId: string): Promise<MbrContact> {
    const response = await fetch(`${API_BASE_URL}/mbr-contacts/${contactId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<MbrContact>(response);
  },

  async getMemberContactsViaEmail(params?: {
    mbrId?: string;
    inviteeEmail?: string;
    statusCd?: string;
    skip?: number;
    limit?: number;
  }): Promise<MbrContactViaEmail[]> {
    const qs = new URLSearchParams();
    if (params?.mbrId) qs.set('mbr_id', params.mbrId);
    if (params?.inviteeEmail) qs.set('invitee_email', params.inviteeEmail);
    if (params?.statusCd) qs.set('status_cd', params.statusCd);
    if (params?.skip !== undefined) qs.set('skip', String(params.skip));
    if (params?.limit !== undefined) qs.set('limit', String(params.limit));
    qs.set('t', String(Date.now()));
    const response = await fetch(`${API_BASE_URL}/mbr-contact-via-email?${qs.toString()}`, {
      headers: getAuthHeaders({ 'Accept': 'application/json' }),
    });
    return handleResponse<MbrContactViaEmail[]>(response);
  },

  async createMemberContactViaEmail(
    payload: Omit<MbrContactViaEmail, 'mbrContactViaEmailId' | 'createdAt' | 'updatedAt'>
  ): Promise<MbrContactViaEmail> {
    const response = await fetch(`${API_BASE_URL}/mbr-contact-via-email`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', 'Accept': 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<MbrContactViaEmail>(response);
  },

  async updateMemberContactViaEmail(
    inviteId: string,
    payload: Partial<MbrContactViaEmail>
  ): Promise<MbrContactViaEmail> {
    const response = await fetch(`${API_BASE_URL}/mbr-contact-via-email/${inviteId}`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', 'Accept': 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<MbrContactViaEmail>(response);
  },

  async deleteMemberContactViaEmail(inviteId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/mbr-contact-via-email/${inviteId}`, {
      method: 'DELETE',
      headers: getAuthHeaders({ 'Accept': 'application/json' }),
    });
    if (!response.ok && response.status !== 204) {
      await handleResponse<void>(response);
    }
  },

  /**
   * Fetch member memorial contacts for a specific member profile.
   */
  async getMemberMemorialContacts(mbrId: string): Promise<MbrMemorialContact[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-memorial-contacts/member/${mbrId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });
    return handleResponse<MbrMemorialContact[]>(response);
  },

  /**
   * Fetch a single member memorial contact by ID.
   */
  async getMemberMemorialContact(contactId: string): Promise<MbrMemorialContact> {
    const response = await fetch(`${API_BASE_URL}/mbr-memorial-contacts/${contactId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });
    return handleResponse<MbrMemorialContact>(response);
  },

  /**
   * Fetch all member memorial contact records with optional filtering.
   */
  async getAllMemberMemorialContacts(params?: { mbrId?: string; contactStatusCd?: string; skip?: number; limit?: number }): Promise<MbrMemorialContact[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.contactStatusCd) searchParams.append('contact_status_cd', params.contactStatusCd);
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    searchParams.append('t', Date.now().toString());

    const response = await fetch(`${API_BASE_URL}/mbr-memorial-contacts?${searchParams.toString()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache'
      }
    });
    return handleResponse<MbrMemorialContact[]>(response);
  },

  /**
   * Create a member memorial contact record.
   */
  async createMemberMemorialContact(contact: Partial<MbrMemorialContact>): Promise<MbrMemorialContact> {
    const response = await fetch(`${API_BASE_URL}/mbr-memorial-contacts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(contact)
    });
    return handleResponse<MbrMemorialContact>(response);
  },

  /**
   * Update a member memorial contact record.
   */
  async updateMemberMemorialContact(contactId: string, contact: Partial<MbrMemorialContact>): Promise<MbrMemorialContact> {
    const response = await fetch(`${API_BASE_URL}/mbr-memorial-contacts/${contactId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(contact)
    });
    return handleResponse<MbrMemorialContact>(response);
  },

  /**
   * Delete a member memorial contact record.
   */
  async deleteMemberMemorialContact(contactId: string): Promise<MbrMemorialContact> {
    const response = await fetch(`${API_BASE_URL}/mbr-memorial-contacts/${contactId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<MbrMemorialContact>(response);
  },

  /**
   * Fetch member story likes and reactions.
   */
  async getMemberStoryLikes(params?: { mbrStoryId?: string; mbrLikesMbrId?: string; skip?: number; limit?: number }): Promise<MbrStoryLikes[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrStoryId) searchParams.append('mbr_story_id', params.mbrStoryId);
    if (params?.mbrLikesMbrId) searchParams.append('mbr_likes_mbr_id', params.mbrLikesMbrId);
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-story-likes${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: getAuthHeaders({
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }),
      cache: 'no-cache'
    });
    return handleResponse<MbrStoryLikes[]>(response);
  },

  /**
   * Fetch a single member story like by ID.
   */
  async getMemberStoryLike(likeId: string): Promise<MbrStoryLikes> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-likes/${likeId}`, {
      method: 'GET',
      headers: getAuthHeaders({
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }),
      cache: 'no-cache'
    });
    return handleResponse<MbrStoryLikes>(response);
  },

  /**
   * Create a new story reaction / like.
   */
  async createMemberStoryLike(like: Partial<MbrStoryLikes>): Promise<MbrStoryLikes> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-likes`, {
      method: 'POST',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }),
      body: JSON.stringify(like)
    });
    return handleResponse<MbrStoryLikes>(response);
  },

  /**
   * Update an existing story reaction / like.
   */
  async updateMemberStoryLike(likeId: string, like: Partial<MbrStoryLikes>): Promise<MbrStoryLikes> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-likes/${likeId}`, {
      method: 'PUT',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }),
      body: JSON.stringify(like)
    });
    return handleResponse<MbrStoryLikes>(response);
  },

  /**
   * Delete a story reaction / like record.
   */
  async deleteMemberStoryLike(likeId: string): Promise<MbrStoryLikes> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-likes/${likeId}`, {
      method: 'DELETE',
      headers: getAuthHeaders({
        'Accept': 'application/json'
      })
    });
    return handleResponse<MbrStoryLikes>(response);
  },

  /**
   * Fetch all story comments with optional story or parent filter.
   */
  async getStoryComments(params?: { mbrStoryId?: string; mbrCommentsParentId?: string; skip?: number; limit?: number }): Promise<MbrStoryComments[]> {
    const query = new URLSearchParams();
    if (params?.mbrStoryId) query.append('mbr_story_id', params.mbrStoryId);
    if (params?.mbrCommentsParentId) query.append('mbr_comments_parent_id', params.mbrCommentsParentId);
    if (params?.skip !== undefined) query.append('skip', String(params.skip));
    if (params?.limit !== undefined) query.append('limit', String(params.limit));

    const qs = query.toString() ? `?${query.toString()}` : '';
    const response = await fetch(`${API_BASE_URL}/mbr-story-comments${qs}`, {
      method: 'GET',
      headers: getAuthHeaders({
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }),
      cache: 'no-cache'
    });
    return handleResponse<MbrStoryComments[]>(response);
  },

  /**
   * Fetch a single member story comment by ID.
   */
  async getStoryComment(commentId: string): Promise<MbrStoryComments> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-comments/${commentId}`, {
      method: 'GET',
      headers: getAuthHeaders({
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }),
      cache: 'no-cache'
    });
    return handleResponse<MbrStoryComments>(response);
  },

  /**
   * Create a new story comment or reply.
   */
  async createStoryComment(comment: Partial<MbrStoryComments>): Promise<MbrStoryComments> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-comments`, {
      method: 'POST',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }),
      body: JSON.stringify(comment)
    });
    return handleResponse<MbrStoryComments>(response);
  },

  /**
   * Update an existing story comment.
   */
  async updateStoryComment(commentId: string, comment: Partial<MbrStoryComments>): Promise<MbrStoryComments> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-comments/${commentId}`, {
      method: 'PUT',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }),
      body: JSON.stringify(comment)
    });
    return handleResponse<MbrStoryComments>(response);
  },

  /**
   * Delete a story comment record.
   */
  async deleteStoryComment(commentId: string): Promise<MbrStoryComments> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-comments/${commentId}`, {
      method: 'DELETE',
      headers: getAuthHeaders({
        'Accept': 'application/json'
      })
    });
    return handleResponse<MbrStoryComments>(response);
  },

  /**
   * Fetch member story read history.
   */
  async getMemberStoryReads(mbrId?: string): Promise<MbrStoryRead[]> {
    const url = mbrId ? `${API_BASE_URL}/mbr-story-reads/member/${mbrId}` : `${API_BASE_URL}/mbr-story-reads`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrStoryRead[]>(response);
  },

  /**
   * Record a persistent story read in Live DB mode.
   */
  async recordStoryRead(read: { mbrStoryId: string; mbrId: string }): Promise<MbrStoryRead> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-reads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(read),
    });
    return handleResponse<MbrStoryRead>(response);
  }
  ,

  async getMemberStoryBooks(mbrId?: string): Promise<MbrStoryBook[]> {
    const query = mbrId ? `?mbr_id=${encodeURIComponent(mbrId)}&t=${Date.now()}` : `?t=${Date.now()}`;
    const response = await fetch(`${API_BASE_URL}/mbr-story-books${query}`, {
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrStoryBook[]>(response);
  },

  async getMemberStoryBook(bookId: string): Promise<MbrStoryBook> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-books/${bookId}?t=${Date.now()}`, {
      headers: { 'Accept': 'application/json' },
      cache: 'no-cache'
    });
    return handleResponse<MbrStoryBook>(response);
  },

  async createMemberStoryBook(book: Partial<MbrStoryBook>): Promise<MbrStoryBook> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-books`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(book)
    });
    return handleResponse<MbrStoryBook>(response);
  },

  async updateMemberStoryBook(bookId: string, book: Partial<MbrStoryBook>): Promise<MbrStoryBook> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-books/${bookId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(book)
    });
    return handleResponse<MbrStoryBook>(response);
  },

  async deleteMemberStoryBook(bookId: string): Promise<void> {
    await fetch(`${API_BASE_URL}/mbr-story-books/${bookId}`, {
      method: 'DELETE',
      headers: { 'Accept': 'application/json' }
    });
  },

  async getMemberStoryBookItems(bookId: string): Promise<MbrStoryBookItem[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-items?book_id=${encodeURIComponent(bookId)}&t=${Date.now()}`, {
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrStoryBookItem[]>(response);
  },

  async createMemberStoryBookItem(item: Partial<MbrStoryBookItem>): Promise<MbrStoryBookItem> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(item)
    });
    return handleResponse<MbrStoryBookItem>(response);
  },

  async syncMemberStoryBookItems(bookId: string, items: Partial<MbrStoryBookItem>[]): Promise<MbrStoryBookItem[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-items/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ bookId, items })
    });
    return handleResponse<MbrStoryBookItem[]>(response);
  },

  async updateMemberStoryBookItem(bookItemId: string, item: Partial<MbrStoryBookItem>): Promise<MbrStoryBookItem> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-items/${bookItemId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(item)
    });
    return handleResponse<MbrStoryBookItem>(response);
  },

  async getMemberAlbums(mbrId?: string): Promise<MbrAlbum[]> {
    if (typeof window !== 'undefined' && !sessionStorage.getItem('sb_token')) {
      return [];
    }
    const url = mbrId ? `${API_BASE_URL}/mbr-albums?mbr_id=${encodeURIComponent(mbrId)}` : `${API_BASE_URL}/mbr-albums`;
    const response = await fetch(url, { headers: { 'Accept': 'application/json' } });
    return handleResponse<MbrAlbum[]>(response);
  },

  async getMemberAlbum(albumId: string): Promise<MbrAlbum> {
    const response = await fetch(`${API_BASE_URL}/mbr-albums/${encodeURIComponent(albumId)}`, {
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse<MbrAlbum>(response);
  },

  async createMemberAlbum(album: Partial<MbrAlbum>): Promise<MbrAlbum> {
    const response = await fetch(`${API_BASE_URL}/mbr-albums`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(album)
    });
    return handleResponse<MbrAlbum>(response);
  },

  async updateMemberAlbum(albumId: string, album: Partial<MbrAlbum>): Promise<MbrAlbum> {
    const response = await fetch(`${API_BASE_URL}/mbr-albums/${encodeURIComponent(albumId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(album)
    });
    return handleResponse<MbrAlbum>(response);
  },

  async deleteMemberAlbum(albumId: string): Promise<MbrAlbum> {
    const response = await fetch(`${API_BASE_URL}/mbr-albums/${encodeURIComponent(albumId)}`, {
      method: 'DELETE',
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse<MbrAlbum>(response);
  },

  async getMemberAlbumPhotos(albumId: string): Promise<MbrAlbumPhoto[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-albums/${encodeURIComponent(albumId)}/photos`, {
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse<MbrAlbumPhoto[]>(response);
  },

  async getAllMemberAlbumPhotos(mbrId: string): Promise<MbrAlbumPhoto[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-albums/member/${encodeURIComponent(mbrId)}/photos`, {
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse<MbrAlbumPhoto[]>(response);
  },

  async addPhotoToMemberAlbum(albumId: string, photo: Partial<MbrAlbumPhoto>): Promise<MbrAlbumPhoto> {
    const response = await fetch(`${API_BASE_URL}/mbr-albums/${encodeURIComponent(albumId)}/photos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(photo)
    });
    return handleResponse<MbrAlbumPhoto>(response);
  },

  async updateMemberAlbumPhoto(albumPhotoId: string, photo: Partial<MbrAlbumPhoto>): Promise<MbrAlbumPhoto> {
    const response = await fetch(`${API_BASE_URL}/mbr-albums/photos/${encodeURIComponent(albumPhotoId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(photo)
    });
    return handleResponse<MbrAlbumPhoto>(response);
  },

  async removePhotoFromMemberAlbum(albumPhotoId: string): Promise<MbrAlbumPhoto> {
    const response = await fetch(`${API_BASE_URL}/mbr-albums/photos/${encodeURIComponent(albumPhotoId)}`, {
      method: 'DELETE',
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse<MbrAlbumPhoto>(response);
  },

  async bulkSyncMemberAlbumPhotos(albumId: string, photos: Partial<MbrAlbumPhoto>[]): Promise<MbrAlbumPhoto[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-albums/${encodeURIComponent(albumId)}/photos/bulk-sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ albumId, photos })
    });
    return handleResponse<MbrAlbumPhoto[]>(response);
  },

  async reorderMemberAlbumPhotos(albumId: string, albumPhotoIds: string[]): Promise<{ status: string; updated: number }> {
    const response = await fetch(`${API_BASE_URL}/mbr-albums/${encodeURIComponent(albumId)}/photos/reorder`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ albumPhotoIds })
    });
    return handleResponse<{ status: string; updated: number }>(response);
  },

  async deleteMemberStoryBookItem(bookItemId: string): Promise<void> {
    await fetch(`${API_BASE_URL}/mbr-story-book-items/${bookItemId}`, {
      method: 'DELETE',
      headers: { 'Accept': 'application/json' }
    });
  },

  /**
   * Member StoryBook Print Orders (Lulu POD)
   */
  async getMemberStoryBookOrders(mbrId?: string, bookId?: string): Promise<MbrStoryBookOrder[]> {
    const params = new URLSearchParams();
    if (mbrId) params.append('mbr_id', mbrId);
    if (bookId) params.append('book_id', bookId);
    params.append('t', Date.now().toString());
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-orders?${params.toString()}`, {
      headers: { 'Accept': 'application/json', 'Cache-Control': 'no-cache' }
    });
    return handleResponse<MbrStoryBookOrder[]>(response);
  },

  async getMemberStoryBookOrder(orderId: string): Promise<MbrStoryBookOrder> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-orders/${orderId}?t=${Date.now()}`, {
      headers: { 'Accept': 'application/json' },
      cache: 'no-cache'
    });
    return handleResponse<MbrStoryBookOrder>(response);
  },

  async createMemberStoryBookOrder(order: Partial<MbrStoryBookOrder>): Promise<MbrStoryBookOrder> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(order)
    });
    return handleResponse<MbrStoryBookOrder>(response);
  },

  async updateMemberStoryBookOrder(orderId: string, order: Partial<MbrStoryBookOrder>): Promise<MbrStoryBookOrder> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-orders/${orderId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(order)
    });
    return handleResponse<MbrStoryBookOrder>(response);
  },

  async deleteMemberStoryBookOrder(orderId: string): Promise<void> {
    await fetch(`${API_BASE_URL}/mbr-story-book-orders/${orderId}`, {
      method: 'DELETE'
    });
  },

  async calculateLuluCostQuote(req: LuluCostQuoteRequest): Promise<LuluCostQuoteResponse> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-orders/quote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(req)
    });
    return handleResponse<LuluCostQuoteResponse>(response);
  },

  async validateShippingAddress(req: AddressValidationRequest): Promise<AddressValidationResponse> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-orders/validate-address`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(req)
    });
    return handleResponse<AddressValidationResponse>(response);
  },

  async syncLuluOrderStatus(orderId: string): Promise<MbrStoryBookOrder> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-orders/${orderId}/sync-status`, {
      method: 'POST',
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse<MbrStoryBookOrder>(response);
  },

  async createStoryBookCheckoutSession(req: StoryBookCheckoutSessionRequest): Promise<StoryBookCheckoutSessionResponse> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-orders/checkout-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(req)
    });
    return handleResponse<StoryBookCheckoutSessionResponse>(response);
  },

  async redeemFreeStoryBookOrder(req: StoryBookCheckoutSessionRequest): Promise<MbrStoryBookOrder> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-orders/redeem-free-book`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', 'Accept': 'application/json' }),
      body: JSON.stringify(req)
    });
    return handleResponse<MbrStoryBookOrder>(response);
  },

  async retryLuluOrderFulfillment(orderId: string): Promise<MbrStoryBookOrder> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-orders/${orderId}/retry-fulfillment`, {
      method: 'POST',
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse<MbrStoryBookOrder>(response);
  },

  async getAdms(params?: { skip?: number; limit?: number; role_cd?: string; status_cd?: string; search?: string }): Promise<Adm[]> {
    const url = new URL(`${API_BASE_URL}/admins`);
    if (params?.skip) url.searchParams.append('skip', String(params.skip));
    if (params?.limit) url.searchParams.append('limit', String(params.limit));
    if (params?.role_cd) url.searchParams.append('role_cd', params.role_cd);
    if (params?.status_cd) url.searchParams.append('status_cd', params.status_cd);
    if (params?.search) url.searchParams.append('search', params.search);
    const response = await fetch(url.toString(), {
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse(response);
  },

  async getAdm(admId: string): Promise<Adm> {
    const response = await fetch(`${API_BASE_URL}/admins/${admId}`, {
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse(response);
  },

  async getAdmByUserId(userId: string): Promise<Adm> {
    const response = await fetch(`${API_BASE_URL}/admins/user/${userId}`, {
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse(response);
  },

  async createAdm(adm: AdmCreate | (Partial<Adm> & { password?: string })): Promise<Adm> {
    const response = await fetch(`${API_BASE_URL}/admins`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(adm)
    });
    return handleResponse(response);
  },

  async updateAdm(admId: string, adm: AdmUpdate | (Partial<Adm> & { password?: string })): Promise<Adm> {
    const response = await fetch(`${API_BASE_URL}/admins/${admId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(adm)
    });
    return handleResponse(response);
  },

  async deleteAdm(admId: string, deleteUser: boolean = false): Promise<Adm> {
    const url = `${API_BASE_URL}/admins/${admId}${deleteUser ? '?delete_user=true' : ''}`;
    const response = await fetch(url, {
      method: 'DELETE',
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse(response);
  },

  async adminLogin(credentials: { email: string; password: string }): Promise<{
    success: boolean;
    message: string;
    access_token: string;
    token_type: string;
    expires_in: number;
    user: User;
    admin: Adm;
  }> {
    const response = await fetch(`${API_BASE_URL}/admins/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(credentials)
    });
    return handleResponse(response);
  },

  /**
   * Fetch member credit account by member ID (auto-provisions if not yet created).
   */
  async getMemberAccount(mbrId: string): Promise<MbrAcct> {
    const response = await fetch(`${API_BASE_URL}/mbr-accts/member/${mbrId}?t=${Date.now()}`, {
      method: 'GET',
      headers: getAuthHeaders({
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }),
      cache: 'no-cache'
    });
    return handleResponse<MbrAcct>(response);
  },

  /**
   * Fetch all member accounts with optional pagination.
   */
  async getAllMemberAccounts(params?: { skip?: number; limit?: number }): Promise<MbrAcct[]> {
    const searchParams = new URLSearchParams();
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-accts${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: getAuthHeaders({
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }),
      cache: 'no-cache'
    });
    return handleResponse<MbrAcct[]>(response);
  },

  /**
   * Fetch member account by account ID.
   */
  async getMemberAccountById(mbrAcctId: string): Promise<MbrAcct> {
    const response = await fetch(`${API_BASE_URL}/mbr-accts/${mbrAcctId}?t=${Date.now()}`, {
      method: 'GET',
      headers: getAuthHeaders({
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }),
      cache: 'no-cache'
    });
    return handleResponse<MbrAcct>(response);
  },

  /**
   * Create a new member account.
   */
  async createMemberAccount(acct: Partial<MbrAcct>): Promise<MbrAcct> {
    const response = await fetch(`${API_BASE_URL}/mbr-accts`, {
      method: 'POST',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }),
      body: JSON.stringify(acct)
    });
    return handleResponse<MbrAcct>(response);
  },

  /**
   * Update an existing member account.
   */
  async updateMemberAccount(mbrAcctId: string, acct: Partial<MbrAcct>): Promise<MbrAcct> {
    const response = await fetch(`${API_BASE_URL}/mbr-accts/${mbrAcctId}`, {
      method: 'PUT',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }),
      body: JSON.stringify(acct)
    });
    return handleResponse<MbrAcct>(response);
  },

  /**
   * Delete a member account.
   */
  async deleteMemberAccount(mbrAcctId: string): Promise<MbrAcct> {
    const response = await fetch(`${API_BASE_URL}/mbr-accts/${mbrAcctId}`, {
      method: 'DELETE',
      headers: getAuthHeaders({
        'Accept': 'application/json'
      })
    });
    return handleResponse<MbrAcct>(response);
  },

  /**
   * Atomically adjust member credits (add or subtract) with double-entry activity logging.
   */
  async adjustMemberCredits(req: CreditAdjustmentRequest): Promise<CreditAdjustmentResponse> {
    const response = await fetch(`${API_BASE_URL}/mbr-accts/adjust-credits`, {
      method: 'POST',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }),
      body: JSON.stringify(req)
    });
    return handleResponse<CreditAdjustmentResponse>(response);
  },

  /**
   * Fetch member account activity ledger entries with filtering and pagination.
   */
  async getMemberAccountActivities(params?: { mbrId?: string; mbrAcctId?: string; skip?: number; limit?: number }): Promise<MbrAcctActivity[]> {
    const searchParams = new URLSearchParams();
    if (params?.mbrId) searchParams.append('mbr_id', params.mbrId);
    if (params?.mbrAcctId) searchParams.append('mbr_acct_id', params.mbrAcctId);
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/mbr-acct-activities${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: getAuthHeaders({
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }),
      cache: 'no-cache'
    });
    return handleResponse<MbrAcctActivity[]>(response);
  },

  /**
   * Fetch single member account activity entry by ID.
   */
  async getMemberAccountActivity(activityId: string): Promise<MbrAcctActivity> {
    const response = await fetch(`${API_BASE_URL}/mbr-acct-activities/${activityId}?t=${Date.now()}`, {
      method: 'GET',
      headers: getAuthHeaders({
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }),
      cache: 'no-cache'
    });
    return handleResponse<MbrAcctActivity>(response);
  },

  /**
   * Create a member account activity entry directly.
   */
  async createMemberAccountActivity(activity: Partial<MbrAcctActivity>): Promise<MbrAcctActivity> {
    const response = await fetch(`${API_BASE_URL}/mbr-acct-activities`, {
      method: 'POST',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }),
      body: JSON.stringify(activity)
    });
    return handleResponse<MbrAcctActivity>(response);
  },

  /**
   * Fetch all event credit rate rules with optional active filter and pagination.
   */
  async getAllAcctEventCredits(params?: { activeOnly?: boolean; categoryCd?: string; skip?: number; limit?: number }): Promise<AcctEventCredit[]> {
    const searchParams = new URLSearchParams();
    if (params?.activeOnly !== undefined) searchParams.append('active_only', params.activeOnly.toString());
    if (params?.categoryCd) searchParams.append('category_cd', params.categoryCd);
    if (params?.skip !== undefined) searchParams.append('skip', params.skip.toString());
    if (params?.limit !== undefined) searchParams.append('limit', params.limit.toString());
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/acct-event-credits${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: getAuthHeaders({
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }),
      cache: 'no-cache'
    });
    return handleResponse<AcctEventCredit[]>(response);
  },

  /**
   * Fetch cached dictionary map of active event codes to credit amounts.
   */
  async getAcctEventCreditRates(): Promise<Record<string, number>> {
    const response = await fetch(`${API_BASE_URL}/acct-event-credits/rates?t=${Date.now()}`, {
      method: 'GET',
      headers: getAuthHeaders({
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }),
      cache: 'no-cache'
    });
    return handleResponse<Record<string, number>>(response);
  },

  /**
   * Fetch single event credit rate rule by ID.
   */
  async getAcctEventCredit(creditId: string): Promise<AcctEventCredit> {
    const response = await fetch(`${API_BASE_URL}/acct-event-credits/${creditId}?t=${Date.now()}`, {
      method: 'GET',
      headers: getAuthHeaders({
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }),
      cache: 'no-cache'
    });
    return handleResponse<AcctEventCredit>(response);
  },

  /**
   * Fetch event credit rate rule by event code.
   */
  async getAcctEventCreditByCode(eventCd: string): Promise<AcctEventCredit> {
    const response = await fetch(`${API_BASE_URL}/acct-event-credits/by-code/${encodeURIComponent(eventCd)}?t=${Date.now()}`, {
      method: 'GET',
      headers: getAuthHeaders({
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }),
      cache: 'no-cache'
    });
    return handleResponse<AcctEventCredit>(response);
  },

  /**
   * Create a new event credit rate rule.
   */
  async createAcctEventCredit(credit: Partial<AcctEventCredit>): Promise<AcctEventCredit> {
    const response = await fetch(`${API_BASE_URL}/acct-event-credits`, {
      method: 'POST',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }),
      body: JSON.stringify(credit)
    });
    return handleResponse<AcctEventCredit>(response);
  },

  /**
   * Update an existing event credit rate rule.
   */
  async updateAcctEventCredit(creditId: string, credit: Partial<AcctEventCredit>): Promise<AcctEventCredit> {
    const response = await fetch(`${API_BASE_URL}/acct-event-credits/${creditId}`, {
      method: 'PUT',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }),
      body: JSON.stringify(credit)
    });
    return handleResponse<AcctEventCredit>(response);
  },

  /**
   * Delete an event credit rate rule.
   */
  async deleteAcctEventCredit(creditId: string): Promise<AcctEventCredit> {
    const response = await fetch(`${API_BASE_URL}/acct-event-credits/${creditId}`, {
      method: 'DELETE',
      headers: getAuthHeaders({
        'Accept': 'application/json'
      })
    });
    return handleResponse<AcctEventCredit>(response);
  },

  /**
   * Refresh in-memory event credit rates from database.
   */
  async refreshAcctEventCreditRates(): Promise<Record<string, number>> {
    const response = await fetch(`${API_BASE_URL}/acct-event-credits/refresh`, {
      method: 'POST',
      headers: getAuthHeaders({
        'Accept': 'application/json'
      })
    });
    return handleResponse<Record<string, number>>(response);
  },

  /**
   * Create a Stripe Checkout Session for purchasing credits.
   */
  async createStripeCheckoutSession(params: {
    mbr_id: string;
    credits: number;
    credit_type?: 'story' | 'voice' | 'image';
    success_url?: string;
    cancel_url?: string;
    customer_email?: string;
    ui_mode?: 'hosted' | 'embedded_page';
  }): Promise<{ checkoutUrl?: string | null; clientSecret?: string | null; sessionId: string; uiMode?: string; creditType?: string; credits: number; amountCents: number; currency: string }> {
    const response = await fetch(`${API_BASE_URL}/payments/create-checkout-session`, {
      method: 'POST',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }),
      body: JSON.stringify(params)
    });
    return handleResponse<{ checkoutUrl?: string | null; clientSecret?: string | null; sessionId: string; uiMode?: string; credits: number; amountCents: number; currency: string }>(response);
  },

  /**
   * Verify and fulfill a completed Stripe Checkout session.
   */
  async verifyStripeSession(sessionId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/payments/verify-session/${sessionId}`, {
      method: 'POST',
      headers: getAuthHeaders({
        'Accept': 'application/json'
      })
    });
    return handleResponse<any>(response);
  },

  /**
   * Create a Stripe PaymentIntent for in-page Payment Element checkout (mobile-optimized).
   */
  async createStripePaymentIntent(params: {
    mbr_id: string;
    credits: number;
    credit_type?: 'story' | 'voice' | 'image';
    customer_email?: string;
  }): Promise<{ clientSecret: string; paymentIntentId: string; creditType?: string; credits: number; amountCents: number; currency: string }> {
    const response = await fetch(`${API_BASE_URL}/payments/create-payment-intent`, {
      method: 'POST',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }),
      body: JSON.stringify(params)
    });
    return handleResponse<{ clientSecret: string; paymentIntentId: string; creditType?: string; credits: number; amountCents: number; currency: string }>(response);
  },

  /**
   * Verify and fulfill a succeeded Stripe PaymentIntent.
   */
  async verifyStripePaymentIntent(paymentIntentId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/payments/verify-payment-intent/${paymentIntentId}`, {
      method: 'POST',
      headers: getAuthHeaders({
        'Accept': 'application/json'
      })
    });
    return handleResponse<any>(response);
  }
};

export const mbrStoryLikesApi = {
  getMemberStoryLikes: (params?: { mbrStoryId?: string; mbrLikesMbrId?: string; skip?: number; limit?: number }) => taskApi.getMemberStoryLikes(params),
  getMemberStoryLike: (likeId: string) => taskApi.getMemberStoryLike(likeId),
  createMemberStoryLike: (like: Partial<MbrStoryLikes>) => taskApi.createMemberStoryLike(like),
  updateMemberStoryLike: (likeId: string, like: Partial<MbrStoryLikes>) => taskApi.updateMemberStoryLike(likeId, like),
  deleteMemberStoryLike: (likeId: string) => taskApi.deleteMemberStoryLike(likeId),
};

export const mbrStoryReadApi = {
  async getMemberReads(mbrId?: string): Promise<MbrStoryRead[]> {
    return taskApi.getMemberStoryReads(mbrId);
  },
  async recordRead(read: { mbrStoryId: string; mbrId: string }): Promise<MbrStoryRead> {
    return taskApi.recordStoryRead(read);
  }
};


export const mbrStoryCommentsApi = {
  getStoryComments: (params?: { mbrStoryId?: string; mbrCommentsParentId?: string; skip?: number; limit?: number }) => taskApi.getStoryComments(params),
  getStoryComment: (commentId: string) => taskApi.getStoryComment(commentId),
  createStoryComment: (comment: Partial<MbrStoryComments>) => taskApi.createStoryComment(comment),
  updateStoryComment: (commentId: string, comment: Partial<MbrStoryComments>) => taskApi.updateStoryComment(commentId, comment),
  deleteStoryComment: (commentId: string) => taskApi.deleteStoryComment(commentId),
};

export const mbrStoryActivityApi = {
  /**
   * Get all story activities with pagination.
   */
  async getStoryActivities(skip: number = 0, limit: number = 100): Promise<MbrStoryActivity[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-activities?skip=${skip}&limit=${limit}`, {
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<MbrStoryActivity[]>(response);
  },

  /**
   * Get a single story activity by ID.
   */
  async getStoryActivity(actId: string): Promise<MbrStoryActivity> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-activities/${actId}`, {
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<MbrStoryActivity>(response);
  },

  /**
   * Get story activities for a specific story ID.
   */
  async getStoryActivitiesByStoryId(mbrStoryId: string): Promise<MbrStoryActivity[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-activities/story/${mbrStoryId}`, {
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<MbrStoryActivity[]>(response);
  },

  /**
   * Get story activities for a specific member ID.
   */
  async getStoryActivitiesByMbrId(mbrId: string): Promise<MbrStoryActivity[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-activities/member/${mbrId}`, {
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<MbrStoryActivity[]>(response);
  },

  /**
   * Create a new story activity record.
   */
  async createStoryActivity(activity: Partial<MbrStoryActivity>): Promise<MbrStoryActivity> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-activities`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(activity)
    });
    return handleResponse<MbrStoryActivity>(response);
  },

  /**
   * Update a story activity record.
   */
  async updateStoryActivity(actId: string, activity: Partial<MbrStoryActivity>): Promise<MbrStoryActivity> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-activities/${actId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(activity)
    });
    return handleResponse<MbrStoryActivity>(response);
  },

  /**
   * Delete a story activity record.
   */
  async deleteStoryActivity(actId: string): Promise<MbrStoryActivity> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-activities/${actId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<MbrStoryActivity>(response);
  }
};

export const mbrStatApi = {
  /**
   * Get all member stats with pagination.
   */
  async getMemberStats(skip: number = 0, limit: number = 100): Promise<MbrStat[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-stats?skip=${skip}&limit=${limit}`, {
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<MbrStat[]>(response);
  },

  /**
   * Get a single member stat record by stat ID.
   */
  async getMemberStat(statId: string): Promise<MbrStat> {
    const response = await fetch(`${API_BASE_URL}/mbr-stats/${statId}`, {
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<MbrStat>(response);
  },

  /**
   * Get a member stat record by member ID.
   */
  async getMemberStatByMbrId(mbrId: string): Promise<MbrStat> {
    const response = await fetch(`${API_BASE_URL}/mbr-stats/member/${mbrId}`, {
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<MbrStat>(response);
  },

  /**
   * Create a new member stat record.
   */
  async createMemberStat(stat: Partial<MbrStat>): Promise<MbrStat> {
    const response = await fetch(`${API_BASE_URL}/mbr-stats`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(stat)
    });
    return handleResponse<MbrStat>(response);
  },

  /**
   * Update a member stat record.
   */
  async updateMemberStat(statId: string, stat: Partial<MbrStat>): Promise<MbrStat> {
    const response = await fetch(`${API_BASE_URL}/mbr-stats/${statId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(stat)
    });
    return handleResponse<MbrStat>(response);
  },

  /**
   * Delete a member stat record.
   */
  async deleteMemberStat(statId: string): Promise<MbrStat> {
    const response = await fetch(`${API_BASE_URL}/mbr-stats/${statId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<MbrStat>(response);
  }
};

export const mbrStoryStatApi = {
  /**
   * Get all member story stats with pagination.
   */
  async getMemberStoryStats(skip: number = 0, limit: number = 100): Promise<MbrStoryStat[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-stats?skip=${skip}&limit=${limit}`, {
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<MbrStoryStat[]>(response);
  },

  /**
   * Get a single member story stat record by stat ID.
   */
  async getMemberStoryStat(storyStatId: string): Promise<MbrStoryStat> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-stats/${storyStatId}`, {
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<MbrStoryStat>(response);
  },

  /**
   * Get a member story stat record by story ID.
   */
  async getMemberStoryStatByStoryId(mbrStoryId: string): Promise<MbrStoryStat> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-stats/story/${mbrStoryId}`, {
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<MbrStoryStat>(response);
  },

  /**
   * Get member story stat records by member ID.
   */
  async getMemberStoryStatsByMbrId(mbrId: string): Promise<MbrStoryStat[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-stats/member/${mbrId}`, {
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<MbrStoryStat[]>(response);
  },


  /**
   * Create a new member story stat record.
   */
  async createMemberStoryStat(stat: Partial<MbrStoryStat>): Promise<MbrStoryStat> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-stats`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(stat)
    });
    return handleResponse<MbrStoryStat>(response);
  },

  /**
   * Update a member story stat record.
   */
  async updateMemberStoryStat(storyStatId: string, stat: Partial<MbrStoryStat>): Promise<MbrStoryStat> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-stats/${storyStatId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(stat)
    });
    return handleResponse<MbrStoryStat>(response);
  },

  /**
   * Delete a member story stat record.
   */
  async deleteMemberStoryStat(storyStatId: string): Promise<MbrStoryStat> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-stats/${storyStatId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<MbrStoryStat>(response);
  }
};

export const topicCustomApi = {
  async getCustomTopics(skip: number = 0, limit: number = 100): Promise<TopicCustom[]> {
    const response = await fetch(`${API_BASE_URL}/topic-customs?skip=${skip}&limit=${limit}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<TopicCustom[]>(response);
  },

  async getCustomTopic(topicCustomId: string): Promise<TopicCustom> {
    const response = await fetch(`${API_BASE_URL}/topic-customs/${topicCustomId}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<TopicCustom>(response);
  },

  async getCustomTopicsByMbrId(mbrId: string): Promise<TopicCustom[]> {
    const response = await fetch(`${API_BASE_URL}/topic-customs/member/${mbrId}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<TopicCustom[]>(response);
  },

  async createCustomTopic(topic: Partial<TopicCustom>): Promise<TopicCustom> {
    const response = await fetch(`${API_BASE_URL}/topic-customs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(topic)
    });
    return handleResponse<TopicCustom>(response);
  },

  async updateCustomTopic(topicCustomId: string, topic: Partial<TopicCustom>): Promise<TopicCustom> {
    const response = await fetch(`${API_BASE_URL}/topic-customs/${topicCustomId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(topic)
    });
    return handleResponse<TopicCustom>(response);
  },

  async deleteCustomTopic(topicCustomId: string): Promise<TopicCustom> {
    const response = await fetch(`${API_BASE_URL}/topic-customs/${topicCustomId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<TopicCustom>(response);
  }
};

export const mbrTopicCustomApi = topicCustomApi;

export const topicApi = {
  async getTopics(query?: string): Promise<Topic[]> {
    if (!query || !query.trim()) {
      return taskApi.getTopics();
    }
    const searchParams = new URLSearchParams();
    searchParams.append('query', query);

    const url = `${API_BASE_URL}/topics?${searchParams.toString()}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<Topic[]>(response);
  },

  async getTopic(topicId: string): Promise<Topic> {
    const response = await fetch(`${API_BASE_URL}/topics/${topicId}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<Topic>(response);
  },

  async createTopic(topic: Partial<Topic>): Promise<Topic> {
    const response = await fetch(`${API_BASE_URL}/topics`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(topic)
    });
    return handleResponse<Topic>(response);
  },

  async updateTopic(topicId: string, topic: Partial<Topic>): Promise<Topic> {
    const response = await fetch(`${API_BASE_URL}/topics/${topicId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(topic)
    });
    return handleResponse<Topic>(response);
  },

  async deleteTopic(topicId: string): Promise<Topic> {
    const response = await fetch(`${API_BASE_URL}/topics/${topicId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<Topic>(response);
  }
};

export const topicSparkApi = {
  async getTopicSparks(topicId?: string, query?: string): Promise<TopicSpark[]> {
    const searchParams = new URLSearchParams();
    if (topicId) searchParams.append('topic_id', topicId);
    if (query) searchParams.append('query', query);
    searchParams.append('t', Date.now().toString());

    const queryString = searchParams.toString();
    const url = `${API_BASE_URL}/topic-sparks${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<TopicSpark[]>(response);
  },

  async getTopicSpark(sparkId: string): Promise<TopicSpark> {
    const response = await fetch(`${API_BASE_URL}/topic-sparks/${sparkId}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<TopicSpark>(response);
  },

  async getTopicSparksByTopic(topicId: string): Promise<TopicSpark[]> {
    const response = await fetch(`${API_BASE_URL}/topic-sparks/topic/${topicId}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<TopicSpark[]>(response);
  },

  async createTopicSpark(spark: Partial<TopicSpark>): Promise<TopicSpark> {
    const response = await fetch(`${API_BASE_URL}/topic-sparks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(spark)
    });
    return handleResponse<TopicSpark>(response);
  },

  async updateTopicSpark(sparkId: string, spark: Partial<TopicSpark>): Promise<TopicSpark> {
    const response = await fetch(`${API_BASE_URL}/topic-sparks/${sparkId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(spark)
    });
    return handleResponse<TopicSpark>(response);
  },

  async deleteTopicSpark(sparkId: string): Promise<TopicSpark> {
    const response = await fetch(`${API_BASE_URL}/topic-sparks/${sparkId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json'
      }
    });
    return handleResponse<TopicSpark>(response);
  }
};

export const mbrStoryGroupPrivsApi = {
  async getStoryGroupPrivs(params?: { mbrId?: string; mbrStoryId?: string; grpId?: string; limit?: number; skip?: number }): Promise<MbrStoryGroupPrivs[]> {
    return taskApi.getMemberStoryGroupPrivs(params);
  },
  async createStoryGroupPriv(priv: Partial<MbrStoryGroupPrivs>): Promise<MbrStoryGroupPrivs> {
    return taskApi.createMemberStoryGroupPriv(priv);
  },
  async updateStoryGroupPriv(privId: string, priv: Partial<MbrStoryGroupPrivs>): Promise<MbrStoryGroupPrivs> {
    return taskApi.updateMemberStoryGroupPriv(privId, priv);
  },
  async deleteStoryGroupPriv(privId: string): Promise<MbrStoryGroupPrivs> {
    return taskApi.deleteMemberStoryGroupPriv(privId);
  }
};

export const mbrStoryConnectionPrivsApi = {
  async getStoryConnectionPrivs(params?: { mbrId?: string; mbrStoryId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrStoryConnectionPrivs[]> {
    return taskApi.getMemberStoryConnectionPrivs(params);
  },
  async createStoryConnectionPriv(priv: Partial<MbrStoryConnectionPrivs>): Promise<MbrStoryConnectionPrivs> {
    return taskApi.createMemberStoryConnectionPriv(priv);
  },
  async updateStoryConnectionPriv(privId: string, priv: Partial<MbrStoryConnectionPrivs>): Promise<MbrStoryConnectionPrivs> {
    return taskApi.updateMemberStoryConnectionPriv(privId, priv);
  },
  async deleteStoryConnectionPriv(privId: string): Promise<MbrStoryConnectionPrivs> {
    return taskApi.deleteMemberStoryConnectionPriv(privId);
  }
};

export const mbrTopicAchievementsConnectionPrivsApi = {
  async getTopicAchievementsConnectionPrivs(params?: { mbrId?: string; mbrAchievementId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicAchievementsConnectionPrivs[]> {
    return taskApi.getMemberTopicAchievementsConnectionPrivs(params);
  },
  async createTopicAchievementsConnectionPriv(priv: Partial<MbrTopicAchievementsConnectionPrivs>): Promise<MbrTopicAchievementsConnectionPrivs> {
    return taskApi.createMemberTopicAchievementsConnectionPriv(priv);
  },
  async updateTopicAchievementsConnectionPriv(privId: string, priv: Partial<MbrTopicAchievementsConnectionPrivs>): Promise<MbrTopicAchievementsConnectionPrivs> {
    return taskApi.updateMemberTopicAchievementsConnectionPriv(privId, priv);
  },
  async deleteTopicAchievementsConnectionPriv(privId: string): Promise<MbrTopicAchievementsConnectionPrivs> {
    return taskApi.deleteMemberTopicAchievementsConnectionPriv(privId);
  }
};

export const mbrTopicActivityConnectionPrivsApi = {
  async getTopicActivityConnectionPrivs(params?: { mbrId?: string; mbrActivityId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicActivityConnectionPrivs[]> {
    return taskApi.getMemberTopicActivityConnectionPrivs(params);
  },
  async createTopicActivityConnectionPriv(priv: Partial<MbrTopicActivityConnectionPrivs>): Promise<MbrTopicActivityConnectionPrivs> {
    return taskApi.createMemberTopicActivityConnectionPriv(priv);
  },
  async updateTopicActivityConnectionPriv(privId: string, priv: Partial<MbrTopicActivityConnectionPrivs>): Promise<MbrTopicActivityConnectionPrivs> {
    return taskApi.updateMemberTopicActivityConnectionPriv(privId, priv);
  },
  async deleteTopicActivityConnectionPriv(privId: string): Promise<MbrTopicActivityConnectionPrivs> {
    return taskApi.deleteMemberTopicActivityConnectionPriv(privId);
  }
};

export const mbrTopicEducationConnectionPrivsApi = {
  async getTopicEducationConnectionPrivs(params?: { mbrId?: string; mbrEducationId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicEducationConnectionPrivs[]> {
    return taskApi.getMemberTopicEducationConnectionPrivs(params);
  },
  async createTopicEducationConnectionPriv(priv: Partial<MbrTopicEducationConnectionPrivs>): Promise<MbrTopicEducationConnectionPrivs> {
    return taskApi.createMemberTopicEducationConnectionPriv(priv);
  },
  async updateTopicEducationConnectionPriv(privId: string, priv: Partial<MbrTopicEducationConnectionPrivs>): Promise<MbrTopicEducationConnectionPrivs> {
    return taskApi.updateMemberTopicEducationConnectionPriv(privId, priv);
  },
  async deleteTopicEducationConnectionPriv(privId: string): Promise<MbrTopicEducationConnectionPrivs> {
    return taskApi.deleteMemberTopicEducationConnectionPriv(privId);
  }
};

export const mbrTopicEmploymentConnectionPrivsApi = {
  async getTopicEmploymentConnectionPrivs(params?: { mbrId?: string; mbrEmploymentId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicEmploymentConnectionPrivs[]> {
    return taskApi.getMemberTopicEmploymentConnectionPrivs(params);
  },
  async createTopicEmploymentConnectionPriv(priv: Partial<MbrTopicEmploymentConnectionPrivs>): Promise<MbrTopicEmploymentConnectionPrivs> {
    return taskApi.createMemberTopicEmploymentConnectionPriv(priv);
  },
  async updateTopicEmploymentConnectionPriv(privId: string, priv: Partial<MbrTopicEmploymentConnectionPrivs>): Promise<MbrTopicEmploymentConnectionPrivs> {
    return taskApi.updateMemberTopicEmploymentConnectionPriv(privId, priv);
  },
  async deleteTopicEmploymentConnectionPriv(privId: string): Promise<MbrTopicEmploymentConnectionPrivs> {
    return taskApi.deleteMemberTopicEmploymentConnectionPriv(privId);
  }
};

export const mbrTopicFamilyConnectionPrivsApi = {
  async getTopicFamilyConnectionPrivs(params?: { mbrId?: string; mbrFamilyId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicFamilyConnectionPrivs[]> {
    return taskApi.getMemberTopicFamilyConnectionPrivs(params);
  },
  async createTopicFamilyConnectionPriv(priv: Partial<MbrTopicFamilyConnectionPrivs>): Promise<MbrTopicFamilyConnectionPrivs> {
    return taskApi.createMemberTopicFamilyConnectionPriv(priv);
  },
  async updateTopicFamilyConnectionPriv(privId: string, priv: Partial<MbrTopicFamilyConnectionPrivs>): Promise<MbrTopicFamilyConnectionPrivs> {
    return taskApi.updateMemberTopicFamilyConnectionPriv(privId, priv);
  },
  async deleteTopicFamilyConnectionPriv(privId: string): Promise<MbrTopicFamilyConnectionPrivs> {
    return taskApi.deleteMemberTopicFamilyConnectionPriv(privId);
  }
};

export const mbrTopicHealthConnectionPrivsApi = {
  async getTopicHealthConnectionPrivs(params?: { mbrId?: string; mbrHealthId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicHealthConnectionPrivs[]> {
    return taskApi.getMemberTopicHealthConnectionPrivs(params);
  },
  async createTopicHealthConnectionPriv(priv: Partial<MbrTopicHealthConnectionPrivs>): Promise<MbrTopicHealthConnectionPrivs> {
    return taskApi.createMemberTopicHealthConnectionPriv(priv);
  },
  async updateTopicHealthConnectionPriv(privId: string, priv: Partial<MbrTopicHealthConnectionPrivs>): Promise<MbrTopicHealthConnectionPrivs> {
    return taskApi.updateMemberTopicHealthConnectionPriv(privId, priv);
  },
  async deleteTopicHealthConnectionPriv(privId: string): Promise<MbrTopicHealthConnectionPrivs> {
    return taskApi.deleteMemberTopicHealthConnectionPriv(privId);
  }
};

export const mbrTopicRelationshipsConnectionPrivsApi = {
  async getTopicRelationshipsConnectionPrivs(params?: { mbrId?: string; mbrRelationshipId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicRelationshipsConnectionPrivs[]> {
    return taskApi.getMemberTopicRelationshipsConnectionPrivs(params);
  },
  async createTopicRelationshipsConnectionPriv(priv: Partial<MbrTopicRelationshipsConnectionPrivs>): Promise<MbrTopicRelationshipsConnectionPrivs> {
    return taskApi.createMemberTopicRelationshipsConnectionPriv(priv);
  },
  async updateTopicRelationshipsConnectionPriv(privId: string, priv: Partial<MbrTopicRelationshipsConnectionPrivs>): Promise<MbrTopicRelationshipsConnectionPrivs> {
    return taskApi.updateMemberTopicRelationshipsConnectionPriv(privId, priv);
  },
  async deleteTopicRelationshipsConnectionPriv(privId: string): Promise<MbrTopicRelationshipsConnectionPrivs> {
    return taskApi.deleteMemberTopicRelationshipsConnectionPriv(privId);
  }
};

export const mbrTopicResidenceConnectionPrivsApi = {
  async getTopicResidenceConnectionPrivs(params?: { mbrId?: string; mbrResidenceId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicResidenceConnectionPrivs[]> {
    return taskApi.getMemberTopicResidenceConnectionPrivs(params);
  },
  async createTopicResidenceConnectionPriv(priv: Partial<MbrTopicResidenceConnectionPrivs>): Promise<MbrTopicResidenceConnectionPrivs> {
    return taskApi.createMemberTopicResidenceConnectionPriv(priv);
  },
  async updateTopicResidenceConnectionPriv(privId: string, priv: Partial<MbrTopicResidenceConnectionPrivs>): Promise<MbrTopicResidenceConnectionPrivs> {
    return taskApi.updateMemberTopicResidenceConnectionPriv(privId, priv);
  },
  async deleteTopicResidenceConnectionPriv(privId: string): Promise<MbrTopicResidenceConnectionPrivs> {
    return taskApi.deleteMemberTopicResidenceConnectionPriv(privId);
  }
};

export const mbrTopicSpecialEventsConnectionPrivsApi = {
  async getTopicSpecialEventsConnectionPrivs(params?: { mbrId?: string; mbrSpecialEventId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicSpecialEventsConnectionPrivs[]> {
    return taskApi.getMemberTopicSpecialEventsConnectionPrivs(params);
  },
  async createTopicSpecialEventsConnectionPriv(priv: Partial<MbrTopicSpecialEventsConnectionPrivs>): Promise<MbrTopicSpecialEventsConnectionPrivs> {
    return taskApi.createMemberTopicSpecialEventsConnectionPriv(priv);
  },
  async updateTopicSpecialEventsConnectionPriv(privId: string, priv: Partial<MbrTopicSpecialEventsConnectionPrivs>): Promise<MbrTopicSpecialEventsConnectionPrivs> {
    return taskApi.updateMemberTopicSpecialEventsConnectionPriv(privId, priv);
  },
  async deleteTopicSpecialEventsConnectionPriv(privId: string): Promise<MbrTopicSpecialEventsConnectionPrivs> {
    return taskApi.deleteMemberTopicSpecialEventsConnectionPriv(privId);
  }
};

export const mbrTopicTripsConnectionPrivsApi = {
  async getTopicTripsConnectionPrivs(params?: { mbrId?: string; mbrTripId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicTripsConnectionPrivs[]> {
    return taskApi.getMemberTopicTripsConnectionPrivs(params);
  },
  async createTopicTripsConnectionPriv(priv: Partial<MbrTopicTripsConnectionPrivs>): Promise<MbrTopicTripsConnectionPrivs> {
    return taskApi.createMemberTopicTripsConnectionPriv(priv);
  },
  async updateTopicTripsConnectionPriv(privId: string, priv: Partial<MbrTopicTripsConnectionPrivs>): Promise<MbrTopicTripsConnectionPrivs> {
    return taskApi.updateMemberTopicTripsConnectionPriv(privId, priv);
  },
  async deleteTopicTripsConnectionPriv(privId: string): Promise<MbrTopicTripsConnectionPrivs> {
    return taskApi.deleteMemberTopicTripsConnectionPriv(privId);
  }
};

export const mbrTopicConnectionPrivsApi = {
  async getTopicConnectionPrivs(params?: { mbrId?: string; topicId?: string; mbrConnectionMbrId?: string; limit?: number; skip?: number }): Promise<MbrTopicConnectionPrivs[]> {
    return taskApi.getMemberTopicConnectionPrivs(params);
  },
  async createTopicConnectionPriv(priv: Partial<MbrTopicConnectionPrivs>): Promise<MbrTopicConnectionPrivs> {
    return taskApi.createMemberTopicConnectionPriv(priv);
  },
  async updateTopicConnectionPriv(privId: string, priv: Partial<MbrTopicConnectionPrivs>): Promise<MbrTopicConnectionPrivs> {
    return taskApi.updateMemberTopicConnectionPriv(privId, priv);
  },
  async deleteTopicConnectionPriv(privId: string): Promise<MbrTopicConnectionPrivs> {
    return taskApi.deleteMemberTopicConnectionPriv(privId);
  }
};


export const mbrProfileGroupPrivsApi = {
  async getProfileGroupPrivs(params?: { mbrId?: string; grpId?: string; limit?: number; skip?: number }): Promise<MbrProfileGroupPrivs[]> {
    return taskApi.getMemberProfileGroupPrivs(params);
  },
  async createProfileGroupPriv(priv: Partial<MbrProfileGroupPrivs>): Promise<MbrProfileGroupPrivs> {
    return taskApi.createMemberProfileGroupPriv(priv);
  },
  async updateProfileGroupPriv(privId: string, priv: Partial<MbrProfileGroupPrivs>): Promise<MbrProfileGroupPrivs> {
    return taskApi.updateMemberProfileGroupPriv(privId, priv);
  },
  async deleteProfileGroupPriv(privId: string): Promise<MbrProfileGroupPrivs> {
    return taskApi.deleteMemberProfileGroupPriv(privId);
  }
};

export const adminDbApi = {
  async getTableData(endpoint: string): Promise<any[]> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<any[]>(response);
  },

  async getRecord(endpoint: string, id: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}${endpoint}/${id}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<any>(response);
  },

  async createRecord(endpoint: string, data: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(response);
  },

  async updateRecord(endpoint: string, id: string, data: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}${endpoint}/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(response);
  },

  async deleteRecord(endpoint: string, id: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}${endpoint}/${id}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<any>(response);
  },

  async clearCache(): Promise<{ status: string; message: string }> {
    const response = await fetch(`${API_BASE_URL}/admin/cache/clear`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<{ status: string; message: string }>(response);
  }
};

export interface ChatResponse {
  response: string;
  thread_id: string;
  prompt_tokens?: number;
  completion_tokens?: number;
  tokens_used?: number;
}

export const AI_API_BASE_URL = getServiceBaseUrl(8002, import.meta.env.VITE_API_URL_AI);

export const chatApi = {
  /**
   * Send a chat message to Cassie the Story Mate via the FastAPI AI service.
   */
  async sendMessage(message: string, threadId?: string, memberName?: string): Promise<ChatResponse> {
    const effectiveThreadId = (threadId && threadId.trim()) ? threadId.trim() : getOrCreateSessionId();
    const response = await fetch(`${AI_API_BASE_URL}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        message,
        thread_id: effectiveThreadId,
        member_name: memberName
      }),
    });
    return handleResponse<ChatResponse>(response);
  },

  /**
   * Check connection health of FastAPI AI service.
   */
  async checkHealth(): Promise<{ status: string; service: string }> {
    const response = await fetch(`${AI_API_BASE_URL}/health`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<{ status: string; service: string }>(response);
  }
};

export interface MediaObject {
  name: string;
  size: number;
  content_type: string;
  updated: string;
  public_url: string;
  metadata?: Record<string, any>;
}

export interface MediaListResponse {
  bucket: string;
  count: number;
  items: MediaObject[];
}

export interface MediaUploadResponse {
  message: string;
  data: MediaObject;
}

export interface SignedUrlResponse {
  bucket: string;
  object_name: string;
  signed_url: string;
  method: string;
  expiration_minutes: number;
}

export const MEDIA_API_BASE_URL = getServiceBaseUrl(8003, import.meta.env.VITE_API_URL_MEDIA);

export const mediaApi = {
  /**
   * Check connection health of FastAPI Media service.
   */
  async checkHealth(): Promise<{ status: string; service: string; bucket: string; bucket_status: string }> {
    const response = await fetch(`${MEDIA_API_BASE_URL}/health`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<{ status: string; service: string; bucket: string; bucket_status: string }>(response);
  },

  /**
   * List all objects in the GCS media bucket with optional prefix filtering.
   */
  async listMedia(prefix?: string, maxResults?: number): Promise<MediaListResponse> {
    const url = new URL(`${MEDIA_API_BASE_URL}/media/list`);
    if (prefix) {
      url.searchParams.append('prefix', prefix);
    }
    if (maxResults) {
      url.searchParams.append('max_results', maxResults.toString());
    }
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MediaListResponse>(response);
  },

  /**
   * Deletes an object from Google Cloud Storage.
   */
  async deleteMedia(objectName: string): Promise<{ message: string; bucket: string }> {
    const response = await fetch(`${MEDIA_API_BASE_URL}/media/${encodeURIComponent(objectName)}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<{ message: string; bucket: string }>(response);
  },

  /**
   * Uploads a raw binary file to GCS with optional custom object name.
   */
  async uploadMedia(file: File | Blob, destinationName?: string, contentType?: string): Promise<MediaUploadResponse> {
    const formData = new FormData();
    const fallbackFilename = destinationName ? destinationName.split('/').pop() || 'upload.bin' : (file instanceof File ? file.name : 'upload.bin');
    formData.append('file', file, fallbackFilename);
    if (destinationName) {
      formData.append('destination_path', destinationName);
      formData.append('destination_name', destinationName);
    }
    if (contentType) {
      formData.append('content_type', contentType);
    }

    const response = await fetch(`${MEDIA_API_BASE_URL}/media/upload`, {
      method: 'POST',
      body: formData,
    });
    return handleResponse<MediaUploadResponse>(response);
  },

  /**
   * Generates a pre-signed PUT or GET URL for direct, secure uploads/downloads.
   */
  async getSignedUrl(objectName: string, method: 'GET' | 'PUT' = 'GET', expirationMinutes: number = 15): Promise<SignedUrlResponse> {
    const response = await fetch(`${MEDIA_API_BASE_URL}/media/signed-url`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        object_name: objectName,
        method: method,
        expiration_minutes: expirationMinutes,
      }),
    });
    return handleResponse<SignedUrlResponse>(response);
  },

  /**
   * Alias for getSignedUrl.
   */
  async createSignedUrl(objectName: string, method: 'GET' | 'PUT' = 'GET', expirationMinutes: number = 15): Promise<SignedUrlResponse> {
    return this.getSignedUrl(objectName, method, expirationMinutes);
  },

  /**
   * Convenience reader method: constructs the direct streaming media proxy URL.
   */
  getReadUrl(objectName: string): string {
    return `${MEDIA_API_BASE_URL}/media/read/${objectName}`;
  }
};

/**
 * Resolves direct private GCS object URLs (https://storage.googleapis.com/sb-media-01/... or gs://sb-media-01/...)
 * to authenticated media streaming proxy URLs (http://<host>:8003/media/read/...) for browser rendering.
 */
export function resolveMediaUrl(url: string | null | undefined): string {
  if (!url) return '';
  const mediaBase = MEDIA_API_BASE_URL;
  const gcsPrefix = 'https://storage.googleapis.com/sb-media-01/';
  const gsPrefix = 'gs://sb-media-01/';

  if (url.startsWith(gcsPrefix)) {
    const objectPath = url.substring(gcsPrefix.length);
    return `${mediaBase}/media/read/${objectPath}`;
  }
  if (url.startsWith(gsPrefix)) {
    const objectPath = url.substring(gsPrefix.length);
    return `${mediaBase}/media/read/${objectPath}`;
  }

  // Rewrite hardcoded localhost/127.0.0.1 media URLs if accessed over LAN IP
  if (typeof window !== 'undefined' && window.location && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    if (url.includes('localhost:8003') || url.includes('127.0.0.1:8003')) {
      return url.replace(/https?:\/\/(localhost|127\.0\.0\.1):8003/, mediaBase);
    }
    if (url.includes('localhost:8000') || url.includes('127.0.0.1:8000')) {
      return url.replace(/https?:\/\/(localhost|127\.0\.0\.1):8000/, API_BASE_URL);
    }
  }

  return url;
}

export type HeaderPhotoLayoutStyle = 'banner' | 'split';

export const HEADER_PHOTO_DEFAULTS: Record<HeaderPhotoLayoutStyle, { min: number; max: number; default: number; presets: { id: string; label: string; px: number }[] }> = {
  banner: {
    min: 160,
    max: 600,
    default: 340,
    presets: [
      { id: 'sm', label: 'Small', px: 220 },
      { id: 'md', label: 'Medium', px: 340 },
      { id: 'lg', label: 'Large', px: 460 },
      { id: 'xl', label: 'Full', px: 580 },
    ],
  },
  split: {
    min: 140,
    max: 420,
    default: 240,
    presets: [
      { id: 'sm', label: 'Small', px: 170 },
      { id: 'md', label: 'Medium', px: 240 },
      { id: 'lg', label: 'Large', px: 320 },
      { id: 'xl', label: 'Tall', px: 400 },
    ],
  },
};

export const DEFAULT_HEADER_PHOTO_BG = '#0f172a';

/**
 * Parses mbrStoryHeaderPhotoStyleCd (e.g. 'banner', 'split', 'banner:460', 'banner:460:#f8f6f2')
 * into a normalized layout style, clamped pixel height, and hex background color.
 */
export function parseHeaderPhotoStyle(styleCd?: string | null): {
  style: HeaderPhotoLayoutStyle;
  heightPx: number;
  bgColor: string;
} {
  const raw = (styleCd || 'banner').trim().toLowerCase();
  const [basePart, sizePart, colorPart] = raw.split(':');
  const style: HeaderPhotoLayoutStyle = basePart === 'split' ? 'split' : 'banner';
  const cfg = HEADER_PHOTO_DEFAULTS[style];

  let heightPx = cfg.default;
  if (sizePart) {
    const presetMatch = cfg.presets.find((p) => p.id === sizePart);
    if (presetMatch) {
      heightPx = presetMatch.px;
    } else {
      const parsedNum = parseInt(sizePart, 10);
      if (!isNaN(parsedNum)) {
        heightPx = Math.min(cfg.max, Math.max(cfg.min, parsedNum));
      }
    }
  }

  let bgColor = DEFAULT_HEADER_PHOTO_BG;
  if (colorPart && /^#[0-9a-f]{6}$/i.test(colorPart)) {
    bgColor = colorPart;
  }

  return { style, heightPx, bgColor };
}

/**
 * Formats a layout style, pixel height, and optional hex background color
 * back into mbrStoryHeaderPhotoStyleCd (<= 40 chars).
 */
export function formatHeaderPhotoStyle(
  style: HeaderPhotoLayoutStyle,
  heightPx?: number | null,
  bgColor?: string | null
): string {
  const cfg = HEADER_PHOTO_DEFAULTS[style];
  const clamped =
    heightPx === undefined || heightPx === null || isNaN(heightPx)
      ? cfg.default
      : Math.round(Math.min(cfg.max, Math.max(cfg.min, heightPx)));
  const normalizedBg =
    bgColor && /^#[0-9a-f]{6}$/i.test(bgColor.trim())
      ? bgColor.trim().toLowerCase()
      : DEFAULT_HEADER_PHOTO_BG;

  if (normalizedBg !== DEFAULT_HEADER_PHOTO_BG) {
    return `${style}:${clamped}:${normalizedBg}`;
  }
  if (clamped !== cfg.default) {
    return `${style}:${clamped}`;
  }
  return style;
}

/**
 * Utility to identify whether a media record represents an audio/voice narration asset.
 */
export function isAudioMedia(m: Partial<MbrMedia> | null | undefined): boolean {
  if (!m) return false;
  const mime = (m.mbrMediaMimeType || '').toLowerCase();
  const path = (m.mbrMediaPath || '').toLowerCase();
  const filename = (m.mbrMediaOriginalFilename || '').toLowerCase();
  const desc = (m.mbrMediaDescription || '').toLowerCase();
  const cat = (m.mbrMediaCategoryCd || '').toLowerCase();
  return (
    mime.startsWith('audio/') ||
    path.endsWith('.wav') || path.endsWith('.mp3') || path.endsWith('.ogg') || path.endsWith('.m4a') ||
    filename.endsWith('.wav') || filename.endsWith('.mp3') || filename.endsWith('.ogg') || filename.endsWith('.m4a') ||
    filename.startsWith('narration_') || filename.startsWith('voice_sample_') ||
    desc.includes('voice narration') || desc.includes('ai voice narration') ||
    cat === 'voiceprofile' || cat === 'narration'
  );
}

/**
 * Utility to identify whether a media record represents a photo/image asset.
 */
export function isPhotoMedia(m: Partial<MbrMedia> | null | undefined): boolean {
  return !isAudioMedia(m);
}

export interface SysConfig {
  configId: string;
  configTag: string;
  configValue: string;
  configType: 'STRING' | 'BOOLEAN' | 'NUMBER' | 'JSON' | string;
  configGroup: 'FEATURES' | 'LIMITS' | 'SYSTEM' | 'AUTHENTICATION' | 'UI' | string;
  configDesc?: string | null;
  configCreatedAt: string;
  configUpdatedAt: string;
  configUpdatedBy?: string | null;
}

export const sysConfigApi = {
  /**
   * Fetch all dynamic system configuration properties with optional group filter.
   */
  async getSysConfigs(group?: string): Promise<SysConfig[]> {
    const url = new URL(`${API_BASE_URL}/sys-configs`);
    if (group) url.searchParams.append('group', group);
    url.searchParams.append('t', Date.now().toString());

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
      },
    });
    return handleResponse<SysConfig[]>(response);
  },

  /**
   * Fetch a single system configuration property by tag.
   */
  async getSysConfigByTag(configTag: string): Promise<SysConfig> {
    const key = (configTag || '').trim().toUpperCase();
    const now = Date.now();
    const cached = _sysConfigByTagCache.get(key);
    if (cached && now - cached.fetchedAt < 60_000) {
      return cached.promise;
    }
    const promise = fetch(`${API_BASE_URL}/sys-configs/${encodeURIComponent(configTag)}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    })
      .then((response) => handleResponse<SysConfig>(response))
      .catch((err) => {
        _sysConfigByTagCache.delete(key);
        throw err;
      });
    _sysConfigByTagCache.set(key, { promise, fetchedAt: now });
    return promise;
  },

  /**
   * Fetch active in-memory configuration cache snapshot.
   */
  async getSysConfigCache(): Promise<{ properties: Record<string, string>; metadata: Record<string, any> }> {
    const response = await fetch(`${API_BASE_URL}/sys-configs/cache?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
      },
    });
    return handleResponse<{ properties: Record<string, string>; metadata: Record<string, any> }>(response);
  },

  /**
   * Create a new configuration tag.
   */
  async createSysConfig(config: Partial<SysConfig>): Promise<SysConfig> {
    const response = await fetch(`${API_BASE_URL}/sys-configs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(config),
    });
    const result = await handleResponse<SysConfig>(response);
    if (typeof window !== 'undefined' && result?.configTag) {
      window.dispatchEvent(new CustomEvent('sysconfig:changed', { detail: result }));
    }
    return result;
  },

  /**
   * Update an existing configuration tag's value or description.
   */
  async updateSysConfig(configTag: string, config: Partial<SysConfig>): Promise<SysConfig> {
    const response = await fetch(`${API_BASE_URL}/sys-configs/${encodeURIComponent(configTag)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(config),
    });
    const result = await handleResponse<SysConfig>(response);
    if (typeof window !== 'undefined' && result?.configTag) {
      window.dispatchEvent(new CustomEvent('sysconfig:changed', { detail: result }));
    }
    return result;
  },

  /**
   * Delete a configuration tag.
   */
  async deleteSysConfig(configTag: string): Promise<SysConfig> {
    const response = await fetch(`${API_BASE_URL}/sys-configs/${encodeURIComponent(configTag)}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    const result = await handleResponse<SysConfig>(response);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sysconfig:changed', { detail: { configTag, deleted: true } }));
    }
    return result;
  }
};

export const mbrSettingsApi = {
  /**
   * Fetch member settings by member ID.
   */
  async getMemberSettings(mbrId: string): Promise<MbrSettings> {
    const response = await fetch(`${API_BASE_URL}/mbr-settings/member/${mbrId}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrSettings>(response);
  },

  /**
   * Fetch list of all member settings records.
   */
  async getSettingsList(skip = 0, limit = 100): Promise<MbrSettings[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-settings?skip=${skip}&limit=${limit}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrSettings[]>(response);
  },

  /**
   * Fetch a member settings record by settings ID.
   */
  async getSettingsById(mbrSettingsId: string): Promise<MbrSettings> {
    const response = await fetch(`${API_BASE_URL}/mbr-settings/${mbrSettingsId}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrSettings>(response);
  },

  /**
   * Create new member settings.
   */
  async createMemberSettings(settings: Partial<MbrSettings>): Promise<MbrSettings> {
    const response = await fetch(`${API_BASE_URL}/mbr-settings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(settings),
    });
    return handleResponse<MbrSettings>(response);
  },

  /**
   * Update member settings.
   */
  async updateMemberSettings(mbrSettingsId: string, settings: Partial<MbrSettings>): Promise<MbrSettings> {
    const response = await fetch(`${API_BASE_URL}/mbr-settings/${mbrSettingsId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(settings),
    });
    return handleResponse<MbrSettings>(response);
  },

  /**
   * Delete member settings.
   */
  async deleteMemberSettings(mbrSettingsId: string): Promise<{ message: string }> {
    const response = await fetch(`${API_BASE_URL}/mbr-settings/${mbrSettingsId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<{ message: string }>(response);
  }
};

export const mbrAiUsageLogApi = {
  /**
   * Record AI usage and atomically increment running totals for a session.
   */
  async recordUsage(payload: {
    mbrId: string;
    userId?: string | null;
    sessionId: string;
    sessionDate?: string;
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    estimatedCostUsd: number;
    latencyMs: number;
    modelName?: string;
    statusCode?: number;
    isSuccess?: boolean;
    errorMessage?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
    metadataJson?: any;
  }): Promise<MbrAiUsageLog> {
    const response = await fetch(`${API_BASE_URL}/mbrAiUsageLogs/record-usage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return handleResponse<MbrAiUsageLog>(response);
  },

  /**
   * Fetch list of AI usage logs.
   */
  async getUsageLogs(params?: { mbrId?: string; userId?: string; sessionId?: string; skip?: number; limit?: number }): Promise<MbrAiUsageLog[]> {
    const query = new URLSearchParams();
    if (params?.mbrId) query.set('mbrId', params.mbrId);
    if (params?.userId) query.set('userId', params.userId);
    if (params?.sessionId) query.set('sessionId', params.sessionId);
    if (params?.skip !== undefined) query.set('skip', params.skip.toString());
    if (params?.limit !== undefined) query.set('limit', params.limit.toString());
    
    const response = await fetch(`${API_BASE_URL}/mbrAiUsageLogs?${query.toString()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrAiUsageLog[]>(response);
  },

  /**
   * Fetch single AI usage log by session ID.
   */
  async getUsageLogBySession(sessionId: string): Promise<MbrAiUsageLog> {
    const response = await fetch(`${API_BASE_URL}/mbrAiUsageLogs/session/${encodeURIComponent(sessionId)}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrAiUsageLog>(response);
  }
};

export const eventApi = {
  /**
   * Log an event explicitly from the frontend client.
   */
  async logEvent(event: EventCreate): Promise<EventRecord> {
    let resolvedActorId = event.eventActorId;
    if (!resolvedActorId && typeof window !== 'undefined') {
      try {
        const mbrRaw = sessionStorage.getItem('sb_current_mbr') || sessionStorage.getItem('mbr') || sessionStorage.getItem('sandbox_mbr');
        if (mbrRaw) {
          const parsedMbr = JSON.parse(mbrRaw);
          resolvedActorId = parsedMbr?.mbrId || parsedMbr?.id || undefined;
        }
      } catch {}
    }

    const response = await fetch(`${API_BASE_URL}/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        eventSiteCd: event.eventSiteCd || 'SB',
        ...event,
        eventActorId: resolvedActorId,
      }),
    });
    return handleResponse<EventRecord>(response);
  },

  /**
   * Fetch logged events with optional filters.
   */
  async getEvents(params?: {
    skip?: number;
    limit?: number;
    eventCd?: string;
    eventActorId?: string;
    eventSiteCd?: string;
    email?: string;
    search?: string;
  }): Promise<EventRecord[]> {
    const query = new URLSearchParams();
    if (params?.skip !== undefined) query.set('skip', params.skip.toString());
    if (params?.limit !== undefined) query.set('limit', params.limit.toString());
    if (params?.eventCd) query.set('eventCd', params.eventCd);
    if (params?.eventActorId) query.set('eventActorId', params.eventActorId);
    if (params?.eventSiteCd) query.set('eventSiteCd', params.eventSiteCd);
    if (params?.email) query.set('email', params.email);
    if (params?.search) query.set('search', params.search);

    const response = await fetch(`${API_BASE_URL}/events?${query.toString()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<EventRecord[]>(response);
  },

  /**
   * Fetch total record count of events in the event table.
   */
  async getEventsCount(): Promise<{ count: number }> {
    const response = await fetch(`${API_BASE_URL}/events/count`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<{ count: number }>(response);
  },

  /**
   * Fetch a single event by ID.
   */
  async getEvent(eventId: string): Promise<EventRecord> {
    const response = await fetch(`${API_BASE_URL}/events/${encodeURIComponent(eventId)}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<EventRecord>(response);
  },

  /**
   * Delete all event records from the database table.
   */
  async deleteAllEvents(): Promise<{ status: string; message: string; count: number }> {
    const response = await fetch(`${API_BASE_URL}/events`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<{ status: string; message: string; count: number }>(response);
  }
};

// ==========================================
// SESSION MANAGEMENT HELPER
// ==========================================
export function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return 'sess_default';
  let sid = sessionStorage.getItem('sb_session_id');
  if (!sid) {
    sid = 'sess_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now();
    sessionStorage.setItem('sb_session_id', sid);
  }
  return sid;
}

// ==========================================
// MBR PERSONAL TRIVIA & DID YOU KNOW API
// ==========================================
export const mbrPersonalTriviaApi = {
  /**
   * Fetch or generate today's daily personal trivia for a member.
   */
  async getDailyTrivia(mbrId: string): Promise<MbrPersonalTrivia> {
    const sessionId = getOrCreateSessionId();
    const response = await fetch(`${API_BASE_URL}/api/mbr/trivia/daily/${encodeURIComponent(mbrId)}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'x-session-id': sessionId,
      },
    });
    return handleResponse<MbrPersonalTrivia>(response);
  },

  /**
   * Force generate a new trivia item for a member on demand.
   */
  async generateNewTrivia(mbrId: string, preferredTopic?: string): Promise<MbrPersonalTrivia> {
    const sessionId = getOrCreateSessionId();
    const response = await fetch(`${API_BASE_URL}/api/mbr/trivia/generate/${encodeURIComponent(mbrId)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'x-session-id': sessionId,
      },
      body: JSON.stringify({
        mbrId,
        forceNew: true,
        preferredTopic: preferredTopic || null
      }),
    });
    return handleResponse<MbrPersonalTrivia>(response);
  },

  /**
   * Get trivia history for a member.
   */
  async getTriviaHistory(
    mbrId: string,
    params?: { isFavorite?: boolean; anchorTopic?: string; skip?: number; limit?: number }
  ): Promise<MbrPersonalTrivia[]> {
    const query = new URLSearchParams();
    if (params?.isFavorite !== undefined) query.set('is_favorite', params.isFavorite.toString());
    if (params?.anchorTopic) query.set('anchor_topic', params.anchorTopic);
    if (params?.skip !== undefined) query.set('skip', params.skip.toString());
    if (params?.limit !== undefined) query.set('limit', params.limit.toString());

    const response = await fetch(`${API_BASE_URL}/api/mbr/trivia/history/${encodeURIComponent(mbrId)}?${query.toString()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrPersonalTrivia[]>(response);
  },

  /**
   * Toggle favorite bookmark on a trivia item.
   */
  async toggleTriviaFavorite(triviaId: string): Promise<MbrPersonalTrivia> {
    const response = await fetch(`${API_BASE_URL}/api/mbr/trivia/${encodeURIComponent(triviaId)}/favorite`, {
      method: 'PUT',
      headers: {
        'Accept': 'application/json',
      },
    });
    return handleResponse<MbrPersonalTrivia>(response);
  },

  /**
   * Delete a trivia article.
   */
  async deleteTrivia(triviaId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/api/mbr/trivia/${encodeURIComponent(triviaId)}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || `Failed to delete trivia with status ${response.status}`);
    }
  }
};

export interface MbrPersonalTrivia {
  mbrTriviaId: string;
  mbrId: string;
  anchorTopic: string;
  anchorReference?: string;
  headline: string;
  storyContent: string;
  promptSuggestion?: string;
  chWriterId?: string;
  isFavorite: boolean;
  viewedAt: string;
  createdAt: string;
}

// ==========================================
// MBR REMEMBER WHEN & NOSTALGIA API
// ==========================================
export interface MbrRememberWhenGenerateParams {
  birthYear?: number;
  lifeStage?: string;
  lifeStageLabel?: string;
  targetYear?: number;
  category?: string;
}

export interface MbrRememberWhenItem {
  id: string;
  year: number;
  decade: number;
  category: 'POP_CULTURE' | 'BIG_NEWS' | 'MOVIES_TV' | 'FADS_TRENDS' | 'COST_OF_LIVING';
  headline: string;
  storyContent: string;
  promptSuggestion: string;
  badge?: string;
}

export const mbrRememberWhenApi = {
  /**
   * Generate an AI-powered nostalgic memory and record token usage in mbrAiUsageLog.
   */
  async generateAiMemory(mbrId: string, params: MbrRememberWhenGenerateParams): Promise<MbrRememberWhenItem> {
    const sessionId = getOrCreateSessionId();
    const response = await fetch(`${API_BASE_URL}/api/mbr/remember-when/generate/${encodeURIComponent(mbrId)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'x-session-id': sessionId,
      },
      body: JSON.stringify({
        birthYear: params.birthYear,
        lifeStage: params.lifeStage,
        lifeStageLabel: params.lifeStageLabel,
        targetYear: params.targetYear,
        category: params.category,
      }),
    });
    return handleResponse<MbrRememberWhenItem>(response);
  },
};

// ==========================================
// TEXT TO SPEECH (TTS) API
// ==========================================
export interface TTSSynthesizePayload {
  text: string;
  voice_name?: string;
  speed?: number;
  persona?: string;
  is_cloned_voice?: boolean;
  voice_cloning_key?: string | null;
  reference_audio_base64?: string | null;
  sample_audio_url?: string | null;
  acoustic_profile?: Record<string, any> | null;
}

export interface TTSSynthesizeResponse {
  status: string;
  text_length: number;
  estimated_duration_seconds: number;
  voice: string;
  persona: string;
  voice_cloning_key?: string | null;
  audio_format: string;
  mime_type?: string;
  audio_base64?: string | null;
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
  message: string;
}

export const textToSpeechApi = {
  async synthesize(payload: TTSSynthesizePayload): Promise<TTSSynthesizeResponse> {
    const AI_API_URL = AI_API_BASE_URL;
    const response = await fetch(`${AI_API_URL}/tts/synthesize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    return handleResponse<TTSSynthesizeResponse>(response);
  }
};

export const mbrTopicTripApi = {
  /**
   * Get all member trips with pagination.
   */
  async getTrips(skip: number = 0, limit: number = 100): Promise<MbrTopicTrip[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-trips?skip=${skip}&limit=${limit}`, {
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse<MbrTopicTrip[]>(response);
  },

  /**
   * Get a single trip record by trip ID.
   */
  async getTrip(tripId: string): Promise<MbrTopicTrip> {
    const response = await fetch(`${API_BASE_URL}/mbr-trips/${tripId}`, {
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse<MbrTopicTrip>(response);
  },

  /**
   * Get all trips for a member.
   */
  async getMemberTrips(mbrId: string): Promise<MbrTopicTrip[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-trips/member/${mbrId}`, {
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse<MbrTopicTrip[]>(response);
  },

  /**
   * Create a new trip record.
   */
  async createTrip(trip: Partial<MbrTopicTrip>): Promise<MbrTopicTrip> {
    const response = await fetch(`${API_BASE_URL}/mbr-trips`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(trip)
    });
    return handleResponse<MbrTopicTrip>(response);
  },

  /**
   * Update a trip record.
   */
  async updateTrip(tripId: string, trip: Partial<MbrTopicTrip>): Promise<MbrTopicTrip> {
    const response = await fetch(`${API_BASE_URL}/mbr-trips/${tripId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(trip)
    });
    return handleResponse<MbrTopicTrip>(response);
  },

  /**
   * Delete a trip record.
   */
  async deleteTrip(tripId: string): Promise<void> {
    await fetch(`${API_BASE_URL}/mbr-trips/${tripId}`, {
      method: 'DELETE',
      headers: { 'Accept': 'application/json' }
    });
  },

  /**
   * Fetch all health records with pagination.
   */
  async getHealthRecords(skip: number = 0, limit: number = 100): Promise<MbrTopicHealth[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-health?skip=${skip}&limit=${limit}`, {
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse<MbrTopicHealth[]>(response);
  },

  /**
   * Get a single health record by ID.
   */
  async getHealthRecord(healthId: string): Promise<MbrTopicHealth> {
    const response = await fetch(`${API_BASE_URL}/mbr-health/${healthId}`, {
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse<MbrTopicHealth>(response);
  },

  /**
   * Get all health records for a member.
   */
  async getMemberHealthRecords(mbrId: string): Promise<MbrTopicHealth[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-health/member/${mbrId}?t=${Date.now()}`, {
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicHealth[]>(response);
  },

  /**
   * Create a new health record.
   */
  async createHealthRecord(health: Partial<MbrTopicHealth>): Promise<MbrTopicHealth> {
    const response = await fetch(`${API_BASE_URL}/mbr-health`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(health)
    });
    return handleResponse<MbrTopicHealth>(response);
  },

  /**
   * Update an existing health record.
   */
  async updateHealthRecord(healthId: string, health: Partial<MbrTopicHealth>): Promise<MbrTopicHealth> {
    const response = await fetch(`${API_BASE_URL}/mbr-health/${healthId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(health)
    });
    return handleResponse<MbrTopicHealth>(response);
  },

  /**
   * Delete a health record.
   */
  async deleteHealthRecord(healthId: string): Promise<void> {
    await fetch(`${API_BASE_URL}/mbr-health/${healthId}`, {
      method: 'DELETE',
      headers: { 'Accept': 'application/json' }
    });
  },

  /**
   * Fetch special event records.
   */
  async getSpecialEvents(skip: number = 0, limit: number = 100): Promise<MbrTopicSpecialEvent[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-special-events?skip=${skip}&limit=${limit}`, {
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse<MbrTopicSpecialEvent[]>(response);
  },

  /**
   * Fetch a single special event record by ID.
   */
  async getSpecialEvent(specialEventId: string): Promise<MbrTopicSpecialEvent> {
    const response = await fetch(`${API_BASE_URL}/mbr-special-events/${specialEventId}`, {
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse<MbrTopicSpecialEvent>(response);
  },

  /**
   * Fetch all special event records for a member.
   */
  async getMemberSpecialEvents(mbrId: string): Promise<MbrTopicSpecialEvent[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-special-events/member/${mbrId}?t=${Date.now()}`, {
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrTopicSpecialEvent[]>(response);
  },

  /**
   * Create a new special event record.
   */
  async createSpecialEvent(event: Partial<MbrTopicSpecialEvent>): Promise<MbrTopicSpecialEvent> {
    const response = await fetch(`${API_BASE_URL}/mbr-special-events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(event)
    });
    return handleResponse<MbrTopicSpecialEvent>(response);
  },

  /**
   * Update an existing special event record.
   */
  async updateSpecialEvent(specialEventId: string, event: Partial<MbrTopicSpecialEvent>): Promise<MbrTopicSpecialEvent> {
    const response = await fetch(`${API_BASE_URL}/mbr-special-events/${specialEventId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(event)
    });
    return handleResponse<MbrTopicSpecialEvent>(response);
  },

  /**
   * Delete a special event record.
   */
  async deleteSpecialEvent(specialEventId: string): Promise<void> {
    await fetch(`${API_BASE_URL}/mbr-special-events/${specialEventId}`, {
      method: 'DELETE',
      headers: { 'Accept': 'application/json' }
    });
  }
  ,

  /**
   * Fetch all compiled story books (optionally filtered by member).
   */
  async getMemberStoryBooks(mbrId?: string): Promise<MbrStoryBook[]> {
    const query = mbrId ? `?mbr_id=${encodeURIComponent(mbrId)}&t=${Date.now()}` : `?t=${Date.now()}`;
    const response = await fetch(`${API_BASE_URL}/mbr-story-books${query}`, {
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrStoryBook[]>(response);
  },

  /**
   * Fetch a single compiled story book by ID.
   */
  async getMemberStoryBook(bookId: string): Promise<MbrStoryBook> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-books/${bookId}?t=${Date.now()}`, {
      headers: { 'Accept': 'application/json' },
      cache: 'no-cache'
    });
    return handleResponse<MbrStoryBook>(response);
  },

  /**
   * Create a new compiled story book configuration.
   */
  async createMemberStoryBook(book: Partial<MbrStoryBook>): Promise<MbrStoryBook> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-books`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(book)
    });
    return handleResponse<MbrStoryBook>(response);
  },

  /**
   * Update an existing compiled story book configuration.
   */
  async updateMemberStoryBook(bookId: string, book: Partial<MbrStoryBook>): Promise<MbrStoryBook> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-books/${bookId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(book)
    });
    return handleResponse<MbrStoryBook>(response);
  },

  /**
   * Delete a compiled story book configuration.
   */
  async deleteMemberStoryBook(bookId: string): Promise<void> {
    await fetch(`${API_BASE_URL}/mbr-story-books/${bookId}`, {
      method: 'DELETE',
      headers: { 'Accept': 'application/json' }
    });
  },

  /**
   * Fetch story book items for a book.
   */
  async getMemberStoryBookItems(bookId: string): Promise<MbrStoryBookItem[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-items?book_id=${encodeURIComponent(bookId)}&t=${Date.now()}`, {
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      cache: 'no-cache'
    });
    return handleResponse<MbrStoryBookItem[]>(response);
  },

  /**
   * Create or upsert a story book item.
   */
  async createMemberStoryBookItem(item: Partial<MbrStoryBookItem>): Promise<MbrStoryBookItem> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(item)
    });
    return handleResponse<MbrStoryBookItem>(response);
  },

  /**
   * Bulk sync all story book items for a book.
   */
  async syncMemberStoryBookItems(bookId: string, items: Partial<MbrStoryBookItem>[]): Promise<MbrStoryBookItem[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-items/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ bookId, items })
    });
    return handleResponse<MbrStoryBookItem[]>(response);
  },

  /**
   * Update a story book item.
   */
  async updateMemberStoryBookItem(bookItemId: string, item: Partial<MbrStoryBookItem>): Promise<MbrStoryBookItem> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-book-items/${bookItemId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(item)
    });
    return handleResponse<MbrStoryBookItem>(response);
  },

  /**
   * Delete a story book item.
   */
  async deleteMemberStoryBookItem(bookItemId: string): Promise<void> {
    await fetch(`${API_BASE_URL}/mbr-story-book-items/${bookItemId}`, {
      method: 'DELETE',
      headers: { 'Accept': 'application/json' }
    });
  }
};


export interface MbrStoryBook {
  bookId: string;
  mbrId: string;
  bookTitle: string;
  bookSubtitle?: string | null;
  bookAuthorDisplayName?: string | null;
  bookVolumeLabel?: string | null;
  bookCoverLayoutCd: string;
  bookCoverThemeCd: string;
  bookCoverPhotoUrl?: string | null;
  bookCoverPhotoCaption?: string | null;
  bookBackCoverBlurb?: string | null;
  bookSpineTitle?: string | null;
  bookTrimSizeCd: string;
  bookFontFamilyCd: string;
  bookFontSizePt: number;
  bookIncludeToc: boolean;
  bookIncludePartDividers: boolean;
  bookIncludeDropCaps: boolean;
  bookIncludeStoryPhotos: boolean;
  bookIncludeCopyrightPage: boolean;
  bookIncludeColophon: boolean;
  bookDedicationText?: string | null;
  bookForewordTitle?: string | null;
  bookForewordText?: string | null;
  bookForewordAuthor?: string | null;
  bookAfterwordTitle?: string | null;
  bookAfterwordText?: string | null;
  bookAcknowledgmentsText?: string | null;
  bookAboutAuthorText?: string | null;
  bookAboutAuthorPhotoUrl?: string | null;
  bookCopyrightYear?: number | null;
  bookIsbn?: string | null;
  bookStatusCd: string;
  bookLastGeneratedAt?: string | null;
  bookPrintDate?: string | null;
  bookCreatedAt: string;
  bookUpdatedAt: string;
}

export interface MbrStoryBookItem {
  bookItemId: string;
  bookId: string;
  mbrStoryId: string;
  bookItemIncluded: boolean;
  bookPartTitle?: string | null;
  bookPartSortOrder: number;
  bookChapterSortOrder: number;
  bookChapterTitleOverride?: string | null;
  bookChapterSubtitle?: string | null;
  bookChapterIncludePhoto: boolean;
  bookItemCreatedAt: string;
  bookItemUpdatedAt: string;
}

export interface MbrStoryBookOrder {
  orderId: string;
  mbrId: string;
  bookId: string;
  luluPrintJobId?: string | null;
  orderStatusCd: string;
  podPackageId: string;
  bindingTypeCd: string;
  coverFinishCd: string;
  paperTypeCd: string;
  quantity: number;
  pageCount: number;
  unitCost: number;
  shippingCost: number;
  luluFulfillmentCost?: number;
  taxCost: number;
  luluTotalCost?: number;
  upsellAmount?: number;
  totalCost: number;
  currency: string;
  stripeCheckoutSessionId?: string | null;
  stripePaymentIntentId?: string | null;
  paymentStatusCd?: string;
  paidAt?: string | null;
  fulfillmentErrorMsg?: string | null;
  shippingLevel: string;
  recipientName: string;
  street1: string;
  street2?: string | null;
  city: string;
  stateCode: string;
  postcode: string;
  countryCode: string;
  phoneNumber?: string | null;
  interiorPdfUrl?: string | null;
  coverPdfUrl?: string | null;
  carrierName?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  estimatedDeliveryDate?: string | null;
  orderCreatedAt: string;
  orderUpdatedAt: string;
}

export interface LuluCostQuoteRequest {
  pageCount: number;
  podPackageId: string;
  quantity?: number;
  shippingLevel?: string;
  recipientName?: string;
  street1: string;
  street2?: string;
  city: string;
  stateCode: string;
  postcode: string;
  countryCode?: string;
  phoneNumber?: string;
}

export interface LuluCostQuoteResponse {
  unitCost: number;
  shippingCost: number;
  fulfillmentCost: number;
  taxCost: number;
  luluTotalCost?: number;
  upsellAmount?: number;
  printBindingRetailCost?: number;
  totalCost: number;
  currency: string;
  suggestedAddress?: any;
  warnings?: any[];
}

export interface StoryBookCheckoutSessionRequest {
  mbrId: string;
  bookId: string;
  bookTitle: string;
  podPackageId: string;
  bindingTypeCd: string;
  coverFinishCd: string;
  paperTypeCd: string;
  quantity: number;
  pageCount: number;
  shippingLevel: string;
  recipientName: string;
  street1: string;
  street2?: string | null;
  city: string;
  stateCode: string;
  postcode: string;
  countryCode: string;
  phoneNumber?: string | null;
  interiorPdfUrl?: string | null;
  coverPdfUrl?: string | null;
  uiMode?: 'embedded_page' | 'hosted';
  returnUrl?: string;
  successUrl?: string;
  cancelUrl?: string;
  customerEmail?: string;
}

export interface StoryBookCheckoutSessionResponse {
  orderId: string;
  sessionId: string;
  clientSecret?: string | null;
  checkoutUrl?: string | null;
  uiMode: string;
  luluTotalCost: number;
  upsellAmount: number;
  printBindingRetailCost: number;
  totalCost: number;
  currency: string;
}

export interface AddressValidationRequest {
  street1: string;
  street2?: string | null;
  city: string;
  stateCode: string;
  postcode: string;
  countryCode?: string;
}

export interface StandardizedAddress {
  street1: string;
  street2?: string | null;
  city: string;
  stateCode: string;
  postcode: string;
  countryCode: string;
  formattedAddress?: string | null;
}

export interface AddressValidationResponse {
  status: 'VERIFIED' | 'CORRECTED' | 'MISSING_SUBPREMISE' | 'UNVERIFIED';
  isDeliverable: boolean;
  standardizedAddress: StandardizedAddress;
  changes: string[];
  warnings: string[];
  unconfirmedComponents: string[];
  dpvConfirmation?: string | null;
  provider: string;
}




// ==========================================
// PERSONAL AI VOICE CLONING & VOICE PROFILE API
// ==========================================
export interface MbrVoiceAcousticProfile {
  detected_gender?: 'MALE' | 'FEMALE' | 'NEUTRAL';
  pitch_register?: string;
  speaking_rate_wpm?: number;
  timbre_description?: string;
  accent_region?: string;
  recommended_gemini_anchor?: string;
  director_prompt?: string;
  enrollment_engine?: string;
}


export interface MbrAlbum {
  albumId: string;
  mbrId: string;
  albumName: string;
  albumDateLabel?: string | null;
  albumDesc?: string | null;
  albumCoverMediaId?: string | null;
  albumCoverPhotoUrl?: string | null;
  albumSortOrder?: number;
  albumCreatedAt?: string;
  albumUpdatedAt?: string;
}

export interface MbrAlbumPhoto {
  albumPhotoId: string;
  albumId: string;
  mbrMediaId: string;
  photoTitle?: string | null;
  photoCaption?: string | null;
  photoDate?: string | null;
  photoLocation?: string | null;
  photoSortOrder?: number;
  isCover?: boolean;
  albumPhotoCreatedAt?: string;
  albumPhotoUpdatedAt?: string;
  mbrMediaPath?: string;
  mbrMediaOriginalFilename?: string;
  mbrMediaMimeType?: string;
}

export interface MbrAlbumGroupPrivs {
  privId: string;
  albumId: string;
  grpId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}

export interface MbrAlbumConnectionPrivs {
  privId: string;
  mbrId: string;
  albumId: string;
  mbrConnectionMbrId: string;
  privValueCd: string;
  privCreatedAt?: string;
  privUpdatedAt?: string;
}

export interface MbrVoiceProfile {
  mbrVoiceProfileId: string;
  mbrId: string;
  voiceName: string;
  voiceStatusCd: 'RECORDING' | 'ENROLLING' | 'READY' | 'DISABLED' | string;
  sampleMediaId?: string | null;
  sampleAudioPath: string;
  sampleDurationSec: number;
  scriptId: string;
  scriptText: string;
  consentConfirmed: boolean;
  vertexVoiceCloningKey?: string | null;
  acousticProfileJson?: MbrVoiceAcousticProfile | Record<string, any> | null;
  isActive: boolean;
  voiceCreatedAt: string;
  voiceUpdatedAt: string;
}

export interface VoiceCloneEnrollRequest {
  audio_base64: string;
  script_text: string;
  consent_text?: string;
  voice_name?: string;
  sample_duration_sec?: number;
}

export interface VoiceCloneEnrollResponse {
  status: string;
  voice_name: string;
  voice_cloning_key?: string | null;
  acoustic_profile: MbrVoiceAcousticProfile;
  prompt_tokens?: number;
  completion_tokens?: number;
  tokens_used?: number;
  message: string;
}

export const mbrVoiceProfileApi = {
  async getMemberVoiceProfiles(mbrId?: string, isActive?: boolean): Promise<MbrVoiceProfile[]> {
    const params = new URLSearchParams();
    if (mbrId) params.set('mbr_id', mbrId);
    if (isActive !== undefined) params.set('is_active', String(isActive));
    params.set('t', Date.now().toString());
    const response = await fetch(`${API_BASE_URL}/mbr-voice-profiles?${params.toString()}`, {
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
      },
      cache: 'no-cache',
    });
    return handleResponse<MbrVoiceProfile[]>(response);
  },

  async getActiveMemberVoiceProfile(mbrId: string): Promise<MbrVoiceProfile | null> {
    const profiles = await this.getMemberVoiceProfiles(mbrId, true);
    return profiles.length > 0 ? profiles[0] : null;
  },

  async saveMemberVoiceProfile(profile: Partial<MbrVoiceProfile>): Promise<MbrVoiceProfile> {
    const response = await fetch(`${API_BASE_URL}/mbr-voice-profiles`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(profile),
    });
    return handleResponse<MbrVoiceProfile>(response);
  },

  async updateMemberVoiceProfile(voiceProfileId: string, profile: Partial<MbrVoiceProfile>): Promise<MbrVoiceProfile> {
    const response = await fetch(`${API_BASE_URL}/mbr-voice-profiles/${encodeURIComponent(voiceProfileId)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(profile),
    });
    return handleResponse<MbrVoiceProfile>(response);
  },

  async deleteMemberVoiceProfile(voiceProfileId: string): Promise<void> {
    await fetch(`${API_BASE_URL}/mbr-voice-profiles/${encodeURIComponent(voiceProfileId)}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
      },
    });
  },



  async addPhotoToMemberAlbum(albumId: string, photo: Partial<MbrAlbumPhoto>): Promise<MbrAlbumPhoto> {
    const response = await fetch(`${API_BASE_URL}/mbr-albums/${encodeURIComponent(albumId)}/photos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(photo)
    });
    return handleResponse<MbrAlbumPhoto>(response);
  },

  async updateMemberAlbumPhoto(albumPhotoId: string, photo: Partial<MbrAlbumPhoto>): Promise<MbrAlbumPhoto> {
    const response = await fetch(`${API_BASE_URL}/mbr-albums/photos/${encodeURIComponent(albumPhotoId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(photo)
    });
    return handleResponse<MbrAlbumPhoto>(response);
  },

  async removePhotoFromMemberAlbum(albumPhotoId: string): Promise<MbrAlbumPhoto> {
    const response = await fetch(`${API_BASE_URL}/mbr-albums/photos/${encodeURIComponent(albumPhotoId)}`, {
      method: 'DELETE',
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse<MbrAlbumPhoto>(response);
  },

  async bulkSyncMemberAlbumPhotos(albumId: string, photos: Partial<MbrAlbumPhoto>[]): Promise<MbrAlbumPhoto[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-albums/${encodeURIComponent(albumId)}/photos/bulk-sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ albumId, photos })
    });
    return handleResponse<MbrAlbumPhoto[]>(response);
  },

  async reorderMemberAlbumPhotos(albumId: string, albumPhotoIds: string[]): Promise<{ status: string; updated: number }> {
    const response = await fetch(`${API_BASE_URL}/mbr-albums/${encodeURIComponent(albumId)}/photos/reorder`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ albumPhotoIds })
    });
    return handleResponse<{ status: string; updated: number }>(response);
  },
};

export interface MbrSessionReplay {
  sessionReplayId: string;
  mbrId: string;
  sessionGuid: string;
  statusCd: string;
  startTs: string;
  endTs?: string | null;
  durationSec: number;
  eventCount: number;
  errorCount: number;
  deviceTypeCd?: string | null;
  browserName?: string | null;
  osName?: string | null;
  viewportWidth?: number | null;
  viewportHeight?: number | null;
  initialUrl?: string | null;
  gcsPrefix: string;
  metadataJson?: Record<string, any>;
  createdTs: string;
  updatedTs: string;
}

export const sessionReplayApi = {
  async startSession(payload: {
    mbrId: string;
    sessionGuid: string;
    deviceTypeCd?: string;
    browserName?: string;
    osName?: string;
    viewportWidth?: number;
    viewportHeight?: number;
    initialUrl?: string;
    gcsPrefix: string;
    metadataJson?: Record<string, any>;
  }): Promise<MbrSessionReplay> {
    const response = await fetch(`${API_BASE_URL}/api/v1/session-replays/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    });
    return handleResponse<MbrSessionReplay>(response);
  },

  async completeSession(
    sessionGuid: string,
    payload: {
      statusCd?: string;
      endTs?: string;
      durationSec?: number;
      eventCount?: number;
      errorCount?: number;
      metadataJson?: Record<string, any>;
    }
  ): Promise<MbrSessionReplay> {
    const response = await fetch(`${API_BASE_URL}/api/v1/session-replays/${encodeURIComponent(sessionGuid)}/complete`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    });
    return handleResponse<MbrSessionReplay>(response);
  },

  async uploadChunk(sessionGuid: string, chunkIndex: number, eventsJson: string, isFinal = false): Promise<any> {
    const response = await fetch(`${MEDIA_API_BASE_URL}/media/session-replay/${encodeURIComponent(sessionGuid)}/chunk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        chunk_index: chunkIndex,
        events_json: eventsJson,
        is_final: isFinal
      })
    });
    return handleResponse<any>(response);
  },

  async getSessionStream(sessionGuid: string): Promise<{ session_guid: string; total_chunks: number; total_events: number; events: any[] }> {
    const response = await fetch(`${MEDIA_API_BASE_URL}/media/session-replay/${encodeURIComponent(sessionGuid)}/stream`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    });
    return handleResponse<{ session_guid: string; total_chunks: number; total_events: number; events: any[] }>(response);
  }
};

export const voiceCloneApi = {
  async enrollVoice(payload: VoiceCloneEnrollRequest): Promise<VoiceCloneEnrollResponse> {
    const response = await fetch(`${AI_API_BASE_URL}/voice-clone/enroll`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return handleResponse<VoiceCloneEnrollResponse>(response);
  },
};

export const mbrMemorialContactApi = {
  getMemberMemorialContacts: (mbrId: string) => taskApi.getMemberMemorialContacts(mbrId),
  getMemberMemorialContact: (contactId: string) => taskApi.getMemberMemorialContact(contactId),
  getAllMemberMemorialContacts: (params?: { mbrId?: string; contactStatusCd?: string; skip?: number; limit?: number }) => taskApi.getAllMemberMemorialContacts(params),
  createMemberMemorialContact: (contact: Partial<MbrMemorialContact>) => taskApi.createMemberMemorialContact(contact),
  updateMemberMemorialContact: (contactId: string, contact: Partial<MbrMemorialContact>) => taskApi.updateMemberMemorialContact(contactId, contact),
  deleteMemberMemorialContact: (contactId: string) => taskApi.deleteMemberMemorialContact(contactId),
};

export const mbrAcctApi = {
  getMemberAccount: (mbrId: string) => taskApi.getMemberAccount(mbrId),
  getAllMemberAccounts: (params?: { skip?: number; limit?: number }) => taskApi.getAllMemberAccounts(params),
  getMemberAccountById: (mbrAcctId: string) => taskApi.getMemberAccountById(mbrAcctId),
  createMemberAccount: (acct: Partial<MbrAcct>) => taskApi.createMemberAccount(acct),
  updateMemberAccount: (mbrAcctId: string, acct: Partial<MbrAcct>) => taskApi.updateMemberAccount(mbrAcctId, acct),
  deleteMemberAccount: (mbrAcctId: string) => taskApi.deleteMemberAccount(mbrAcctId),
  adjustMemberCredits: (req: CreditAdjustmentRequest) => taskApi.adjustMemberCredits(req),
};

export const mbrAcctActivityApi = {
  getMemberAccountActivities: (params?: { mbrId?: string; mbrAcctId?: string; skip?: number; limit?: number }) => taskApi.getMemberAccountActivities(params),
  getMemberAccountActivity: (activityId: string) => taskApi.getMemberAccountActivity(activityId),
  createMemberAccountActivity: (activity: Partial<MbrAcctActivity>) => taskApi.createMemberAccountActivity(activity),
};

export const acctEventCreditApi = {
  getAllAcctEventCredits: (params?: { activeOnly?: boolean; categoryCd?: string; skip?: number; limit?: number }) => taskApi.getAllAcctEventCredits(params),
  getAcctEventCreditRates: () => taskApi.getAcctEventCreditRates(),
  getAcctEventCredit: (creditId: string) => taskApi.getAcctEventCredit(creditId),
  getAcctEventCreditByCode: (eventCd: string) => taskApi.getAcctEventCreditByCode(eventCd),
  createAcctEventCredit: (credit: Partial<AcctEventCredit>) => taskApi.createAcctEventCredit(credit),
  updateAcctEventCredit: (creditId: string, credit: Partial<AcctEventCredit>) => taskApi.updateAcctEventCredit(creditId, credit),
  deleteAcctEventCredit: (creditId: string) => taskApi.deleteAcctEventCredit(creditId),
  refreshAcctEventCreditRates: () => taskApi.refreshAcctEventCreditRates(),
};

export const paymentsApi = {
  createStripeCheckoutSession: (params: {
    mbr_id: string;
    credits: number;
    credit_type?: 'story' | 'voice' | 'image';
    success_url?: string;
    cancel_url?: string;
    customer_email?: string;
    ui_mode?: 'hosted' | 'embedded_page';
  }) => taskApi.createStripeCheckoutSession(params),
  verifyStripeSession: (sessionId: string) => taskApi.verifyStripeSession(sessionId),
  createStripePaymentIntent: (params: {
    mbr_id: string;
    credits: number;
    credit_type?: 'story' | 'voice' | 'image';
    customer_email?: string;
  }) => taskApi.createStripePaymentIntent(params),
  verifyStripePaymentIntent: (paymentIntentId: string) => taskApi.verifyStripePaymentIntent(paymentIntentId)
};

export interface UiSoundEvent {
  uiSoundEventId: string;
  eventCd: string;
  eventLabel: string;
  eventCategoryCd: string;
  soundPresetCd: string;
  volumeAmt: number;
  isEnabled: boolean;
  eventDesc?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export const uiSoundEventApi = {
  async getAll(params?: { categoryCd?: string; enabledOnly?: boolean }): Promise<UiSoundEvent[]> {
    const query = new URLSearchParams();
    if (params?.categoryCd) query.set('category_cd', params.categoryCd);
    if (params?.enabledOnly) query.set('enabled_only', 'true');
    query.set('t', String(Date.now()));
    const response = await fetch(`${API_BASE_URL}/ui-sound-events?${query.toString()}`, {
      headers: { Accept: 'application/json' },
    });
    return handleResponse<UiSoundEvent[]>(response);
  },

  async create(payload: Omit<UiSoundEvent, 'uiSoundEventId' | 'createdAt' | 'updatedAt'>): Promise<UiSoundEvent> {
    const response = await fetch(`${API_BASE_URL}/ui-sound-events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<UiSoundEvent>(response);
  },

  async update(soundEventId: string, payload: Partial<UiSoundEvent>): Promise<UiSoundEvent> {
    const response = await fetch(`${API_BASE_URL}/ui-sound-events/${soundEventId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<UiSoundEvent>(response);
  },

  async delete(soundEventId: string): Promise<UiSoundEvent> {
    const response = await fetch(`${API_BASE_URL}/ui-sound-events/${soundEventId}`, {
      method: 'DELETE',
      headers: { Accept: 'application/json' },
    });
    return handleResponse<UiSoundEvent>(response);
  },
};

export interface AiPhotoScenePlan {
  index: number;
  title: string;
  caption: string;
  prompt: string;
  animatable: boolean;
  suggested_motion: 'ken_burns_zoom' | 'gentle_pan' | 'cinematic_drift' | 'warm_glow' | string;
  motion_reason: string;
}

export interface AiPhotoUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  estimated_cost_usd: number;
  model_name: string;
  latency_ms: number;
}

export interface AiPhotoPlanResponse {
  scenes: AiPhotoScenePlan[];
  usage: AiPhotoUsage;
}

export interface AiPhotoGenerateResponse {
  image_base64: string;
  mime_type: string;
  prompt_used: string;
  usage: AiPhotoUsage;
}

export const aiPhotoApi = {
  async planScenes(payload: {
    story_title: string;
    story_content: string;
    count?: number;
    style_preference?: string;
  }): Promise<AiPhotoPlanResponse> {
    const response = await fetch(`${AI_API_BASE_URL}/ai-photos/plan-scenes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<AiPhotoPlanResponse>(response);
  },

  async generatePhoto(payload: {
    prompt: string;
    refinement_instruction?: string;
    reference_image_base64?: string;
    reference_mime_type?: string;
    style_hint?: string;
  }): Promise<AiPhotoGenerateResponse> {
    const response = await fetch(`${AI_API_BASE_URL}/ai-photos/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<AiPhotoGenerateResponse>(response);
  },
};

export interface StorySparkAiResponse {
  ideas: string[];
  model_name: string;
  latency_ms: number;
}

export interface StorySparkTitleResponse {
  title: string;
  model_name: string;
  latency_ms: number;
}

export const storySparkAiApi = {
  async generateIdeas(payload: {
    topic_title: string;
    topic_id?: string;
    count?: number;
    previous_ideas?: string[];
  }): Promise<StorySparkAiResponse> {
    const response = await fetch(`${AI_API_BASE_URL}/story-sparks/generate`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<StorySparkAiResponse>(response);
  },

  async generateTitle(payload: {
    spark_question: string;
    topic_title?: string;
  }): Promise<StorySparkTitleResponse> {
    const response = await fetch(`${AI_API_BASE_URL}/story-sparks/generate-title`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<StorySparkTitleResponse>(response);
  },
};

export interface Panel {
  panelId: string;
  panelKey: string;
  panelLocationCd: string;
  panelStyleCd: string;
  panelTitle?: string | null;
  panelBodyText: string;
  panelCtaLabel?: string | null;
  panelCtaTarget?: string | null;
  panelActiveFlag: boolean;
  panelDismissibleFlag: boolean;
  panelAudienceCd: string;
  panelDisplayOrder: number;
  panelStartAt?: string | null;
  panelEndAt?: string | null;
  panelCreatedAt: string;
  panelUpdatedAt: string;
  panelUpdatedBy?: string | null;
}

export type PanelCreate = Omit<Panel, 'panelId' | 'panelCreatedAt' | 'panelUpdatedAt'>;
export type PanelUpdate = Partial<PanelCreate>;

export const panelApi = {
  async getActive(locationCd?: string): Promise<Panel[]> {
    const qs = locationCd ? `?location_cd=${encodeURIComponent(locationCd)}` : '';
    const response = await fetch(`${API_BASE_URL}/panels/active${qs}`, {
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<Panel[]>(response);
  },

  async getAll(params?: { location_cd?: string; active_only?: boolean }): Promise<Panel[]> {
    const query = new URLSearchParams();
    if (params?.location_cd) query.set('location_cd', params.location_cd);
    if (params?.active_only) query.set('active_only', 'true');
    const qs = query.toString() ? `?${query.toString()}` : '';
    const response = await fetch(`${API_BASE_URL}/panels${qs}`, {
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<Panel[]>(response);
  },

  async create(payload: PanelCreate): Promise<Panel> {
    const response = await fetch(`${API_BASE_URL}/panels`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<Panel>(response);
  },

  async update(panelId: string, payload: PanelUpdate): Promise<Panel> {
    const response = await fetch(`${API_BASE_URL}/panels/${encodeURIComponent(panelId)}`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<Panel>(response);
  },

  async delete(panelId: string): Promise<Panel> {
    const response = await fetch(`${API_BASE_URL}/panels/${encodeURIComponent(panelId)}`, {
      method: 'DELETE',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<Panel>(response);
  },
};

export type MailFolder = 'inbox' | 'sent' | 'starred' | 'archive' | 'trash';

export interface MbrMessageParticipant {
  mbrId: string;
  displayName: string;
  profilePic?: string | null;
  recipientTypeCd?: 'TO' | 'CC' | string;
  isReadFlag?: boolean | null;
}

export interface MbrMessageView {
  mbrMessageId: string;
  mbrMessageThreadId: string;
  parentMessageId?: string | null;
  senderMbrId?: string | null;
  senderName: string;
  senderProfilePic?: string | null;
  mbrStoryId?: string | null;
  supportTicketId?: string | null;
  isSupportMessage?: boolean;
  messageSubject: string;
  messageBody: string;
  recipients: MbrMessageParticipant[];
  viewerRole: 'SENDER' | 'RECIPIENT' | 'BOTH' | string;
  isReadFlag: boolean;
  readAt?: string | null;
  isStarredFlag: boolean;
  isArchivedFlag: boolean;
  isDeletedFlag: boolean;
  threadCount: number;
  messageCreatedAt: string;
  messageUpdatedAt: string;
}

export interface MbrMessageCreate {
  recipientMbrIds: string[];
  ccMbrIds?: string[];
  messageSubject: string;
  messageBody: string;
  mbrMessageThreadId?: string;
  parentMessageId?: string;
  mbrStoryId?: string;
  supportTicketId?: string;
}

export interface MbrMessageUpdate {
  isReadFlag?: boolean;
  isStarredFlag?: boolean;
  isArchivedFlag?: boolean;
  isDeletedFlag?: boolean;
  isPurgedFlag?: boolean;
}

export interface MbrMailUnreadSummary {
  unreadCount: number;
  recentMessages: MbrMessageView[];
}

export const mbrMessageApi = {
  async getUnreadSummary(signal?: AbortSignal): Promise<MbrMailUnreadSummary> {
    const response = await fetch(`${API_BASE_URL}/mbr-messages/unread-count`, {
      headers: getAuthHeaders({ Accept: 'application/json' }),
      signal,
    });
    return handleResponse<MbrMailUnreadSummary>(response);
  },

  async getFolder(
    folder: MailFolder,
    q?: string,
    skip = 0,
    limit = 50,
    signal?: AbortSignal
  ): Promise<MbrMessageView[]> {
    const params = new URLSearchParams({ skip: String(skip), limit: String(limit) });
    if (q && q.trim()) params.set('q', q.trim());
    const response = await fetch(`${API_BASE_URL}/mbr-messages/folder/${encodeURIComponent(folder)}?${params.toString()}`, {
      headers: getAuthHeaders({ Accept: 'application/json' }),
      signal,
    });
    return handleResponse<MbrMessageView[]>(response);
  },

  async getThread(threadId: string): Promise<MbrMessageView[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-messages/thread/${encodeURIComponent(threadId)}`, {
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<MbrMessageView[]>(response);
  },

  async send(payload: MbrMessageCreate): Promise<MbrMessageView> {
    const response = await fetch(`${API_BASE_URL}/mbr-messages`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<MbrMessageView>(response);
  },

  async updateFlags(messageId: string, payload: MbrMessageUpdate): Promise<MbrMessageView> {
    const response = await fetch(`${API_BASE_URL}/mbr-messages/${encodeURIComponent(messageId)}`, {
      method: 'PATCH',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<MbrMessageView>(response);
  },
};

export interface TrustedDeviceOut {
  trustedDeviceId: string;
  deviceLabel: string;
  ipAddress?: string | null;
  lastUsedAt: string;
  expiresAt: string;
  createdAt: string;
  isCurrentDevice: boolean;
}

export interface SecurityStatusResponse {
  email: string;
  email_verified: boolean;
  email_verified_at?: string | null;
  mfa_enabled: boolean;
  mfa_method_cd: string;
  trusted_device_ttl_days: number;
  trusted_devices: TrustedDeviceOut[];
}

export interface UserVerificationCodeRecord {
  verificationCodeId: string;
  user_id: string;
  purposeCd: string;
  targetEmail: string;
  attemptCount: number;
  maxAttempts: number;
  expiresAt: string;
  consumedAt?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}

export interface UserTrustedDeviceRecord {
  trustedDeviceId: string;
  user_id: string;
  deviceLabel: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  lastUsedAt: string;
  expiresAt: string;
  revokedAt?: string | null;
  createdAt: string;
}

export interface CaptchaPublicConfig {
  enabled: boolean;
  provider: string;
  siteKey: string | null;
  isTestKey?: boolean;
}

export const authSecurityApi = {
  async verifyEmail(payload: { challenge_token?: string; code: string }): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/auth/verify-email`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<any>(response);
  },

  async resendVerification(payload: { challenge_token?: string; email?: string; captcha_token?: string }): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/auth/resend-verification`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<any>(response);
  },

  async getCaptchaConfig(): Promise<CaptchaPublicConfig> {
    const response = await fetch(`${API_BASE_URL}/auth/captcha-config`, {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    return handleResponse<CaptchaPublicConfig>(response);
  },

  async verifyMfa(payload: { challenge_token: string; code: string; trust_device: boolean; device_label?: string }): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/auth/verify-mfa`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<any>(response);
  },

  async resendMfa(payload: { challenge_token: string }): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/auth/resend-mfa`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<any>(response);
  },

  async getSecurityStatus(): Promise<SecurityStatusResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/security-status`, {
      credentials: 'include',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<SecurityStatusResponse>(response);
  },

  async requestEmailVerification(): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/auth/request-email-verification`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<any>(response);
  },

  async toggleMfa(payload: { enabled: boolean; password: string }): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/auth/mfa/toggle`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<any>(response);
  },

  async changePassword(payload: {
    current_password: string;
    new_password: string;
    revoke_trusted_devices?: boolean;
  }): Promise<{ success: boolean; revokedTrustedDevices: number; message: string }> {
    const response = await fetch(`${API_BASE_URL}/auth/change-password`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<{ success: boolean; revokedTrustedDevices: number; message: string }>(response);
  },

  async forgotPassword(email: string, captchaToken?: string | null): Promise<{ success: boolean; message: string }> {
    const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email: email.trim(), captcha_token: captchaToken || undefined }),
    });
    return handleResponse<{ success: boolean; message: string }>(response);
  },

  async resetPassword(payload: {
    email: string;
    code: string;
    new_password: string;
    revoke_trusted_devices?: boolean;
  }): Promise<{ success: boolean; revokedTrustedDevices: number; message: string }> {
    const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<{ success: boolean; revokedTrustedDevices: number; message: string }>(response);
  },

  async forgotUsername(payload: {
    first_name: string;
    last_name: string;
    birth_date: string;
    captcha_token?: string | null;
  }): Promise<{ success: boolean; message: string }> {
    const response = await fetch(`${API_BASE_URL}/auth/forgot-username`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<{ success: boolean; message: string }>(response);
  },

  async revokeTrustedDevice(trustedDeviceId: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/auth/trusted-devices/${encodeURIComponent(trustedDeviceId)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<any>(response);
  },

  async revokeAllTrustedDevices(): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/auth/trusted-devices`, {
      method: 'DELETE',
      credentials: 'include',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<any>(response);
  },

  async adminListVerificationCodes(skip = 0, limit = 100): Promise<UserVerificationCodeRecord[]> {
    const response = await fetch(`${API_BASE_URL}/auth/admin/verification-codes?skip=${skip}&limit=${limit}`, {
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<UserVerificationCodeRecord[]>(response);
  },

  async adminDeleteVerificationCode(id: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/auth/admin/verification-codes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<any>(response);
  },

  async adminListTrustedDevices(skip = 0, limit = 100): Promise<UserTrustedDeviceRecord[]> {
    const response = await fetch(`${API_BASE_URL}/auth/admin/trusted-devices?skip=${skip}&limit=${limit}`, {
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<UserTrustedDeviceRecord[]>(response);
  },

  async adminDeleteTrustedDevice(id: string): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/auth/admin/trusted-devices/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<any>(response);
  },
};

export interface SupportAttachmentInput {
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  storagePath: string;
}

export interface SupportAttachmentOut extends SupportAttachmentInput {
  attachmentId: string;
  ticketId: string;
  ticketMessageId?: string | null;
  uploadedByTypeCd: string;
  createdAt: string;
}

export interface SupportTicketMessageOut {
  ticketMessageId: string;
  ticketId: string;
  authorTypeCd: string;
  authorMbrId?: string | null;
  authorAdmId?: string | null;
  authorName: string;
  messageBody: string;
  isInternalNoteFlag: boolean;
  mbrMessageId?: string | null;
  attachments: SupportAttachmentOut[];
  createdAt: string;
}

export interface SupportTicketSummary {
  ticketId: string;
  ticketNumber: string;
  mbrId: string;
  memberName: string;
  memberEmail?: string | null;
  categoryCd: string;
  priorityCd: string;
  statusCd: string;
  subject: string;
  description: string;
  assignedAdmId?: string | null;
  assignedAdmName?: string | null;
  mbrMessageThreadId: string;
  messageCount: number;
  attachmentCount: number;
  claimedAt?: string | null;
  firstResponseAt?: string | null;
  resolvedAt?: string | null;
  closedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SupportTicketDetail extends SupportTicketSummary {
  messages: SupportTicketMessageOut[];
  attachments: SupportAttachmentOut[];
}

export const supportTicketApi = {
  async uploadAttachment(file: File, mbrId?: string): Promise<SupportAttachmentInput> {
    const formData = new FormData();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const destPath = `support/${mbrId || 'member'}/${Date.now()}_${safeName}`;
    formData.append('file', file);
    formData.append('destination_path', destPath);
    const response = await fetch(`${MEDIA_API_BASE_URL}/media/upload`, {
      method: 'POST',
      headers: getAuthHeaders({}),
      body: formData,
    });
    const res = await handleResponse<any>(response);
    const objectName = res?.data?.object_name || res?.data?.name || destPath;
    return {
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      fileSizeBytes: file.size,
      storagePath: `/media/read/${objectName}`,
    };
  },

  async createTicket(payload: {
    categoryCd: string;
    priorityCd?: string;
    subject: string;
    description: string;
    attachments?: SupportAttachmentInput[];
  }): Promise<SupportTicketDetail> {
    const response = await fetch(`${API_BASE_URL}/support-tickets`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<SupportTicketDetail>(response);
  },

  async listMyTickets(): Promise<SupportTicketSummary[]> {
    const response = await fetch(`${API_BASE_URL}/support-tickets/my`, {
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<SupportTicketSummary[]>(response);
  },

  async getMyTicket(ticketId: string): Promise<SupportTicketDetail> {
    const response = await fetch(`${API_BASE_URL}/support-tickets/my/${encodeURIComponent(ticketId)}`, {
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<SupportTicketDetail>(response);
  },
};

// ==========================================
// Promotional Offers & Credit Redemptions
// ==========================================
export interface PromoOfferRedemption {
  promoOfferRedemptionId: string;
  promoOfferId: string;
  promoCode?: string | null;
  offerName?: string | null;
  mbrId: string;
  memberName?: string | null;
  memberEmail?: string | null;
  storyCreditsGranted: number;
  voiceCreditsGranted: number;
  imageCreditsGranted: number;
  bookOrderCreditsGranted?: number;
  redeemedAt: string;
  redeemedIp?: string | null;
}

export interface PromoOfferRedeemResponse {
  success: boolean;
  message: string;
  promoCode: string;
  offerName: string;
  storyCreditsGranted: number;
  voiceCreditsGranted: number;
  imageCreditsGranted: number;
  bookOrderCreditsGranted?: number;
  account: MbrAcct;
  redemption: PromoOfferRedemption;
}

export const promoOfferApi = {
  async redeem(promoCode: string): Promise<PromoOfferRedeemResponse> {
    const response = await fetch(`${API_BASE_URL}/promo-offers/redeem`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify({ promoCode }),
    });
    return handleResponse<PromoOfferRedeemResponse>(response);
  },

  async getMyRedemptions(): Promise<PromoOfferRedemption[]> {
    const response = await fetch(`${API_BASE_URL}/promo-offers/my-redemptions?t=${Date.now()}`, {
      headers: getAuthHeaders({ Accept: 'application/json', 'Cache-Control': 'no-cache' }),
      cache: 'no-cache',
    });
    return handleResponse<PromoOfferRedemption[]>(response);
  },
};

export interface ExternalInviteResponse {
  success: boolean;
  sentCount: number;
  existingMemberCount?: number;
  failedCount: number;
  sentEmails: string[];
  existingMemberEmails?: string[];
  failedEmails: { email: string; reason: string }[];
  message: string;
}

export const externalInviteApi = {
  async sendInvites(payload: {
    recipients: string[];
    templateId: 'FAMILY_LEGACY' | 'OLD_FRIENDS' | 'STORY_CIRCLE' | 'QUICK_HELLO' | 'STORY_TEASER';
    personalMessage?: string;
    grpId?: string;
    storyId?: string;
    storyTitle?: string;
    storyTopic?: string;
    storyExcerpt?: string;
  }): Promise<ExternalInviteResponse> {
    const response = await fetch(`${API_BASE_URL}/mbr-contacts/invite-external`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<ExternalInviteResponse>(response);
  },

  async submitAdvertiseInquiry(payload: {
    name: string;
    email: string;
    company: string;
    message?: string;
    source?: string;
  }): Promise<{ success: boolean; message: string }> {
    const response = await fetch(`${API_BASE_URL}/mbr-contacts/advertise-inquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleResponse<{ success: boolean; message: string }>(response);
  },
};


// ==========================================
// Member Notifications (mbrNotification)
// ==========================================
export interface MbrNotification {
  mbrNotifId: string;
  mbrId: string;
  actorMbrId?: string | null;
  mbrNotifTypeCd: string;
  mbrNotifTitle: string;
  mbrNotifBody: string;
  mbrNotifEntityType?: string | null;
  mbrNotifEntityId?: string | null;
  mbrNotifTargetTab?: string | null;
  mbrNotifMetaJson?: string | null;
  mbrNotifGroupKey?: string | null;
  mbrNotifReadInd: boolean;
  mbrNotifReadAt?: string | null;
  mbrNotifDismissedInd: boolean;
  mbrNotifCreatedAt: string;
  mbrNotifUpdatedAt: string;
}

export interface MbrNotificationFeedItem extends MbrNotification {
  actorName?: string | null;
  actorProfilePic?: string | null;
  connectionStatusCd?: string | null;
}

export interface MbrNotificationSummary {
  unreadCount: number;
  latestNotificationAt?: string | null;
}

export const mbrNotificationApi = {
  async getSummary(): Promise<MbrNotificationSummary> {
    const response = await fetch(`${API_BASE_URL}/mbr-notifications/summary?t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<MbrNotificationSummary>(response);
  },

  async getMyNotifications(
    filter: 'all' | 'unread' = 'all',
    skip = 0,
    limit = 25
  ): Promise<MbrNotificationFeedItem[]> {
    const params = new URLSearchParams({
      filter,
      skip: String(skip),
      limit: String(limit),
      t: String(Date.now()),
    });
    const response = await fetch(`${API_BASE_URL}/mbr-notifications/my?${params.toString()}`, {
      method: 'GET',
      cache: 'no-store',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<MbrNotificationFeedItem[]>(response);
  },

  async markRead(notifId: string): Promise<MbrNotification> {
    const response = await fetch(`${API_BASE_URL}/mbr-notifications/${notifId}/read`, {
      method: 'PATCH',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<MbrNotification>(response);
  },

  async markUnread(notifId: string): Promise<MbrNotification> {
    const response = await fetch(`${API_BASE_URL}/mbr-notifications/${notifId}/unread`, {
      method: 'PATCH',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<MbrNotification>(response);
  },

  async markAllRead(): Promise<{ success: boolean; updatedCount: number }> {
    const response = await fetch(`${API_BASE_URL}/mbr-notifications/mark-all-read`, {
      method: 'POST',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<{ success: boolean; updatedCount: number }>(response);
  },

  async dismiss(notifId: string): Promise<{ success: boolean; mbrNotifId: string }> {
    const response = await fetch(`${API_BASE_URL}/mbr-notifications/${notifId}/dismiss`, {
      method: 'DELETE',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<{ success: boolean; mbrNotifId: string }>(response);
  },

  async respondToConnectionRequest(
    notifId: string,
    action: 'confirm' | 'delete'
  ): Promise<{ success: boolean; action: string; connectionStatusCd: string }> {
    const response = await fetch(
      `${API_BASE_URL}/mbr-notifications/${notifId}/connection-action?action=${encodeURIComponent(action)}`,
      {
        method: 'POST',
        headers: getAuthHeaders({ Accept: 'application/json' }),
      }
    );
    return handleResponse<{ success: boolean; action: string; connectionStatusCd: string }>(response);
  },

  async getAll(skip = 0, limit = 100, mbrId?: string): Promise<MbrNotification[]> {
    const params = new URLSearchParams({ skip: String(skip), limit: String(limit) });
    if (mbrId) params.set('mbr_id', mbrId);
    const response = await fetch(`${API_BASE_URL}/mbr-notifications?${params.toString()}`, {
      method: 'GET',
      cache: 'no-store',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<MbrNotification[]>(response);
  },

  async create(payload: Partial<MbrNotification>): Promise<MbrNotification> {
    const response = await fetch(`${API_BASE_URL}/mbr-notifications`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<MbrNotification>(response);
  },

  async update(notifId: string, payload: Partial<MbrNotification>): Promise<MbrNotification> {
    const response = await fetch(`${API_BASE_URL}/mbr-notifications/${notifId}`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<MbrNotification>(response);
  },

  async remove(notifId: string): Promise<MbrNotification> {
    const response = await fetch(`${API_BASE_URL}/mbr-notifications/${notifId}`, {
      method: 'DELETE',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<MbrNotification>(response);
  },
};

// ==========================================
// Help Page Chatbot: FAQs, Feedback & AI Chat
// ==========================================
export interface HelpFaq {
  faqId: string;
  faqCategoryCd: string;
  faqQuestion: string;
  faqSummary?: string | null;
  faqAnswer: string;
  faqStepsJson?: string | null;
  faqTip?: string | null;
  faqTags?: string | null;
  faqSortOrder: number;
  faqActiveInd: boolean;
  faqCreatedAt?: string;
  faqUpdatedAt?: string;
}

export interface HelpChatFeedback {
  feedbackId: string;
  mbrId?: string | null;
  memberName?: string | null;
  sessionId: string;
  userQuestion: string;
  botAnswer: string;
  matchedFaqIdsJson?: string | null;
  ratingCd: 'UP' | 'DOWN';
  reasonCd?: string | null;
  feedbackComment?: string | null;
  resolvedInd: boolean;
  adminNotes?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface HelpChatFeedbackStats {
  total: number;
  upCount: number;
  downCount: number;
  unresolvedCount: number;
  helpfulRatePct: number;
  byReason: Record<string, number>;
}

export interface HelpChatReply {
  answer: string;
  matchedFaqIds: string[];
  blocked: boolean;
  latencyMs: number;
}

export const helpFaqApi = {
  async list(options?: { activeOnly?: boolean; category?: string; search?: string; limit?: number }): Promise<HelpFaq[]> {
    const params = new URLSearchParams();
    if (options?.activeOnly) params.set('active_only', 'true');
    if (options?.category) params.set('category', options.category);
    if (options?.search) params.set('search', options.search);
    if (options?.limit) params.set('limit', String(options.limit));
    const qs = params.toString();
    const response = await fetch(`${API_BASE_URL}/help-faqs${qs ? `?${qs}` : ''}`, {
      method: 'GET',
      cache: 'no-store',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<HelpFaq[]>(response);
  },

  async create(payload: Omit<HelpFaq, 'faqId' | 'faqCreatedAt' | 'faqUpdatedAt'>): Promise<HelpFaq> {
    const response = await fetch(`${API_BASE_URL}/help-faqs`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<HelpFaq>(response);
  },

  async update(faqId: string, payload: Partial<HelpFaq>): Promise<HelpFaq> {
    const response = await fetch(`${API_BASE_URL}/help-faqs/${faqId}`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<HelpFaq>(response);
  },

  async remove(faqId: string): Promise<{ deleted: boolean; faqId: string }> {
    const response = await fetch(`${API_BASE_URL}/help-faqs/${faqId}`, {
      method: 'DELETE',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<{ deleted: boolean; faqId: string }>(response);
  },
};

export const helpChatFeedbackApi = {
  async list(options?: { ratingCd?: 'UP' | 'DOWN'; resolved?: boolean; limit?: number }): Promise<HelpChatFeedback[]> {
    const params = new URLSearchParams();
    if (options?.ratingCd) params.set('rating_cd', options.ratingCd);
    if (options?.resolved !== undefined) params.set('resolved', String(options.resolved));
    if (options?.limit) params.set('limit', String(options.limit));
    const qs = params.toString();
    const response = await fetch(`${API_BASE_URL}/help-chat-feedback${qs ? `?${qs}` : ''}`, {
      method: 'GET',
      cache: 'no-store',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<HelpChatFeedback[]>(response);
  },

  async stats(): Promise<HelpChatFeedbackStats> {
    const response = await fetch(`${API_BASE_URL}/help-chat-feedback/stats`, {
      method: 'GET',
      cache: 'no-store',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<HelpChatFeedbackStats>(response);
  },

  async submit(payload: {
    sessionId: string;
    userQuestion: string;
    botAnswer: string;
    matchedFaqIdsJson?: string | null;
    ratingCd: 'UP' | 'DOWN';
    reasonCd?: string | null;
    feedbackComment?: string | null;
  }): Promise<HelpChatFeedback> {
    const response = await fetch(`${API_BASE_URL}/help-chat-feedback`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<HelpChatFeedback>(response);
  },

  async update(feedbackId: string, payload: Partial<HelpChatFeedback>): Promise<HelpChatFeedback> {
    const response = await fetch(`${API_BASE_URL}/help-chat-feedback/${feedbackId}`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<HelpChatFeedback>(response);
  },

  async remove(feedbackId: string): Promise<{ deleted: boolean; feedbackId: string }> {
    const response = await fetch(`${API_BASE_URL}/help-chat-feedback/${feedbackId}`, {
      method: 'DELETE',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<{ deleted: boolean; feedbackId: string }>(response);
  },
};

export const helpChatApi = {
  async sendMessage(payload: {
    message: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
    sessionId?: string;
  }): Promise<HelpChatReply> {
    const response = await fetch(`${AI_API_BASE_URL}/help-chat`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    if (response.status === 429) {
      let detail = 'You are sending questions too quickly. Please wait a moment and try again.';
      try {
        const errBody = await response.json();
        if (errBody?.detail) detail = String(errBody.detail);
      } catch {}
      const err: any = new Error(detail);
      err.status = 429;
      throw err;
    }
    return handleResponse<HelpChatReply>(response);
  },
};

export interface SysGuideSection {
  guideSectionId: string;
  guideSlug: string;
  guideCategoryCd: string;
  guideChapterNum: number;
  guideChapterTitle: string;
  guideTitle: string;
  guideSummary?: string | null;
  guideContentMd: string;
  guideTags?: string | null;
  guideAudience: string;
  guideSourcePath?: string | null;
  guideDisplayOrder: number;
  guideActiveInd: boolean;
  guideUpdatedBy?: string | null;
  guideCreatedAt: string;
  guideUpdatedAt: string;
}

export const sysGuideApi = {
  async list(options?: {
    categoryCd?: string;
    activeOnly?: boolean;
    q?: string;
    limit?: number;
  }): Promise<SysGuideSection[]> {
    const params = new URLSearchParams();
    if (options?.categoryCd) params.set('category_cd', options.categoryCd);
    if (options?.activeOnly !== undefined) params.set('active_only', String(options.activeOnly));
    if (options?.q) params.set('q', options.q);
    if (options?.limit) params.set('limit', String(options.limit));
    const qs = params.toString();
    const response = await fetch(`${API_BASE_URL}/sys-guide${qs ? `?${qs}` : ''}`, {
      method: 'GET',
      cache: 'no-store',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<SysGuideSection[]>(response);
  },
};


// ==========================================
// Admin Automated Regression Test Suite
// ==========================================
export interface AdmRegressionResult {
  resultId: string;
  runId: string;
  suiteKey: string;
  testId: string;
  testName: string;
  tierCd: 'API' | 'E2E';
  statusCd: 'PENDING' | 'RUNNING' | 'PASS' | 'FAIL' | 'SKIP' | 'ERROR';
  durationMs: number;
  errorMessage?: string | null;
  detailsJson?: string | null;
  screenshotUrl?: string | null;
  executedAt?: string | null;
  createdAt: string;
}

export interface AdmRegressionRun {
  runId: string;
  envCd: string;
  triggeredByAdmId?: string | null;
  triggeredByName?: string | null;
  scopeLabel: string;
  selectedTestIdsJson: string;
  statusCd: 'QUEUED' | 'RUNNING' | 'PASSED' | 'FAILED' | 'CANCELLED';
  totalCount: number;
  passedCount: number;
  failedCount: number;
  skippedCount: number;
  durationMs: number;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
}

export const adminRegressionApi = {
  async listRuns(limit = 25): Promise<AdmRegressionRun[]> {
    const response = await fetch(`${API_BASE_URL}/admin/regression/runs?limit=${limit}&t=${Date.now()}`, {
      headers: getAuthHeaders({ Accept: 'application/json' }),
      cache: 'no-store',
    });
    return handleResponse<AdmRegressionRun[]>(response);
  },
};


// ==========================================
// Weekly Story Spark Email Logs & Unsubscribe
// ==========================================
export interface MbrStorySparkEmailLog {
  sparkEmailLogId: string;
  batchRunId: string;
  mbrId: string;
  recipientEmail: string;
  sparkIdsJson: string;
  statusCd: 'SENT' | 'FAILED' | 'SKIPPED';
  errorDetail?: string | null;
  sentAt: string;
}

export const storySparkEmailApi = {
  async unsubscribe(token: string): Promise<{ unsubscribed: boolean; message: string }> {
    const response = await fetch(
      `${API_BASE_URL}/preferences/unsubscribe-story-spark?token=${encodeURIComponent(token)}&format=json`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
      }
    );
    return handleResponse<{ unsubscribed: boolean; message: string }>(response);
  },

  async listLogs(limit = 100): Promise<MbrStorySparkEmailLog[]> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-spark-email-logs?limit=${limit}&t=${Date.now()}`, {
      headers: getAuthHeaders({ Accept: 'application/json' }),
      cache: 'no-store',
    });
    return handleResponse<MbrStorySparkEmailLog[]>(response);
  },

  async deleteLog(logId: string): Promise<{ deleted: boolean; sparkEmailLogId: string }> {
    const response = await fetch(`${API_BASE_URL}/mbr-story-spark-email-logs/${logId}`, {
      method: 'DELETE',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<{ deleted: boolean; sparkEmailLogId: string }>(response);
  },
};


// ==========================================
// Gift Bundle Purchases ($149.00)
// ==========================================
export interface GiftBundleConfig {
  priceUsd: number;
  priceCents: number;
  storyCredits: number;
  bookOrderCredits: number;
}

export interface GiftPurchaseCreateIntentResponse {
  giftPurchaseId: string;
  paymentIntentId: string;
  clientSecret: string;
  publishableKey: string;
  amountUsd: number;
  storyCredits: number;
  bookOrderCredits: number;
}

export interface GiftPurchaseVerifyResponse {
  fulfilled: boolean;
  alreadyFulfilled?: boolean;
  giftPurchaseId: string;
  promoCode?: string | null;
  recipientName: string;
  recipientEmail: string;
  ccEmail: string;
  storyCredits: number;
  bookOrderCredits: number;
  amountUsd: number;
  message: string;
}

export interface GiftPurchaseRecord {
  giftPurchaseId: string;
  buyerMbrId: string;
  buyerEmail: string;
  buyerName: string;
  recipientName: string;
  recipientEmail: string;
  personalMessage?: string | null;
  amountUsd: number;
  storyCredits: number;
  bookOrderCredits: number;
  promoOfferId?: string | null;
  promoCode?: string | null;
  stripePaymentIntentId?: string | null;
  paymentStatusCd: string;
  emailSentAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export const giftPurchaseApi = {
  async getConfig(): Promise<GiftBundleConfig> {
    const response = await fetch(`${API_BASE_URL}/gifts/config`, {
      headers: { Accept: 'application/json' },
    });
    return handleResponse<GiftBundleConfig>(response);
  },

  async createPaymentIntent(payload: {
    recipientName: string;
    recipientEmail: string;
    personalMessage?: string;
  }): Promise<GiftPurchaseCreateIntentResponse> {
    const response = await fetch(`${API_BASE_URL}/gifts/create-payment-intent`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify(payload),
    });
    return handleResponse<GiftPurchaseCreateIntentResponse>(response);
  },

  async verifyPaymentIntent(paymentIntentId: string): Promise<GiftPurchaseVerifyResponse> {
    const response = await fetch(`${API_BASE_URL}/gifts/verify-payment-intent/${encodeURIComponent(paymentIntentId)}`, {
      method: 'POST',
      headers: getAuthHeaders({ Accept: 'application/json' }),
    });
    return handleResponse<GiftPurchaseVerifyResponse>(response);
  },

  async getMyPurchases(): Promise<GiftPurchaseRecord[]> {
    const response = await fetch(`${API_BASE_URL}/gifts/my-purchases?t=${Date.now()}`, {
      headers: getAuthHeaders({ Accept: 'application/json' }),
      cache: 'no-store',
    });
    return handleResponse<GiftPurchaseRecord[]>(response);
  },
};
