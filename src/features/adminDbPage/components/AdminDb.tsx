/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Database, Search, Plus, Edit2, Trash2, 
  ChevronLeft, ChevronRight, X, AlertTriangle, 
  Check, Loader2, RefreshCw, Printer, Copy
} from 'lucide-react';
import { adminDbApi } from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

// Definition of a table field
interface TableField {
  name: string;
  label: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'uuid' | 'textarea';
  required: boolean;
  placeholder?: string;
}

// Definition of a table schema
interface TableDefinition {
  id: string;
  name: string;
  endpoint: string;
  primaryKey: string;
  searchField: string; // The field to search in the frontend filter
  fields: TableField[];
}

// All 28 system tables mapped with their respective columns, endpoints, and data types
const TABLES: TableDefinition[] = [
  {
    id: 'acctEventCredit',
    name: 'acctEventCredit',
    endpoint: '/acct-event-credits',
    primaryKey: 'acctEventCreditId',
    searchField: 'eventCd',
    fields: [
      { name: 'eventCd', label: 'Event Code', type: 'string', required: true, placeholder: 'e.g. STORY_GENERATE, ACCOUNT_SIGNUP' },
      { name: 'acctEventCdAmt', label: 'Credit Amount (+ / -)', type: 'number', required: true, placeholder: 'e.g. -1 for charge, 10 for bonus' },
      { name: 'acctEventCreditDesc', label: 'Description', type: 'textarea', required: false, placeholder: 'Rule explanation' },
      { name: 'acctEventCreditCategoryCd', label: 'Category Code', type: 'string', required: true, placeholder: 'ACCOUNT, STORY, BOOK, MEDIA, SYSTEM' },
      { name: 'activeFlag', label: 'Active Flag', type: 'boolean', required: true }
    ]
  },
  {
    id: 'adm',
    name: 'adm',
    endpoint: '/admins',
    primaryKey: 'admId',
    searchField: 'admLastName',
    fields: [
      { name: 'user_id', label: 'User ID (FK)', type: 'string', required: true, placeholder: 'UUID of user account' },
      { name: 'admRoleTypeCd', label: 'Role Code', type: 'string', required: true, placeholder: 'ADMIN, SUPPORT, SUPERADMIN' },
      { name: 'admFirstName', label: 'First Name', type: 'string', required: true, placeholder: 'First Name' },
      { name: 'admLastName', label: 'Last Name', type: 'string', required: true, placeholder: 'Last Name' },
      { name: 'admTitle', label: 'Title', type: 'string', required: false, placeholder: 'e.g. Lead Support Specialist' },
      { name: 'admDepartment', label: 'Department', type: 'string', required: false, placeholder: 'e.g. Operations' },
      { name: 'admPhone', label: 'Phone', type: 'string', required: false, placeholder: 'e.g. +1 555-0199' },
      { name: 'admStatusCd', label: 'Status', type: 'string', required: true, placeholder: 'ACTIVE, SUSPENDED' },
      { name: 'isSuperAdminInd', label: 'Super Admin', type: 'boolean', required: true }
    ]
  },
  {
    id: 'cd',
    name: 'cd',
    endpoint: '/cds',
    primaryKey: 'cdId',
    searchField: 'cdTag',
    fields: [
      { name: 'cdTag', label: 'Code Tag', type: 'string', required: true, placeholder: 'e.g. RELATIONSHIP' },
      { name: 'cdValue', label: 'Code Value', type: 'string', required: true, placeholder: 'e.g. SPOUSE' },
      { name: 'cdLabel', label: 'Code Label', type: 'string', required: false, placeholder: 'e.g. Spouse' },
      { name: 'cdSortOrder', label: 'Sort Order', type: 'number', required: false },
      { name: 'cdDesc', label: 'Description', type: 'string', required: false }
    ]
  },
  {
    id: 'chInst',
    name: 'chInst',
    endpoint: '/chInsts',
    primaryKey: 'chInstId',
    searchField: 'chInstName',
    fields: [
      { name: 'chInstName', label: 'Instruction Name', type: 'string', required: true },
      { name: 'chInstContent', label: 'Content (System Prompts)', type: 'textarea', required: true },
      { name: 'chInstActInd', label: 'Active Indicator', type: 'boolean', required: true },
      { name: 'chInstParentId', label: 'Parent Instruction ID (UUID)', type: 'uuid', required: false }
    ]
  },
  {
    id: 'chIntent',
    name: 'chIntent',
    endpoint: '/chIntents',
    primaryKey: 'chIntentId',
    searchField: 'chIntentName',
    fields: [
      { name: 'chIntentName', label: 'Intent Name', type: 'string', required: true },
      { name: 'chIntentDesc', label: 'Description', type: 'textarea', required: false },
      { name: 'chIntentActInd', label: 'Active Indicator', type: 'boolean', required: true },
      { name: 'chInstId', label: 'Instruction ID (UUID)', type: 'uuid', required: false }
    ]
  },
  {
    id: 'chPrompt',
    name: 'chPrompt',
    endpoint: '/chPrompts',
    primaryKey: 'chPromptId',
    searchField: 'chPromptName',
    fields: [
      { name: 'chPromptName', label: 'Prompt Name', type: 'string', required: true },
      { name: 'chPromptContent', label: 'Prompt Content', type: 'textarea', required: false },
      { name: 'chPromptActInd', label: 'Active Indicator', type: 'boolean', required: true },
      { name: 'chPromptVersion', label: 'Version', type: 'number', required: true },
      { name: 'chIntentId', label: 'Intent ID (UUID)', type: 'uuid', required: true }
    ]
  },
  {
    id: 'chWriter',
    name: 'chWriter',
    endpoint: '/chWriters',
    primaryKey: 'chWriterId',
    searchField: 'chWriterName',
    fields: [
      { name: 'chWriterName', label: 'Persona Name', type: 'string', required: true, placeholder: 'e.g. Everyday Eddie' },
      { name: 'chWriterDesc', label: 'Description', type: 'string', required: false, placeholder: 'e.g. Common & Informal' },
      { name: 'chWriterPrompt', label: 'System Prompt', type: 'textarea', required: true, placeholder: 'Writing mode instructions...' },
      { name: 'chWriterProfilePic', label: 'Profile Picture URL', type: 'string', required: false, placeholder: '/avatars/... or https://...' },
      { name: 'chWriterActInd', label: 'Active Indicator', type: 'boolean', required: true }
    ]
  },
  {
    id: 'event',
    name: 'event',
    endpoint: '/events',
    primaryKey: 'eventId',
    searchField: 'eventCd',
    fields: [
      { name: 'eventSiteCd', label: 'Site Code', type: 'string', required: false, placeholder: 'e.g. SB' },
      { name: 'eventActorId', label: 'Actor ID (UUID)', type: 'uuid', required: false, placeholder: 'Member or User UUID' },
      { name: 'eventActorTypeCd', label: 'Actor Type Code', type: 'string', required: false, placeholder: 'e.g. MBR or USER' },
      { name: 'eventCd', label: 'Event Code', type: 'string', required: false, placeholder: 'e.g. USER_LOGIN, STORY_CREATE' },
      { name: 'eventDetail', label: 'Event Detail', type: 'textarea', required: false, placeholder: 'Event description or details...' },
      { name: 'eventTagValue', label: 'Tag Value (JSON)', type: 'textarea', required: false, placeholder: 'e.g. {"action": "draft_save"}' }
    ]
  },
  {
    id: 'groupCustom',
    name: 'groupCustom',
    endpoint: '/groupCustoms',
    primaryKey: 'grpId',
    searchField: 'grpName',
    fields: [
      { name: 'mbrId', label: 'Owner Member ID (UUID)', type: 'uuid', required: true },
      { name: 'grpName', label: 'Group Name', type: 'string', required: true, placeholder: 'e.g. Close Circle' },
      { name: 'grpSortOrder', label: 'Group Sort Order', type: 'number', required: false, placeholder: 'e.g. 10' }
    ]
  },
  {
    id: 'groupGlobal',
    name: 'groupGlobal',
    endpoint: '/groupGlobals',
    primaryKey: 'grpId',
    searchField: 'grpName',
    fields: [
      { name: 'grpName', label: 'Group Name', type: 'string', required: true, placeholder: 'e.g. Family' },
      { name: 'grpDescription', label: 'Group Description', type: 'string', required: false, placeholder: 'e.g. Immediate and extended family' },
      { name: 'grpSortOrder', label: 'Group Sort Order', type: 'number', required: false, placeholder: 'e.g. 10' }
    ]
  },
  {
    id: 'mbr',
    name: 'mbr',
    endpoint: '/mbrs',
    primaryKey: 'mbrId',
    searchField: 'mbrLastName',
    fields: [
      { name: 'mbrFirstName', label: 'First Name', type: 'string', required: true },
      { name: 'mbrLastName', label: 'Last Name', type: 'string', required: true },
      { name: 'mbrMiddleName', label: 'Middle Name', type: 'string', required: false },
      { name: 'mbrBirthDate', label: 'Birth Date', type: 'date', required: false },
      { name: 'mbrDeathDate', label: 'Death Date', type: 'date', required: false },
      { name: 'mbrGenderCd', label: 'Gender Code', type: 'string', required: false },
      { name: 'mbrRelationshipStatusCd', label: 'Relationship Status Code', type: 'string', required: false },
      { name: 'mbrLivesCityState', label: 'Lives In (City, State)', type: 'string', required: false },
      { name: 'mbrFromCityState', label: 'From (City, State)', type: 'string', required: false },
      { name: 'mbrWorkAt', label: 'Works At', type: 'string', required: false },
      { name: 'mbrStudiedAt', label: 'Studied At', type: 'string', required: false },
      { name: 'mbrIntroduction', label: 'Introduction', type: 'textarea', required: false },
      { name: 'mbrProfilePic', label: 'Profile Picture URL', type: 'string', required: false },
      { name: 'mbrRegistrationDt', label: 'Registration Date/Time', type: 'date', required: false },
      { name: 'mbrLastLoginDate', label: 'Last Login Date/Time', type: 'date', required: false },
      { name: 'mbrPriorLoginDate', label: 'Prior Login Date/Time', type: 'date', required: false },
      { name: 'mbrLoginCnt', label: 'Login Count', type: 'number', required: false, placeholder: '0' },
      { name: 'mbrAiProfileInd', label: 'AI Profile Indicator', type: 'boolean', required: false },
      { name: 'user_id', label: 'Associated User ID (UUID)', type: 'uuid', required: false }
    ]
  },
  {
    id: 'mbrAcct',
    name: 'mbrAcct',
    endpoint: '/mbr-accts',
    primaryKey: 'mbrAcctId',
    searchField: 'mbrId',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true, placeholder: 'UUID of member' },
      { name: 'mbrAcctCreditBalance', label: 'Credit Balance', type: 'number', required: true, placeholder: '0' },
      { name: 'mbrAcctLifetimeCreditsEarned', label: 'Lifetime Credits Earned', type: 'number', required: false, placeholder: '0' },
      { name: 'mbrAcctLifetimeCreditsUsed', label: 'Lifetime Credits Used', type: 'number', required: false, placeholder: '0' },
      { name: 'mbrAcctVoiceCreditBalance', label: 'Voice Credit Balance', type: 'number', required: false, placeholder: '0' },
      { name: 'mbrAcctLifetimeVoiceCreditsEarned', label: 'Lifetime Voice Credits Earned', type: 'number', required: false, placeholder: '0' },
      { name: 'mbrAcctVoiceLifetimeCreditsUsed', label: 'Lifetime Voice Credits Used', type: 'number', required: false, placeholder: '0' },
      { name: 'mbrAcctImageCreditBalance', label: 'Image Credit Balance', type: 'number', required: false, placeholder: '0' },
      { name: 'mbrImageLifetimeCreditsEarned', label: 'Lifetime Image Credits Earned', type: 'number', required: false, placeholder: '0' },
      { name: 'mbrImageLifetimeCreditsUse', label: 'Lifetime Image Credits Used', type: 'number', required: false, placeholder: '0' },
      { name: 'mbrAcctStatusCd', label: 'Status Code', type: 'string', required: true, placeholder: 'ACTIVE, SUSPENDED, CLOSED' },
      { name: 'mbrAcctTypeCd', label: 'Account Type Code', type: 'string', required: true, placeholder: 'STANDARD, PREMIUM, FOUNDER' },
      { name: 'mbrAcctLastActivityDate', label: 'Last Activity Date', type: 'date', required: false }
    ]
  },
  {
    id: 'mbrAcctActivity',
    name: 'mbrAcctActivity',
    endpoint: '/mbr-acct-activities',
    primaryKey: 'mbrAcctActivityId',
    searchField: 'mbrAcctActivityTypeCd',
    fields: [
      { name: 'mbrAcctId', label: 'Account ID (UUID)', type: 'uuid', required: true, placeholder: 'UUID of member account' },
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true, placeholder: 'UUID of member' },
      { name: 'mbrAcctActivityTypeCd', label: 'Activity Type Code', type: 'string', required: true, placeholder: 'PURCHASE, GRANT_WELCOME, USE_STORY_GEN, REFUND' },
      { name: 'mbrAcctActivityDirectionCd', label: 'Direction (ADD/SUB)', type: 'string', required: true, placeholder: 'ADD or SUB' },
      { name: 'creditAmount', label: 'Credit Amount', type: 'number', required: true, placeholder: 'Positive integer' },
      { name: 'creditDelta', label: 'Credit Delta', type: 'number', required: true, placeholder: '+/- change' },
      { name: 'balanceBefore', label: 'Balance Before', type: 'number', required: true, placeholder: 'Balance before transaction' },
      { name: 'balanceAfter', label: 'Balance After', type: 'number', required: true, placeholder: 'Balance after transaction' },
      { name: 'mbrAcctActivityDesc', label: 'Description', type: 'string', required: false, placeholder: 'Transaction description' },
      { name: 'referenceTypeCd', label: 'Reference Type', type: 'string', required: false, placeholder: 'STRIPE_CHECKOUT, STORY, BOOK_ORDER' },
      { name: 'referenceId', label: 'Reference ID', type: 'string', required: false, placeholder: 'External reference ID' }
    ]
  },
  {
    id: 'mbrTopicAchievements',
    name: 'mbrTopicAchievements',
    endpoint: '/mbr-achievements',
    primaryKey: 'mbrAchievementId',
    searchField: 'mbrAchievementTitle',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrAchievementTitle', label: 'Title', type: 'string', required: true },
      { name: 'mbrAchievementDescription', label: 'Description', type: 'textarea', required: false },
      { name: 'mbrAchievementDate', label: 'Achievement Date', type: 'date', required: false }
    ]
  },
  {
    id: 'mbrTopicActivity',
    name: 'mbrTopicActivity',
    endpoint: '/mbr-activities',
    primaryKey: 'mbrActivityId',
    searchField: 'mbrActivityName',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrActivityName', label: 'Activity Name', type: 'string', required: true },
      { name: 'mbrActivityDescription', label: 'Description', type: 'textarea', required: false },
      { name: 'mbrActivityFrequencyCd', label: 'Frequency Code', type: 'string', required: false }
    ]
  },
  {
    id: 'mbrConnection',
    name: 'mbrConnection',
    endpoint: '/mbr-connections',
    primaryKey: 'mbrConnectionId',
    searchField: 'mbrId',
    fields: [
      { name: 'mbrId', label: 'Owner Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrConnectionMbrId', label: 'Connected Member ID (UUID)', type: 'uuid', required: true }
    ]
  },
  {
    id: 'mbrContact',
    name: 'mbrContact',
    endpoint: '/mbr-contacts',
    primaryKey: 'mbrContactId',
    searchField: 'mbrContactEmail',
    fields: [
      { name: 'mbrId', label: 'Target Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrContactEmail', label: 'Contact Email', type: 'string', required: false, placeholder: 'e.g. contact@example.com' },
      { name: 'mbrContactMsg', label: 'Contact Message', type: 'textarea', required: false, placeholder: 'Message content...' },
      { name: 'mbrContactReasonCd', label: 'Reason Code', type: 'string', required: false, placeholder: 'e.g. INQUIRY, FEEDBACK' },
      { name: 'mbrContactResponseInd', label: 'Response Indicator', type: 'number', required: false, placeholder: '0 = No, 1 = Yes' },
      { name: 'mbrContactResponseDt', label: 'Response Date / Time', type: 'date', required: false },
      { name: 'mbrContactMbrId', label: 'Sender Member ID (UUID)', type: 'uuid', required: false },
      { name: 'grpId', label: 'Group ID (UUID)', type: 'uuid', required: false }
    ]
  },
  {
    id: 'mbrContactViaEmail',
    name: 'mbrContactViaEmail',
    endpoint: '/mbr-contact-via-email',
    primaryKey: 'mbrContactViaEmailId',
    searchField: 'inviteeEmail',
    fields: [
      { name: 'mbrId', label: 'Inviting Member ID (UUID)', type: 'uuid', required: true },
      { name: 'inviteeEmail', label: 'Invitee Email', type: 'string', required: true, placeholder: 'e.g. friend@example.com' },
      { name: 'grpId', label: 'Target Group ID (UUID)', type: 'uuid', required: false },
      { name: 'templateId', label: 'Template ID', type: 'string', required: false, placeholder: 'FAMILY_LEGACY' },
      { name: 'personalMessage', label: 'Personal Message', type: 'textarea', required: false, placeholder: 'Optional invite message...' },
      { name: 'inviteStatusCd', label: 'Status Code', type: 'string', required: false, placeholder: 'PENDING | CONVERTED | CANCELLED' },
      { name: 'sentCount', label: 'Sent Count', type: 'number', required: false, placeholder: '1' },
      { name: 'lastSentAt', label: 'Last Sent At', type: 'date', required: false },
      { name: 'convertedMbrId', label: 'Converted Member ID (UUID)', type: 'uuid', required: false },
      { name: 'convertedContactId', label: 'Converted Contact ID (UUID)', type: 'uuid', required: false },
      { name: 'convertedAt', label: 'Converted At', type: 'date', required: false }
    ]
  },
  {
    id: 'mbrMemorialContact',
    name: 'mbrMemorialContact',
    endpoint: '/mbr-memorial-contacts',
    primaryKey: 'mbrMemorialContactId',
    searchField: 'contactLastName',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true, placeholder: 'UUID of member' },
      { name: 'contactMbrId', label: 'Contact Member ID (UUID)', type: 'uuid', required: false, placeholder: 'UUID of contact member if registered' },
      { name: 'contactFirstName', label: 'First Name', type: 'string', required: true, placeholder: 'Contact first name' },
      { name: 'contactLastName', label: 'Last Name', type: 'string', required: true, placeholder: 'Contact last name' },
      { name: 'contactEmail', label: 'Email', type: 'string', required: true, placeholder: 'contact@example.com' },
      { name: 'contactPhone', label: 'Phone', type: 'string', required: false, placeholder: 'e.g. +1 555-0199' },
      { name: 'contactRelationshipCd', label: 'Relationship Code', type: 'string', required: true, placeholder: 'SPOUSE, CHILD, SIBLING, PARENT, EXECUTOR, TRUSTEE, FRIEND, OTHER' },
      { name: 'contactPriorityOrder', label: 'Priority Order', type: 'number', required: true, placeholder: '1, 2, 3...' },
      { name: 'contactStatusCd', label: 'Status Code', type: 'string', required: true, placeholder: 'DESIGNATED, NOTIFIED, CONFIRMED, ACTIVATION_REQUESTED, ACTIVE, DECLINED' },
      { name: 'allowStoryPublishFlag', label: 'Allow Story Publish', type: 'boolean', required: true },
      { name: 'allowStoryEditFlag', label: 'Allow Story Edit', type: 'boolean', required: true },
      { name: 'allowPhotoManageFlag', label: 'Allow Photo Manage', type: 'boolean', required: true },
      { name: 'allowBookOrderFlag', label: 'Allow Book Order', type: 'boolean', required: true },
      { name: 'allowDownloadArchiveFlag', label: 'Allow Download Archive', type: 'boolean', required: true },
      { name: 'personalMessage', label: 'Personal Message', type: 'textarea', required: false, placeholder: 'Private guidance for memorial contact...' },
      { name: 'verificationToken', label: 'Verification Token', type: 'string', required: false },
      { name: 'contactNotifiedDt', label: 'Notified Date / Time', type: 'date', required: false },
      { name: 'contactConfirmedDt', label: 'Confirmed Date / Time', type: 'date', required: false },
      { name: 'activationRequestedDt', label: 'Activation Requested Date', type: 'date', required: false },
      { name: 'activationApprovedDt', label: 'Activation Approved Date', type: 'date', required: false },
      { name: 'activationNotes', label: 'Activation Notes', type: 'textarea', required: false }
    ]
  },
  {
    id: 'mbrConnectionGrp',
    name: 'mbrConnectionGrp',
    endpoint: '/mbr-connection-grps',
    primaryKey: 'mbrConnectionGrpId',
    searchField: 'grpId',
    fields: [
      { name: 'mbrConnectionId', label: 'Connection ID (UUID)', type: 'uuid', required: true },
      { name: 'grpId', label: 'Group ID (UUID)', type: 'uuid', required: true }
    ]
  },
  {
    id: 'topicCustom',
    name: 'topicCustom',
    endpoint: '/topic-customs',
    primaryKey: 'topicCustomId',
    searchField: 'topicCustomName',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'topicCustomName', label: 'Custom Topic Name', type: 'string', required: true, placeholder: 'e.g. Military Service' },
      { name: 'topicCustomTopicDesc', label: 'Description', type: 'textarea', required: false, placeholder: 'Topic description or details...' },
      { name: 'topicCustomSortOrder', label: 'Sort Order', type: 'number', required: false, placeholder: 'e.g. 1' },
      { name: 'chIntentId', label: 'Chatbot Intent ID (UUID)', type: 'uuid', required: false, placeholder: '3a435df1-392c-433d-adf3-7fb9c3e5051a' }
    ]
  },
  {
    id: 'mbrTopicEducation',
    name: 'mbrTopicEducation',
    endpoint: '/mbr-educations',
    primaryKey: 'mbrEducationId',
    searchField: 'mbrEducationInstitutionalNm',
    fields: [
      { name: 'mbrID', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrEducationInstitutionalNm', label: 'School Name', type: 'string', required: true },
      { name: 'mbrEducationDegreeCd', label: 'Degree Code', type: 'string', required: true },
      { name: 'mbrEducationDesc', label: 'Description/Field of Study', type: 'textarea', required: false },
      { name: 'mbrEducationStartDate', label: 'Start Date', type: 'date', required: false },
      { name: 'mbrEducationEndDate', label: 'End Date', type: 'date', required: false }
    ]
  },
  {
    id: 'mbrTopicEmployment',
    name: 'mbrTopicEmployment',
    endpoint: '/mbr-employments',
    primaryKey: 'mbrEmploymentId',
    searchField: 'mbrEmploymentCompany',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrEmployementPosition', label: 'Job Title', type: 'string', required: true },
      { name: 'mbrEmployementPositionResp', label: 'Responsibilities', type: 'textarea', required: false },
      { name: 'mbrEmploymentCompany', label: 'Company Name', type: 'string', required: true },
      { name: 'mbrEmployementLocation', label: 'Location', type: 'string', required: false },
      { name: 'mbrEmploymentTypeCd', label: 'Employment Type Code', type: 'string', required: false },
      { name: 'mbrEmploymentStartDate', label: 'Start Date', type: 'date', required: false },
      { name: 'mbrEmploymentEndDate', label: 'End Date', type: 'date', required: false },
      { name: 'mbrEmploymentDescription', label: 'Job Description', type: 'textarea', required: false },
      { name: 'mbrEmploymentDisplayOrder', label: 'Display Order', type: 'number', required: false }
    ]
  },
  {
    id: 'mbrTopicFamily',
    name: 'mbrTopicFamily',
    endpoint: '/mbr-families',
    primaryKey: 'mbrFamilyId',
    searchField: 'mbrFamilyLastNm',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrFamilyRelationshipCd', label: 'Relationship Code', type: 'string', required: true },
      { name: 'mbrFamilyFirstNm', label: 'First Name', type: 'string', required: true },
      { name: 'mbrFamilyMiddleNm', label: 'Middle Name', type: 'string', required: false },
      { name: 'mbrFamilyLastNm', label: 'Last Name', type: 'string', required: true },
      { name: 'mbrFamilyBirthDt', label: 'Birth Date', type: 'date', required: false }
    ]
  },
  {
    id: 'mbrTopicRelationships',
    name: 'mbrTopicRelationships',
    endpoint: '/mbr-relationships',
    primaryKey: 'mbrRelationshipId',
    searchField: 'mbrRelationshipFirstNm',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrRelationshipTypeCd', label: 'Relationship Type Code', type: 'string', required: true, placeholder: 'e.g. BEST_FRIEND, CLOSE_FRIEND' },
      { name: 'mbrRelationshipFirstNm', label: 'First Name', type: 'string', required: true },
      { name: 'mbrRelationshipMiddleNm', label: 'Middle Name', type: 'string', required: false },
      { name: 'mbrRelationshipLastNm', label: 'Last Name', type: 'string', required: false },
      { name: 'mbrRelationshipNickname', label: 'Nickname', type: 'string', required: false },
      { name: 'mbrRelationshipMaidenNm', label: 'Maiden Name', type: 'string', required: false },
      { name: 'mbrRelationshipLocation', label: 'Location / City', type: 'string', required: false },
      { name: 'mbrRelationshipStartDate', label: 'Start Date', type: 'date', required: false },
      { name: 'mbrRelationshipEndDate', label: 'End Date', type: 'date', required: false },
      { name: 'mbrRelationshipCurrentInd', label: 'Current Relationship', type: 'boolean', required: true },
      { name: 'mbrRelationshipHowWeMet', label: 'How We Met', type: 'textarea', required: false },
      { name: 'mbrRelationshipDescription', label: 'Description / Notes', type: 'textarea', required: false }
    ]
  },
  {
    id: 'mbrTopicTrips',
    name: 'mbrTopicTrips',
    endpoint: '/mbr-trips',
    primaryKey: 'mbrTripId',
    searchField: 'mbrTripTitle',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrTripTitle', label: 'Trip Title / Headline', type: 'string', required: true, placeholder: 'e.g. Summer Road Trip to Yellowstone' },
      { name: 'mbrTripTypeCd', label: 'Trip Type Code', type: 'string', required: true, placeholder: 'e.g. VACATION, ROAD_TRIP, CRUISE' },
      { name: 'mbrTripDestination', label: 'Destination', type: 'string', required: true, placeholder: 'e.g. Yellowstone National Park, WY' },
      { name: 'mbrTripLocation', label: 'Location / Route', type: 'string', required: false, placeholder: 'e.g. Cannon Beach to Big Sur' },
      { name: 'mbrTripStartDate', label: 'Start Date', type: 'date', required: false },
      { name: 'mbrTripEndDate', label: 'End Date', type: 'date', required: false },
      { name: 'mbrTripYear', label: 'Year', type: 'number', required: false, placeholder: 'e.g. 1986' },
      { name: 'mbrTripDurationDays', label: 'Duration (Days)', type: 'number', required: false, placeholder: 'e.g. 14' },
      { name: 'mbrTripCompanions', label: 'Companions / Family', type: 'string', required: false, placeholder: 'e.g. Eleanor, Jack, Uncle Harold' },
      { name: 'mbrTripModeOfTravelCd', label: 'Mode of Travel Code', type: 'string', required: false, placeholder: 'e.g. CAR_DRIVE, FLIGHT, CRUISE_SHIP' },
      { name: 'mbrTripHighlights', label: 'Key Highlights', type: 'textarea', required: false, placeholder: 'Landmarks visited, memorable sightings...' },
      { name: 'mbrTripDescription', label: 'Description & Memories', type: 'textarea', required: false, placeholder: 'Detailed stories, reflections, journal...' }
    ]
  },
  {
    id: 'mbrTopicHealth',
    name: 'mbrTopicHealth',
    endpoint: '/mbr-health',
    primaryKey: 'mbrHealthId',
    searchField: 'mbrHealthTitle',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrHealthTitle', label: 'Health Headline / Title', type: 'string', required: true, placeholder: 'e.g. Knee Replacement & Rehab' },
      { name: 'mbrHealthTypeCd', label: 'Health Type Code', type: 'string', required: true, placeholder: 'e.g. CONDITION, SURGERY_PROCEDURE, MILESTONE' },
      { name: 'mbrHealthStatusCd', label: 'Status Code', type: 'string', required: false, placeholder: 'e.g. RESOLVED, MANAGING, ONGOING' },
      { name: 'mbrHealthStartDate', label: 'Start / Diagnosis Date', type: 'date', required: false },
      { name: 'mbrHealthEndDate', label: 'End / Recovery Date', type: 'date', required: false },
      { name: 'mbrHealthYear', label: 'Year', type: 'number', required: false, placeholder: 'e.g. 1998' },
      { name: 'mbrHealthCurrentInd', label: 'Ongoing / Current Condition', type: 'boolean', required: true },
      { name: 'mbrHealthImpactTreatment', label: 'Treatments / Impact', type: 'textarea', required: false, placeholder: 'Key therapies, lifestyle habits, medications...' },
      { name: 'mbrHealthDescription', label: 'Description & Memories', type: 'textarea', required: false, placeholder: 'Personal reflections, recovery story, life lessons...' }
    ]
  },
  {
    id: 'mbrMedia',
    name: 'mbrMedia',
    endpoint: '/mbr-media',
    primaryKey: 'mbrMediaId',
    searchField: 'mbrMediaPath',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrMediaSubordinateId', label: 'Subordinate Entity ID (UUID)', type: 'uuid', required: false },
      { name: 'mbrMediaPath', label: 'Media Cloud Path / URL', type: 'string', required: true, placeholder: 'e.g. member/{mbrId}/profile/gallery/{file}' },
      { name: 'mbrMediaOriginalFilename', label: 'Original Filename', type: 'string', required: false },
      { name: 'mbrMediaMimeType', label: 'MIME Type', type: 'string', required: false, placeholder: 'image/jpeg' },
      { name: 'mbrMediaCategoryCd', label: 'Category Code', type: 'string', required: false, placeholder: 'Profile / Gallery' },
      { name: 'mbrMediaDescription', label: 'Description / Caption', type: 'textarea', required: false }
    ]
  },
  {
    id: 'mbrPreferences',
    name: 'mbrPreferences',
    endpoint: '/mbr-preferences',
    primaryKey: 'mbrPrefId',
    searchField: 'mbrPrefTheme',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'chWriterId', label: 'Story Craft Persona ID (UUID)', type: 'uuid', required: false },
      { name: 'mbrPrefTheme', label: 'UI Theme', type: 'string', required: false, placeholder: 'System / Light / Dark' },
      { name: 'mbrPrefNotificationsInd', label: 'Enable Notifications', type: 'boolean', required: true },
      { name: 'mbrPrefAutoSaveInd', label: 'Enable Auto Save', type: 'boolean', required: true },
      { name: 'mbrPrefConnReqNotifyInd', label: 'Connection Request Notifications', type: 'boolean', required: true },
      { name: 'mbrPrefStoryPubNotifyInd', label: 'Story Published Notifications', type: 'boolean', required: true },
      { name: 'mbrPrefJson', label: 'Custom Preferences (JSON)', type: 'textarea', required: false }
    ]
  },
  {
    id: 'mbrSettings',
    name: 'mbrSettings',
    endpoint: '/mbr-settings',
    primaryKey: 'mbrSettingsId',
    searchField: 'mbrId',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrSettingsAllowPublicFlag', label: 'Allow Public Access', type: 'boolean', required: true },
      { name: 'mbrSettingsShowBirthYr', label: 'Show Birth Year', type: 'boolean', required: true },
      { name: 'mbrSettingsShowGender', label: 'Show Gender', type: 'boolean', required: true },
      { name: 'mbrSettingsShowRelationship', label: 'Show Relationship', type: 'boolean', required: true },
      { name: 'mbrSettingsShowTown', label: 'Show Town / Residence', type: 'boolean', required: true },
      { name: 'mbrSettingsShowWorksAt', label: 'Show Works At', type: 'boolean', required: true },
      { name: 'mbrSettingsShowStudiedAt', label: 'Show Studied At', type: 'boolean', required: true },
      { name: 'mbrSettingsShowIntroduction', label: 'Show Introduction', type: 'boolean', required: true },
      { name: 'mbrSettingsShowPhotoGallery', label: 'Show Photo Gallery', type: 'boolean', required: true }
    ]
  },
  {
    id: 'mbrTopicResidence',
    name: 'mbrTopicResidence',
    endpoint: '/mbr-residences',
    primaryKey: 'mbrResidenceId',
    searchField: 'mbrResidenceCity',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrResidenceAddress', label: 'Address', type: 'string', required: false },
      { name: 'mbrResidenceCity', label: 'City', type: 'string', required: true },
      { name: 'mbrResidenceState', label: 'State', type: 'string', required: true },
      { name: 'mbrResidenceCountry', label: 'Country', type: 'string', required: true },
      { name: 'mbrResidenceStartDate', label: 'Start Date', type: 'date', required: true },
      { name: 'mbrResidenceEndDate', label: 'End Date', type: 'date', required: false },
      { name: 'mbrResidenceBornInd', label: 'Born In Town', type: 'boolean', required: true },
      { name: 'mbrResidenceCurrentInd', label: 'Current Residence', type: 'boolean', required: true },
      { name: 'mbrResidenceHomeTownInd', label: 'Home Town', type: 'boolean', required: true }
    ]
  },
  {
    id: 'mbrStat',
    name: 'mbrStat',
    endpoint: '/mbr-stats',
    primaryKey: 'statId',
    searchField: 'mbrId',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'statLastPublishedDt', label: 'Last Published Date / Time', type: 'date', required: false },
      { name: 'statStoriesPublishedCnt', label: 'Stories Published Count', type: 'number', required: true, placeholder: '0' },
      { name: 'statStoriesViewedCnt', label: 'Stories Viewed Count', type: 'number', required: true, placeholder: '0' },
      { name: 'statPhotoCnt', label: 'Photo Count', type: 'number', required: false, placeholder: '0' },
      { name: 'statPhotoStorageMbAmt', label: 'Photo Storage (MB)', type: 'number', required: false, placeholder: '0.00' },
      { name: 'statAudioCnt', label: 'Audio Count', type: 'number', required: false, placeholder: '0' },
      { name: 'statAudioStorageMbAmt', label: 'Audio Storage (MB)', type: 'number', required: false, placeholder: '0.00' }
    ]
  },
  {
    id: 'mbrStory',
    name: 'mbrStory',
    endpoint: '/mbr-stories',
    primaryKey: 'mbrStoryId',
    searchField: 'mbrStoryTitle',
    fields: [
      { name: 'mbrMbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrStoryTypeCd', label: 'Story Type Code', type: 'string', required: true },
      { name: 'mbrStoryPublishStatusCd', label: 'Publish Status Code', type: 'string', required: true },
      { name: 'mbrStoryTitle', label: 'Title', type: 'string', required: true },
      { name: 'mbrStoryTitleSub', label: 'Subtitle', type: 'string', required: false },
      { name: 'mbrStoryPinnedInd', label: 'Pinned', type: 'boolean', required: false },
      { name: 'mbrStoryContent', label: 'Content', type: 'textarea', required: false },
      { name: 'mbrStoryVersion', label: 'Version', type: 'number', required: true },
      { name: 'mbrStoryStartDate', label: 'Start Date', type: 'date', required: false },
      { name: 'mbrStoryEndDate', label: 'End Date', type: 'date', required: false },
      { name: 'mbrStoryPublishedDate', label: 'Published Date', type: 'date', required: false },
      { name: 'mbrStoryPrintDate', label: 'Print Date', type: 'date', required: false },
      { name: 'mbrStoryAiVoiceDate', label: 'AI Voice Date', type: 'date', required: false },
      { name: 'mbrStoryAiImageDate', label: 'AI Image Date', type: 'date', required: false },
      { name: 'mbrStoryThreadID', label: 'Story Thread ID', type: 'string', required: false },
      { name: 'mbrStoryTopicName', label: 'Story Topic Name', type: 'string', required: false, placeholder: 'e.g. Family, Education' },
      { name: 'mbrStoryLayoutCd', label: 'Layout Code', type: 'string', required: true, placeholder: 'default | news_header' },
      { name: 'mbrStoryHeaderPhotoUrl', label: 'Header Photo URL', type: 'string', required: false },
      { name: 'mbrStoryHeaderPhotoCaption', label: 'Header Photo Caption', type: 'string', required: false },
      { name: 'mbrStoryHeaderPhotoStyleCd', label: 'Header Photo Style Code', type: 'string', required: false, placeholder: 'banner | split' },
      { name: 'mbrStoryAiVoiceFlag', label: 'AI Voice Narration Flag', type: 'boolean', required: false },
      { name: 'topicId', label: 'Standard Topic ID (UUID)', type: 'uuid', required: false },
      { name: 'mbrCustomTopicId', label: 'Custom Topic ID (UUID)', type: 'uuid', required: false },
      { name: 'chIntentId', label: 'Chatbot Intent ID (UUID)', type: 'uuid', required: false },
      { name: 'mbrStoryOriginalId', label: 'Original Published Story ID (UUID)', type: 'uuid', required: false },
      { name: 'mbrStorySubordinateId', label: 'Subordinate Entity ID (UUID)', type: 'uuid', required: false }
    ]
  },
  {
    id: 'mbrStoryActivity',
    name: 'mbrStoryActivity',
    endpoint: '/mbr-story-activities',
    primaryKey: 'actId',
    searchField: 'actTypeCd',
    fields: [
      { name: 'mbrId', label: 'Story Owner Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrStoryId', label: 'Story ID (UUID)', type: 'uuid', required: true },
      { name: 'actTypeCd', label: 'Activity Type Code', type: 'string', required: true, placeholder: 'e.g. VIEW, LIKE, SHARE, PLAY' },
      { name: 'actMbrId', label: 'Actor Member ID (UUID)', type: 'uuid', required: false },
      { name: 'actDate', label: 'Activity Date / Time', type: 'date', required: false }
    ]
  },
  {
    id: 'mbrStoryBook',
    name: 'mbrStoryBook',
    endpoint: '/mbr-story-books',
    primaryKey: 'bookId',
    searchField: 'bookTitle',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'bookTitle', label: 'Book Title', type: 'string', required: true, placeholder: 'My Life Stories' },
      { name: 'bookSubtitle', label: 'Book Subtitle', type: 'string', required: false },
      { name: 'bookAuthorDisplayName', label: 'Author Display Name', type: 'string', required: false },
      { name: 'bookVolumeLabel', label: 'Volume Label', type: 'string', required: false, placeholder: 'Volume I' },
      { name: 'bookCoverLayoutCd', label: 'Cover Layout Code', type: 'string', required: true, placeholder: 'CLASSIC_FRAME | HERO_BLEED | PORTRAIT_MEDALLION | MINIMAL_LINEN' },
      { name: 'bookCoverThemeCd', label: 'Cover Theme Code', type: 'string', required: true, placeholder: 'AMBER | NAVY_GOLD | BURGUNDY | EMERALD | SLATE | MONOCHROME' },
      { name: 'bookCoverPhotoUrl', label: 'Cover Photo URL', type: 'string', required: false },
      { name: 'bookCoverPhotoCaption', label: 'Cover Photo Caption', type: 'string', required: false },
      { name: 'bookBackCoverBlurb', label: 'Back Cover Blurb', type: 'textarea', required: false },
      { name: 'bookSpineTitle', label: 'Spine Title', type: 'string', required: false },
      { name: 'bookTrimSizeCd', label: 'Trim Size Code', type: 'string', required: true, placeholder: 'TRADE_6X9 | ROYAL_614X921 | DIGEST_55X85 | EXEC_725X105 | LETTER_85X11 | A4' },
      { name: 'bookFontFamilyCd', label: 'Font Family Code', type: 'string', required: true, placeholder: 'times | helvetica | courier' },
      { name: 'bookFontSizePt', label: 'Font Size (pt)', type: 'number', required: true, placeholder: '11.0' },
      { name: 'bookIncludeToc', label: 'Include Table of Contents', type: 'boolean', required: true },
      { name: 'bookIncludePartDividers', label: 'Include Part Dividers', type: 'boolean', required: true },
      { name: 'bookIncludeDropCaps', label: 'Include Drop Caps', type: 'boolean', required: true },
      { name: 'bookIncludeStoryPhotos', label: 'Include Story Photos', type: 'boolean', required: true },
      { name: 'bookIncludeCopyrightPage', label: 'Include Copyright Page', type: 'boolean', required: true },
      { name: 'bookIncludeColophon', label: 'Include Colophon', type: 'boolean', required: true },
      { name: 'bookDedicationText', label: 'Dedication Text', type: 'textarea', required: false },
      { name: 'bookForewordTitle', label: 'Foreword Title', type: 'string', required: false },
      { name: 'bookForewordText', label: 'Foreword Text', type: 'textarea', required: false },
      { name: 'bookForewordAuthor', label: 'Foreword Author', type: 'string', required: false },
      { name: 'bookAfterwordTitle', label: 'Afterword Title', type: 'string', required: false },
      { name: 'bookAfterwordText', label: 'Afterword Text', type: 'textarea', required: false },
      { name: 'bookAcknowledgmentsText', label: 'Acknowledgments Text', type: 'textarea', required: false },
      { name: 'bookAboutAuthorText', label: 'About the Author Text', type: 'textarea', required: false },
      { name: 'bookAboutAuthorPhotoUrl', label: 'About Author Photo URL', type: 'string', required: false },
      { name: 'bookCopyrightYear', label: 'Copyright Year', type: 'number', required: false },
      { name: 'bookIsbn', label: 'ISBN / Edition ID', type: 'string', required: false },
      { name: 'bookStatusCd', label: 'Status Code', type: 'string', required: true, placeholder: 'DRAFT | READY | PUBLISHED' },
      { name: 'bookPrintDate', label: 'Print Date', type: 'date', required: false }
    ]
  },
  {
    id: 'mbrStoryBookItem',
    name: 'mbrStoryBookItem',
    endpoint: '/mbr-story-book-items',
    primaryKey: 'bookItemId',
    searchField: 'bookPartTitle',
    fields: [
      { name: 'bookId', label: 'Book ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrStoryId', label: 'Story ID (UUID)', type: 'uuid', required: true },
      { name: 'bookItemIncluded', label: 'Included in Book', type: 'boolean', required: true },
      { name: 'bookPartTitle', label: 'Part / Category Title', type: 'string', required: false },
      { name: 'bookPartSortOrder', label: 'Part Sort Order', type: 'number', required: true },
      { name: 'bookChapterSortOrder', label: 'Chapter Sort Order', type: 'number', required: true },
      { name: 'bookChapterTitleOverride', label: 'Chapter Title Override', type: 'string', required: false },
      { name: 'bookChapterSubtitle', label: 'Chapter Subtitle', type: 'string', required: false },
      { name: 'bookChapterIncludePhoto', label: 'Include Chapter Photo', type: 'boolean', required: true }
    ]
  },
  {
    id: 'mbrStoryBookOrder',
    name: 'mbrStoryBookOrder',
    endpoint: '/mbr-story-book-orders',
    primaryKey: 'orderId',
    searchField: 'recipientName',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'bookId', label: 'Book ID (UUID)', type: 'uuid', required: true },
      { name: 'luluPrintJobId', label: 'Lulu Print Job ID', type: 'string', required: false },
      { name: 'orderStatusCd', label: 'Status Code', type: 'string', required: true, placeholder: 'CREATED | IN_PRODUCTION | SHIPPED' },
      { name: 'podPackageId', label: 'POD Package SKU', type: 'string', required: true },
      { name: 'bindingTypeCd', label: 'Binding Type', type: 'string', required: true, placeholder: 'HARDCOVER | PAPERBACK' },
      { name: 'coverFinishCd', label: 'Cover Finish', type: 'string', required: true, placeholder: 'MATTE | GLOSS' },
      { name: 'paperTypeCd', label: 'Paper Type', type: 'string', required: true, placeholder: 'CREAM_60 | WHITE_80' },
      { name: 'quantity', label: 'Quantity', type: 'number', required: true },
      { name: 'pageCount', label: 'Page Count', type: 'number', required: true },
      { name: 'unitCost', label: 'Unit Cost (Lulu)', type: 'number', required: true },
      { name: 'shippingCost', label: 'Shipping Cost', type: 'number', required: true },
      { name: 'luluFulfillmentCost', label: 'Lulu Fulfillment Cost', type: 'number', required: false },
      { name: 'taxCost', label: 'Tax Cost', type: 'number', required: true },
      { name: 'luluTotalCost', label: 'Lulu Wholesale Total', type: 'number', required: false },
      { name: 'upsellAmount', label: 'Upsell Amount ($)', type: 'number', required: false },
      { name: 'totalCost', label: 'Member Total Cost', type: 'number', required: true },
      { name: 'currency', label: 'Currency', type: 'string', required: true, placeholder: 'USD' },
      { name: 'paymentStatusCd', label: 'Payment Status', type: 'string', required: false, placeholder: 'UNPAID | PENDING | PAID | FAILED | REFUNDED' },
      { name: 'stripeCheckoutSessionId', label: 'Stripe Session ID', type: 'string', required: false },
      { name: 'stripePaymentIntentId', label: 'Stripe Payment Intent', type: 'string', required: false },
      { name: 'paidAt', label: 'Paid At', type: 'string', required: false },
      { name: 'fulfillmentErrorMsg', label: 'Fulfillment Error', type: 'textarea', required: false },
      { name: 'shippingLevel', label: 'Shipping Level', type: 'string', required: true, placeholder: 'MAIL | GROUND | EXPEDITED' },
      { name: 'recipientName', label: 'Recipient Name', type: 'string', required: true },
      { name: 'street1', label: 'Street Line 1', type: 'string', required: true },
      { name: 'city', label: 'City', type: 'string', required: true },
      { name: 'stateCode', label: 'State Code', type: 'string', required: true },
      { name: 'postcode', label: 'Postal Code', type: 'string', required: true },
      { name: 'trackingNumber', label: 'Tracking Number', type: 'string', required: false },
      { name: 'trackingUrl', label: 'Tracking URL', type: 'string', required: false }
    ]
  },
  {
    id: 'mbrStoryStat',
    name: 'mbrStoryStat',
    endpoint: '/mbr-story-stats',
    primaryKey: 'mbrStoryStatId',
    searchField: 'mbrStoryId',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrStoryId', label: 'Story ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrStoryStatViewedCnt', label: 'Stories Viewed Count', type: 'number', required: true, placeholder: '0' },
      { name: 'mbrStoryStatCommentCnt', label: 'Stories Comment Count', type: 'number', required: true, placeholder: '0' },
      { name: 'mbrStoryStatLikedCnt', label: 'Stories Liked Count', type: 'number', required: true, placeholder: '0' }
    ]
  },
  {
    id: 'mbrStoryLikes',
    name: 'mbrStoryLikes',
    endpoint: '/mbr-story-likes',
    primaryKey: 'mbrStoryLikesId',
    searchField: 'mbrStoryLikesCd',
    fields: [
      { name: 'mbrStoryId', label: 'Story ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrStoryLikesCd', label: 'Reaction Code (Like, Love, Care, HaHa, Wow, Sad, Angry)', type: 'string', required: true, placeholder: 'e.g. Like, Love, Care, HaHa, Wow, Sad, Angry' },
      { name: 'mbrLikesMbrId', label: 'Liking Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrLikesMbrName', label: 'Liking Member Full Name', type: 'string', required: false, placeholder: 'e.g. Eleanor Vance' }
    ]
  },
  {
    id: 'mbrStoryRead',
    name: 'mbrStoryRead',
    endpoint: '/mbr-story-reads',
    primaryKey: 'mbrStoryReadId',
    searchField: 'mbrStoryId',
    fields: [
      { name: 'mbrStoryId', label: 'Story ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrId', label: 'Reader Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrStoryReadDt', label: 'First Read Date / Time', type: 'date', required: false },
      { name: 'mbrStoryReadLastDt', label: 'Last Read Date / Time', type: 'date', required: false },
      { name: 'mbrStoryReadCount', label: 'Read Count', type: 'number', required: true, placeholder: '1' }
    ]
  },
  {
    id: 'mbrStorySparkEmailLog',
    name: 'mbrStorySparkEmailLog',
    endpoint: '/mbr-story-spark-email-logs',
    primaryKey: 'sparkEmailLogId',
    searchField: 'recipientEmail',
    fields: [
      { name: 'batchRunId', label: 'Batch Run ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'recipientEmail', label: 'Recipient Email', type: 'string', required: true },
      { name: 'sparkIdsJson', label: 'Spark IDs JSON', type: 'textarea', required: true },
      { name: 'statusCd', label: 'Status (SENT/FAILED/SKIPPED)', type: 'string', required: true, placeholder: 'SENT' },
      { name: 'errorDetail', label: 'Error Detail', type: 'textarea', required: false }
    ]
  },
  {
    id: 'giftPurchase',
    name: 'giftPurchase',
    endpoint: '/gift-purchases',
    primaryKey: 'giftPurchaseId',
    searchField: 'recipientEmail',
    fields: [
      { name: 'buyerMbrId', label: 'Buyer Member ID (UUID)', type: 'uuid', required: true },
      { name: 'buyerName', label: 'Buyer Name', type: 'string', required: true },
      { name: 'buyerEmail', label: 'Buyer Email (CC)', type: 'string', required: true },
      { name: 'recipientName', label: 'Recipient Name', type: 'string', required: true },
      { name: 'recipientEmail', label: 'Recipient Email', type: 'string', required: true },
      { name: 'amountUsd', label: 'Amount (USD)', type: 'number', required: true },
      { name: 'storyCredits', label: 'Story Credits', type: 'number', required: true },
      { name: 'bookOrderCredits', label: 'Book Order Credits', type: 'number', required: true },
      { name: 'promoCode', label: 'Promo Code', type: 'string', required: false },
      { name: 'paymentStatusCd', label: 'Payment Status', type: 'string', required: true }
    ]
  },
  {
    id: 'mbrStoryComments',
    name: 'mbrStoryComments',
    endpoint: '/mbr-story-comments',
    primaryKey: 'mbrCommentsId',
    searchField: 'mbrCommentsContent',
    fields: [
      { name: 'mbrStoryId', label: 'Story ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrCommentsMbrId', label: 'Member ID (UUID)', type: 'uuid', required: false, placeholder: 'Author mbrId' },
      { name: 'mbrCommentsMbrName', label: 'Member Name', type: 'string', required: false, placeholder: 'e.g. Eleanor Vance' },
      { name: 'mbrCommentsContent', label: 'Comment Content', type: 'textarea', required: true, placeholder: 'Enter story comment or reply...' },
      { name: 'mbrCommentsParentId', label: 'Parent Comment ID (UUID if reply)', type: 'uuid', required: false, placeholder: 'Optional parent mbrCommentsId' },
      { name: 'mbrCommentsPostDt', label: 'Post Date / Time', type: 'date', required: false }
    ]
  },


  {
    id: 'mbrAiUsageLog',
    name: 'mbrAiUsageLog',
    endpoint: '/mbrAiUsageLogs',
    primaryKey: 'mbrAiUsageLogId',
    searchField: 'sessionId',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'userId', label: 'User ID (UUID)', type: 'uuid', required: false },
      { name: 'sessionId', label: 'Session ID', type: 'string', required: true, placeholder: 'e.g. sess_abc123' },
      { name: 'sessionDate', label: 'Session Date', type: 'date', required: true },
      { name: 'requestCount', label: 'Request Count', type: 'number', required: true, placeholder: '1' },
      { name: 'promptTokens', label: 'Prompt Tokens', type: 'number', required: true, placeholder: '0' },
      { name: 'completionTokens', label: 'Completion Tokens', type: 'number', required: true, placeholder: '0' },
      { name: 'totalTokens', label: 'Total Tokens', type: 'number', required: true, placeholder: '0' },
      { name: 'estimatedCostUsd', label: 'Estimated Cost ($)', type: 'number', required: true, placeholder: '0.000000' },
      { name: 'totalLatencyMs', label: 'Total Latency (ms)', type: 'number', required: true, placeholder: '0' },
      { name: 'successCount', label: 'Success Count', type: 'number', required: true, placeholder: '1' },
      { name: 'errorCount', label: 'Error Count', type: 'number', required: true, placeholder: '0' },
      { name: 'lastLatencyMs', label: 'Last Latency (ms)', type: 'number', required: false },
      { name: 'lastModelName', label: 'Last Model Name', type: 'string', required: false, placeholder: 'e.g. gemini-2.5-flash' },
      { name: 'lastStatusCode', label: 'Last Status Code', type: 'number', required: false, placeholder: '200' },
      { name: 'lastErrorMessage', label: 'Last Error Message', type: 'textarea', required: false },
      { name: 'ipAddress', label: 'IP Address', type: 'string', required: false },
      { name: 'userAgent', label: 'User Agent', type: 'string', required: false }
    ]
  },
  {
    id: 'mbrPersonalTrivia',
    name: 'mbrPersonalTrivia',
    endpoint: '/mbrPersonalTrivias',
    primaryKey: 'mbrTriviaId',
    searchField: 'headline',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'anchorTopic', label: 'Anchor Topic', type: 'string', required: true, placeholder: 'EDUCATION / RESIDENCE / EMPLOYMENT / ACHIEVEMENT / ERA' },
      { name: 'anchorReference', label: 'Anchor Reference', type: 'string', required: false, placeholder: 'e.g. Stanford University (1988)' },
      { name: 'headline', label: 'Headline', type: 'string', required: true, placeholder: 'Catchy headline' },
      { name: 'storyContent', label: 'Story Content', type: 'textarea', required: true },
      { name: 'promptSuggestion', label: 'Writing Prompt Suggestion', type: 'textarea', required: false },
      { name: 'chWriterId', label: 'Writer / Persona ID (UUID)', type: 'uuid', required: false },
      { name: 'isFavorite', label: 'Is Favorite', type: 'boolean', required: false }
    ]
  },
  {
    id: 'mbrTopicGroupPrivs',
    name: 'mbrTopicGroupPrivs',
    endpoint: '/mbr-topic-group-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'topicId', label: 'Topic ID (UUID)', type: 'uuid', required: true },
      { name: 'grpId', label: 'Group ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE' }
    ]
  },
  {
    id: 'mbrStoryGroupPrivs',
    name: 'mbrStoryGroupPrivs',
    endpoint: '/mbr-story-group-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'mbrStoryId', label: 'Story ID (UUID)', type: 'uuid', required: true },
      { name: 'grpId', label: 'Group ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE' }
    ]
  },
  {
    id: 'mbrStoryConnectionPrivs',
    name: 'mbrStoryConnectionPrivs',
    endpoint: '/mbr-story-connection-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrStoryId', label: 'Story ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrConnectionMbrId', label: 'Connection Member ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE' }
    ]
  },
  {
    id: 'mbrTopicAchievementsConnectionPrivs',
    name: 'mbrTopicAchievementsConnectionPrivs',
    endpoint: '/mbr-topic-achievements-connection-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrAchievementId', label: 'Achievement ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrConnectionMbrId', label: 'Connection Member ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE' }
    ]
  },
  {
    id: 'mbrTopicActivityConnectionPrivs',
    name: 'mbrTopicActivityConnectionPrivs',
    endpoint: '/mbr-topic-activity-connection-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrActivityId', label: 'Activity ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrConnectionMbrId', label: 'Connection Member ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE' }
    ]
  },
  {
    id: 'mbrTopicEducationConnectionPrivs',
    name: 'mbrTopicEducationConnectionPrivs',
    endpoint: '/mbr-topic-education-connection-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrEducationId', label: 'Education ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrConnectionMbrId', label: 'Connection Member ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE' }
    ]
  },
  {
    id: 'mbrTopicEmploymentConnectionPrivs',
    name: 'mbrTopicEmploymentConnectionPrivs',
    endpoint: '/mbr-topic-employment-connection-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrEmploymentId', label: 'Employment ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrConnectionMbrId', label: 'Connection Member ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE' }
    ]
  },
  {
    id: 'mbrTopicFamilyConnectionPrivs',
    name: 'mbrTopicFamilyConnectionPrivs',
    endpoint: '/mbr-topic-family-connection-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrFamilyId', label: 'Family ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrConnectionMbrId', label: 'Connection Member ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE' }
    ]
  },
  {
    id: 'mbrTopicHealthConnectionPrivs',
    name: 'mbrTopicHealthConnectionPrivs',
    endpoint: '/mbr-topic-health-connection-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrHealthId', label: 'Health ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrConnectionMbrId', label: 'Connection Member ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE' }
    ]
  },
  {
    id: 'mbrTopicRelationshipsConnectionPrivs',
    name: 'mbrTopicRelationshipsConnectionPrivs',
    endpoint: '/mbr-topic-relationships-connection-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrRelationshipId', label: 'Relationship ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrConnectionMbrId', label: 'Connection Member ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE' }
    ]
  },
  {
    id: 'mbrTopicResidenceConnectionPrivs',
    name: 'mbrTopicResidenceConnectionPrivs',
    endpoint: '/mbr-topic-residence-connection-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrResidenceId', label: 'Residence ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrConnectionMbrId', label: 'Connection Member ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE' }
    ]
  },
  {
    id: 'mbrTopicSpecialEventsConnectionPrivs',
    name: 'mbrTopicSpecialEventsConnectionPrivs',
    endpoint: '/mbr-topic-special-events-connection-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrSpecialEventId', label: 'Special Event ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrConnectionMbrId', label: 'Connection Member ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE' }
    ]
  },
  {
    id: 'mbrTopicTripsConnectionPrivs',
    name: 'mbrTopicTripsConnectionPrivs',
    endpoint: '/mbr-topic-trips-connection-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrTripId', label: 'Trip ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrConnectionMbrId', label: 'Connection Member ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE' }
    ]
  },
  {
    id: 'mbrTopicConnectionPrivs',
    name: 'mbrTopicConnectionPrivs',
    endpoint: '/mbr-topic-connection-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'topicId', label: 'Topic ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrConnectionMbrId', label: 'Connection Member ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE' }
    ]
  },

  {
    id: 'mbrProfileGroupPrivs',
    name: 'mbrProfileGroupPrivs',
    endpoint: '/mbr-profile-group-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'grpId', label: 'Group ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE' }
    ]
  },

  {
    id: 'mbrAlbum',
    name: 'mbrAlbum',
    endpoint: '/mbr-albums',
    primaryKey: 'albumId',
    searchField: 'albumName',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'albumName', label: 'Album Name', type: 'string', required: true },
      { name: 'albumDateLabel', label: 'Date Label / Era', type: 'string', required: false, placeholder: 'e.g. 1961 - 1978' },
      { name: 'albumDesc', label: 'Description', type: 'textarea', required: false },
      { name: 'albumCoverMediaId', label: 'Cover Media ID (UUID)', type: 'uuid', required: false },
      { name: 'albumCoverPhotoUrl', label: 'Cover Photo URL', type: 'string', required: false },
      { name: 'albumSortOrder', label: 'Sort Order', type: 'number', required: false }
    ]
  },
  {
    id: 'mbrAlbumPhoto',
    name: 'mbrAlbumPhoto',
    endpoint: '/mbr-albums',
    primaryKey: 'albumPhotoId',
    searchField: 'photoTitle',
    fields: [
      { name: 'albumId', label: 'Album ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrMediaId', label: 'Media ID (UUID)', type: 'uuid', required: true },
      { name: 'photoTitle', label: 'Photo Title', type: 'string', required: false },
      { name: 'photoCaption', label: 'Caption / Story', type: 'textarea', required: false },
      { name: 'photoDate', label: 'Photo Date', type: 'string', required: false },
      { name: 'photoLocation', label: 'Photo Location', type: 'string', required: false },
      { name: 'photoSortOrder', label: 'Sort Order', type: 'number', required: false },
      { name: 'isCover', label: 'Is Album Cover', type: 'boolean', required: false }
    ]
  },
  {
    id: 'mbrAlbumGroupPrivs',
    name: 'mbrAlbumGroupPrivs',
    endpoint: '/mbr-album-group-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'albumId', label: 'Album ID (UUID)', type: 'uuid', required: true },
      { name: 'grpId', label: 'Group ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE / NONE' }
    ]
  },
  {
    id: 'mbrAlbumConnectionPrivs',
    name: 'mbrAlbumConnectionPrivs',
    endpoint: '/mbr-album-connection-privs',
    primaryKey: 'privId',
    searchField: 'privValueCd',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'albumId', label: 'Album ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrConnectionMbrId', label: 'Connection Member ID (UUID)', type: 'uuid', required: true },
      { name: 'privValueCd', label: 'Privilege Value Code', type: 'string', required: true, placeholder: 'READ / WRITE / HIDE / NONE' }
    ]
  },
  {
    id: 'mbrVoiceProfile',
    name: 'mbrVoiceProfile',
    endpoint: '/mbr-voice-profiles',
    primaryKey: 'mbrVoiceProfileId',
    searchField: 'voiceName',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'voiceName', label: 'Voice Display Name', type: 'string', required: true, placeholder: 'My Personal Voice' },
      { name: 'voiceStatusCd', label: 'Voice Status Code', type: 'string', required: true, placeholder: 'READY' },
      { name: 'sampleMediaId', label: 'Sample Media ID (UUID)', type: 'uuid', required: false },
      { name: 'sampleAudioPath', label: 'Sample Audio GCS Path / URL', type: 'string', required: true },
      { name: 'sampleDurationSec', label: 'Sample Duration (Sec)', type: 'number', required: true },
      { name: 'scriptId', label: 'Calibration Script ID', type: 'string', required: true, placeholder: 'SCRIPT_MEMOIR_01' },
      { name: 'scriptText', label: 'Calibration Script Text', type: 'textarea', required: true },
      { name: 'consentConfirmed', label: 'Consent Confirmed', type: 'boolean', required: true },
      { name: 'vertexVoiceCloningKey', label: 'Vertex Voice Cloning Key', type: 'textarea', required: false },
      { name: 'isActive', label: 'Is Active', type: 'boolean', required: true }
    ]
  },
  {
    id: 'mbrSessionReplay',
    name: 'mbrSessionReplay',
    endpoint: '/api/v1/admin/session-replays',
    primaryKey: 'sessionReplayId',
    searchField: 'sessionGuid',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'sessionGuid', label: 'Session GUID', type: 'string', required: true },
      { name: 'statusCd', label: 'Status Code', type: 'string', required: true, placeholder: 'RECORDING / COMPLETED / ERROR' },
      { name: 'durationSec', label: 'Duration (Sec)', type: 'number', required: true },
      { name: 'eventCount', label: 'Event Count', type: 'number', required: true },
      { name: 'errorCount', label: 'Error Count', type: 'number', required: true },
      { name: 'deviceTypeCd', label: 'Device Type', type: 'string', required: false },
      { name: 'browserName', label: 'Browser Name', type: 'string', required: false },
      { name: 'osName', label: 'Operating System', type: 'string', required: false },
      { name: 'viewportWidth', label: 'Viewport Width', type: 'number', required: false },
      { name: 'viewportHeight', label: 'Viewport Height', type: 'number', required: false },
      { name: 'initialUrl', label: 'Initial Route URL', type: 'string', required: false },
      { name: 'gcsPrefix', label: 'GCS Storage Prefix', type: 'string', required: true }
    ]
  },
  {
    id: 'sysConfig',
    name: 'sysConfig',
    endpoint: '/sys-configs',
    primaryKey: 'configId',
    searchField: 'configTag',
    fields: [
      { name: 'configTag', label: 'Config Tag / Key', type: 'string', required: true, placeholder: 'e.g. FEATURE_MEMBER_REGISTRATION' },
      { name: 'configValue', label: 'Config Value', type: 'string', required: true, placeholder: 'e.g. true or 20 or https://...' },
      { name: 'configType', label: 'Config Type', type: 'string', required: true, placeholder: 'STRING, BOOLEAN, NUMBER, JSON' },
      { name: 'configGroup', label: 'Config Group', type: 'string', required: true, placeholder: 'FEATURES, LIMITS, SYSTEM, UI' },
      { name: 'configDesc', label: 'Description', type: 'string', required: false, placeholder: 'Purpose of this configuration' },
      { name: 'configUpdatedBy', label: 'Updated By', type: 'string', required: false, placeholder: 'Admin / System' }
    ]
  },
  {
    id: 'sysGuideSection',
    name: 'sysGuideSection',
    endpoint: '/sys-guide',
    primaryKey: 'guideSectionId',
    searchField: 'guideTitle',
    fields: [
      { name: 'guideSlug', label: 'Slug', type: 'string', required: true },
      { name: 'guideCategoryCd', label: 'Category', type: 'string', required: true },
      { name: 'guideChapterNum', label: 'Chapter #', type: 'number', required: true },
      { name: 'guideChapterTitle', label: 'Chapter Title', type: 'string', required: true },
      { name: 'guideTitle', label: 'Section Title', type: 'string', required: true },
      { name: 'guideSummary', label: 'Summary', type: 'string', required: false },
      { name: 'guideContentMd', label: 'Markdown Body', type: 'textarea', required: true },
      { name: 'guideTags', label: 'Tags', type: 'string', required: false },
      { name: 'guideAudience', label: 'Audience', type: 'string', required: true },
      { name: 'guideSourcePath', label: 'Source Path', type: 'string', required: false },
      { name: 'guideDisplayOrder', label: 'Order', type: 'number', required: false },
      { name: 'guideActiveInd', label: 'Active', type: 'boolean', required: false },
      { name: 'guideUpdatedBy', label: 'Updated By', type: 'string', required: false }
    ]
  },
  {
    id: 'topic',
    name: 'topic',
    endpoint: '/topics',
    primaryKey: 'topicId',
    searchField: 'topicName',
    fields: [
      { name: 'topicName', label: 'Topic Name', type: 'string', required: true, placeholder: 'e.g. topicFamily' },
      { name: 'topicFullName', label: 'Topic Full Name', type: 'string', required: false, placeholder: 'e.g. Family & Heritage Stories' },
      { name: 'topicComponent', label: 'Topic Component', type: 'string', required: false, placeholder: 'e.g. sbMbrStryFamly' },
      { name: 'topicCategoryCd', label: 'Topic Category Code', type: 'string', required: false, placeholder: 'e.g. STANDARD, CUSTOM' },
      { name: 'topicSortOrder', label: 'Topic Sort Order', type: 'number', required: false, placeholder: 'e.g. 10' },
      { name: 'chIntentId', label: 'Chatbot Intent ID (UUID)', type: 'uuid', required: false, placeholder: 'Intent UUID (optional)' }
    ]
  },
  {
    id: 'topicSpark',
    name: 'topicSpark',
    endpoint: '/topic-sparks',
    primaryKey: 'sparkId',
    searchField: 'sparkQuestion',
    fields: [
      { name: 'topicId', label: 'Topic ID (UUID)', type: 'uuid', required: true, placeholder: 'Topic UUID' },
      { name: 'sparkTitle', label: 'Spark Title', type: 'string', required: false, placeholder: 'e.g. Sunday Mornings at Grandma\'s' },
      { name: 'sparkQuestion', label: 'Spark Question', type: 'string', required: true, placeholder: 'e.g. What was your favorite childhood memory?' }
    ]
  },
  {
    id: 'mbrMessage',
    name: 'mbrMessage',
    endpoint: '/mbr-messages',
    primaryKey: 'mbrMessageId',
    searchField: 'messageSubject',
    fields: [
      { name: 'senderMbrId', label: 'Sender Member ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrMessageThreadId', label: 'Thread ID (UUID)', type: 'uuid', required: false },
      { name: 'messageSubject', label: 'Subject', type: 'string', required: true },
      { name: 'messageBody', label: 'Body', type: 'textarea', required: true },
      { name: 'senderStarredFlag', label: 'Sender Starred', type: 'boolean', required: false },
      { name: 'senderDeletedFlag', label: 'Sender Deleted', type: 'boolean', required: false }
    ]
  },
  {
    id: 'mbrMessageRecipient',
    name: 'mbrMessageRecipient',
    endpoint: '/mbr-messages/recipients/all',
    primaryKey: 'mbrMessageRecipientId',
    searchField: 'recipientTypeCd',
    fields: [
      { name: 'mbrMessageId', label: 'Message ID (UUID)', type: 'uuid', required: true },
      { name: 'recipientMbrId', label: 'Recipient Member ID (UUID)', type: 'uuid', required: true },
      { name: 'recipientTypeCd', label: 'Type (TO/CC)', type: 'string', required: true },
      { name: 'isReadFlag', label: 'Read', type: 'boolean', required: true },
      { name: 'isStarredFlag', label: 'Starred', type: 'boolean', required: true },
      { name: 'isArchivedFlag', label: 'Archived', type: 'boolean', required: true },
      { name: 'isDeletedFlag', label: 'Deleted', type: 'boolean', required: true }
    ]
  },
  {
    id: 'mbrNotification',
    name: 'mbrNotification',
    endpoint: '/mbr-notifications',
    primaryKey: 'mbrNotifId',
    searchField: 'mbrNotifTitle',
    fields: [
      { name: 'mbrId', label: 'Recipient Member ID (UUID)', type: 'uuid', required: true },
      { name: 'actorMbrId', label: 'Actor Member ID (UUID)', type: 'uuid', required: false },
      { name: 'mbrNotifTypeCd', label: 'Type Code', type: 'string', required: true, placeholder: 'CONN_REQUEST | CONN_ACCEPTED | STORY_PUBLISHED | STORY_LIKE | STORY_COMMENT | SUPPORT_REPLY | SYSTEM_ANNOUNCEMENT' },
      { name: 'mbrNotifTitle', label: 'Title / Actor', type: 'string', required: true },
      { name: 'mbrNotifBody', label: 'Message Body', type: 'textarea', required: true },
      { name: 'mbrNotifEntityType', label: 'Entity Type', type: 'string', required: false },
      { name: 'mbrNotifEntityId', label: 'Entity ID (UUID)', type: 'uuid', required: false },
      { name: 'mbrNotifTargetTab', label: 'Target Tab', type: 'string', required: false },
      { name: 'mbrNotifGroupKey', label: 'Group Key', type: 'string', required: false },
      { name: 'mbrNotifReadInd', label: 'Read', type: 'boolean', required: true },
      { name: 'mbrNotifDismissedInd', label: 'Dismissed', type: 'boolean', required: true }
    ]
  },
  {
    id: 'helpFaq',
    name: 'helpFaq',
    endpoint: '/help-faqs',
    primaryKey: 'faqId',
    searchField: 'faqQuestion',
    fields: [
      { name: 'faqCategoryCd', label: 'Category Code', type: 'string', required: true, placeholder: 'getting-started | stories-authoring | books-audio | connections-messaging | account-credits | privacy-security | general' },
      { name: 'faqQuestion', label: 'Question', type: 'string', required: true },
      { name: 'faqSummary', label: 'Summary', type: 'string', required: false },
      { name: 'faqAnswer', label: 'Answer', type: 'textarea', required: true },
      { name: 'faqStepsJson', label: 'Steps (JSON Array)', type: 'textarea', required: false },
      { name: 'faqTip', label: 'Pro Tip', type: 'textarea', required: false },
      { name: 'faqTags', label: 'Tags', type: 'string', required: false },
      { name: 'faqSortOrder', label: 'Sort Order', type: 'number', required: false },
      { name: 'faqActiveInd', label: 'Active', type: 'boolean', required: true }
    ]
  },
  {
    id: 'helpChatFeedback',
    name: 'helpChatFeedback',
    endpoint: '/help-chat-feedback',
    primaryKey: 'feedbackId',
    searchField: 'userQuestion',
    fields: [
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: false },
      { name: 'sessionId', label: 'Session ID', type: 'string', required: true },
      { name: 'userQuestion', label: 'User Question', type: 'textarea', required: true },
      { name: 'botAnswer', label: 'Bot Answer', type: 'textarea', required: true },
      { name: 'ratingCd', label: 'Rating (UP | DOWN)', type: 'string', required: true },
      { name: 'reasonCd', label: 'Reason Code', type: 'string', required: false },
      { name: 'feedbackComment', label: 'Member Comment', type: 'textarea', required: false },
      { name: 'resolvedInd', label: 'Resolved', type: 'boolean', required: true },
      { name: 'adminNotes', label: 'Admin Notes', type: 'textarea', required: false }
    ]
  },
  {
    id: 'admRegressionRun',
    name: 'admRegressionRun',
    endpoint: '/adm-regression-runs',
    primaryKey: 'runId',
    searchField: 'scopeLabel',
    fields: [
      { name: 'envCd', label: 'Environment', type: 'string', required: true },
      { name: 'triggeredByName', label: 'Triggered By', type: 'string', required: false },
      { name: 'scopeLabel', label: 'Scope Label', type: 'string', required: true },
      { name: 'statusCd', label: 'Status', type: 'string', required: true },
      { name: 'totalCount', label: 'Total Tests', type: 'number', required: false },
      { name: 'passedCount', label: 'Passed', type: 'number', required: false },
      { name: 'failedCount', label: 'Failed', type: 'number', required: false },
      { name: 'durationMs', label: 'Duration (ms)', type: 'number', required: false }
    ]
  },
  {
    id: 'admRegressionResult',
    name: 'admRegressionResult',
    endpoint: '/adm-regression-results',
    primaryKey: 'resultId',
    searchField: 'testId',
    fields: [
      { name: 'runId', label: 'Run ID (UUID)', type: 'uuid', required: true },
      { name: 'suiteKey', label: 'Suite Key', type: 'string', required: true },
      { name: 'testId', label: 'Test ID', type: 'string', required: true },
      { name: 'testName', label: 'Test Name', type: 'string', required: true },
      { name: 'tierCd', label: 'Tier (API | E2E)', type: 'string', required: true },
      { name: 'statusCd', label: 'Status', type: 'string', required: true },
      { name: 'durationMs', label: 'Duration (ms)', type: 'number', required: false },
      { name: 'errorMessage', label: 'Error Message', type: 'textarea', required: false }
    ]
  },
  {
    id: 'panel',
    name: 'panel',
    endpoint: '/panels',
    primaryKey: 'panelId',
    searchField: 'panelKey',
    fields: [
      { name: 'panelKey', label: 'Panel Key', type: 'string', required: true, placeholder: 'HOME_WELCOME_TIP' },
      { name: 'panelLocationCd', label: 'Location Code', type: 'string', required: true, placeholder: 'GLOBAL_TOP | PUBLIC_HERO | MBR_HOME_TOP | MBR_AUTHOR_TOP' },
      { name: 'panelStyleCd', label: 'Style Code', type: 'string', required: true, placeholder: 'INFO | SUCCESS | WARNING | PROMO | ANNOUNCEMENT' },
      { name: 'panelTitle', label: 'Title', type: 'string', required: false, placeholder: 'Optional bold heading' },
      { name: 'panelBodyText', label: 'Body Text', type: 'textarea', required: true, placeholder: 'Message text displayed inside the panel' },
      { name: 'panelCtaLabel', label: 'CTA Label', type: 'string', required: false, placeholder: 'Learn More' },
      { name: 'panelCtaTarget', label: 'CTA Target (Tab or URL)', type: 'string', required: false, placeholder: 'mbrAccountPage or https://...' },
      { name: 'panelActiveFlag', label: 'Active', type: 'boolean', required: true },
      { name: 'panelDismissibleFlag', label: 'Dismissible', type: 'boolean', required: true },
      { name: 'panelAudienceCd', label: 'Audience Code', type: 'string', required: true, placeholder: 'ALL | MEMBERS | PUBLIC | ADMINS' },
      { name: 'panelDisplayOrder', label: 'Display Order', type: 'number', required: true, placeholder: '100' },
      { name: 'panelStartAt', label: 'Start At (ISO)', type: 'string', required: false },
      { name: 'panelEndAt', label: 'End At (ISO)', type: 'string', required: false }
    ]
  },
  {
    id: 'uiSoundEvent',
    name: 'uiSoundEvent',
    endpoint: '/ui-sound-events',
    primaryKey: 'uiSoundEventId',
    searchField: 'eventLabel',
    fields: [
      { name: 'eventCd', label: 'Event Code', type: 'string', required: true, placeholder: 'STORY_PUBLISH' },
      { name: 'eventLabel', label: 'Event Label', type: 'string', required: true, placeholder: 'Story Published' },
      { name: 'eventCategoryCd', label: 'Category Code', type: 'string', required: true, placeholder: 'STORY | AUDIO | PRINT | BILLING | SOCIAL | SYSTEM' },
      { name: 'soundPresetCd', label: 'Sound Preset Code', type: 'string', required: true, placeholder: 'WARM_CHIME | SOFT_POP | TRIUMPH_CHORD | NONE' },
      { name: 'volumeAmt', label: 'Volume (0.0 - 1.0)', type: 'number', required: true, placeholder: '0.15' },
      { name: 'isEnabled', label: 'Enabled', type: 'boolean', required: true },
      { name: 'eventDesc', label: 'Description', type: 'textarea', required: false }
    ]
  },
  {
    id: 'user',
    name: 'user',
    endpoint: '/users',
    primaryKey: 'user_id',
    searchField: 'email',
    fields: [
      { name: 'email', label: 'Email', type: 'string', required: true, placeholder: 'e.g. john@example.com' },
      { name: 'user_typeCd', label: 'User Type', type: 'string', required: true, placeholder: 'e.g. MBR' },
      { name: 'password_hash', label: 'Password Hash', type: 'string', required: false, placeholder: 'e.g. salt:hash or hashed string' },
      { name: 'is_active', label: 'Active Status', type: 'boolean', required: true },
      { name: 'email_verified', label: 'Email Verified', type: 'boolean', required: false },
      { name: 'mfa_enabled', label: 'MFA Enabled', type: 'boolean', required: false },
      { name: 'mfa_method_cd', label: 'MFA Method', type: 'string', required: false, placeholder: 'EMAIL' }
    ]
  },
  {
    id: 'userTrustedDevice',
    name: 'userTrustedDevice',
    endpoint: '/auth/admin/trusted-devices',
    primaryKey: 'trustedDeviceId',
    searchField: 'deviceLabel',
    fields: [
      { name: 'user_id', label: 'User ID (UUID)', type: 'uuid', required: true },
      { name: 'deviceLabel', label: 'Device Label', type: 'string', required: true },
      { name: 'ipAddress', label: 'IP Address', type: 'string', required: false },
      { name: 'lastUsedAt', label: 'Last Used At', type: 'string', required: false },
      { name: 'expiresAt', label: 'Expires At', type: 'string', required: true },
      { name: 'revokedAt', label: 'Revoked At', type: 'string', required: false }
    ]
  },
  {
    id: 'userVerificationCode',
    name: 'userVerificationCode',
    endpoint: '/auth/admin/verification-codes',
    primaryKey: 'verificationCodeId',
    searchField: 'targetEmail',
    fields: [
      { name: 'user_id', label: 'User ID (UUID)', type: 'uuid', required: true },
      { name: 'purposeCd', label: 'Purpose Code', type: 'string', required: true },
      { name: 'targetEmail', label: 'Target Email', type: 'string', required: true },
      { name: 'attemptCount', label: 'Attempts', type: 'number', required: false },
      { name: 'maxAttempts', label: 'Max Attempts', type: 'number', required: false },
      { name: 'expiresAt', label: 'Expires At', type: 'string', required: true },
      { name: 'consumedAt', label: 'Consumed At', type: 'string', required: false }
    ]
  },
  {
    id: 'supportTicket',
    name: 'supportTicket',
    endpoint: '/support-tickets/admin/raw/tickets',
    primaryKey: 'supportTicketId',
    searchField: 'subject',
    fields: [
      { name: 'ticketNumber', label: 'Ticket #', type: 'number', required: false },
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'categoryCd', label: 'Category Code', type: 'string', required: true },
      { name: 'statusCd', label: 'Status Code', type: 'string', required: true },
      { name: 'priorityCd', label: 'Priority Code', type: 'string', required: true },
      { name: 'subject', label: 'Subject', type: 'string', required: true },
      { name: 'description', label: 'Description', type: 'textarea', required: true },
      { name: 'assignedAdmId', label: 'Assigned Admin ID (UUID)', type: 'uuid', required: false },
      { name: 'mbrMessageThreadId', label: 'Mail Thread ID (UUID)', type: 'uuid', required: false },
      { name: 'firstRespondedAt', label: 'First Responded At', type: 'string', required: false },
      { name: 'resolvedAt', label: 'Resolved At', type: 'string', required: false }
    ]
  },
  {
    id: 'supportTicketMessage',
    name: 'supportTicketMessage',
    endpoint: '/support-tickets/admin/raw/messages',
    primaryKey: 'supportTicketMessageId',
    searchField: 'messageBody',
    fields: [
      { name: 'supportTicketId', label: 'Ticket ID (UUID)', type: 'uuid', required: true },
      { name: 'authorType', label: 'Author Type', type: 'string', required: true },
      { name: 'authorMbrId', label: 'Author Member ID (UUID)', type: 'uuid', required: false },
      { name: 'authorAdmId', label: 'Author Admin ID (UUID)', type: 'uuid', required: false },
      { name: 'messageBody', label: 'Message Body', type: 'textarea', required: true },
      { name: 'isInternalNote', label: 'Internal Note', type: 'boolean', required: false },
      { name: 'mbrMessageId', label: 'Linked Mail Message ID (UUID)', type: 'uuid', required: false }
    ]
  },
  {
    id: 'supportTicketAttachment',
    name: 'supportTicketAttachment',
    endpoint: '/support-tickets/admin/raw/attachments',
    primaryKey: 'supportTicketAttachmentId',
    searchField: 'fileName',
    fields: [
      { name: 'supportTicketId', label: 'Ticket ID (UUID)', type: 'uuid', required: true },
      { name: 'supportTicketMessageId', label: 'Message ID (UUID)', type: 'uuid', required: false },
      { name: 'fileName', label: 'File Name', type: 'string', required: true },
      { name: 'contentType', label: 'Content Type', type: 'string', required: true },
      { name: 'fileSizeBytes', label: 'File Size (Bytes)', type: 'number', required: true },
      { name: 'storageUrl', label: 'Storage URL', type: 'string', required: true },
      { name: 'uploadedByType', label: 'Uploaded By Type', type: 'string', required: true }
    ]
  },
  {
    id: 'promoOffer',
    name: 'promoOffer',
    endpoint: '/promo-offers/admin/raw/offers',
    primaryKey: 'promoOfferId',
    searchField: 'promoCode',
    fields: [
      { name: 'promoCode', label: 'Promo Code', type: 'string', required: true },
      { name: 'offerName', label: 'Offer Name', type: 'string', required: true },
      { name: 'offerDescription', label: 'Description', type: 'textarea', required: false },
      { name: 'storyCredits', label: 'Story Credits', type: 'number', required: false },
      { name: 'voiceCredits', label: 'Voice Credits', type: 'number', required: false },
      { name: 'imageCredits', label: 'Image Credits', type: 'number', required: false },
      { name: 'validFrom', label: 'Valid From', type: 'string', required: true },
      { name: 'validUntil', label: 'Valid Until', type: 'string', required: true },
      { name: 'maxRedemptions', label: 'Max Redemptions', type: 'number', required: true },
      { name: 'currentRedemptions', label: 'Current Redemptions', type: 'number', required: false },
      { name: 'statusCd', label: 'Status Code', type: 'string', required: true }
    ]
  },
  {
    id: 'promoOfferRedemption',
    name: 'promoOfferRedemption',
    endpoint: '/promo-offers/admin/raw/redemptions',
    primaryKey: 'promoOfferRedemptionId',
    searchField: 'mbrId',
    fields: [
      { name: 'promoOfferId', label: 'Offer ID (UUID)', type: 'uuid', required: true },
      { name: 'mbrId', label: 'Member ID (UUID)', type: 'uuid', required: true },
      { name: 'storyCreditsGranted', label: 'Story Credits Granted', type: 'number', required: false },
      { name: 'voiceCreditsGranted', label: 'Voice Credits Granted', type: 'number', required: false },
      { name: 'imageCreditsGranted', label: 'Image Credits Granted', type: 'number', required: false },
      { name: 'redeemedAt', label: 'Redeemed At', type: 'string', required: false },
      { name: 'redeemedIp', label: 'Redeemed IP', type: 'string', required: false }
    ]
  }
];

// Helper to get initial mock data if sessionStorage is empty in sandbox mode
const getInitialMockData = (tableId: string): any[] => {
  const now = new Date().toISOString();
  switch (tableId) {
    case 'adm':
      return [
        {
          admId: '7a1b2c3d-4e5f-6a7b-8c9d-0e1f2a3b4c5d',
          user_id: 'cf650da5-ef31-419b-a083-d9d1326be8ad',
          admRoleTypeCd: 'SUPERADMIN',
          admFirstName: 'Platform',
          admLastName: 'Administrator',
          email: 'admin@storybook.ai',
          admEmail: 'admin@storybook.ai',
          admTitle: 'Principal Systems Architect',
          admDepartment: 'Engineering',
          admPhone: '+1 312-555-0100',
          admStatusCd: 'ACTIVE',
          isSuperAdminInd: true,
          lastLoginAt: now,
          priorLoginAt: null,
          admCreatedAt: now,
          admUpdatedAt: now
        },
        {
          admId: '8b2c3d4e-5f6a-7b8c-9d0e-1f2a3b4c5d6e',
          user_id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
          admRoleTypeCd: 'SUPPORT',
          admFirstName: 'Customer',
          admLastName: 'Support',
          email: 'support@storybook.ai',
          admEmail: 'support@storybook.ai',
          admTitle: 'Senior Care Specialist',
          admDepartment: 'Customer Operations',
          admPhone: '+1 312-555-0101',
          admStatusCd: 'ACTIVE',
          isSuperAdminInd: false,
          lastLoginAt: now,
          priorLoginAt: null,
          admCreatedAt: now,
          admUpdatedAt: now
        }
      ];
    case 'user':
      return [
        { user_id: 'e1a3c61d-389f-4318-ba28-7ee82c4fdbd1', email: 'eleanor.ross@storybook.ai', user_typeCd: 'MBR', password_hash: 'c1a74d2b1f8e9a0b:3e2d1c0b9a8f7e6d5c4b3a21', is_active: true, created_at: now, updated_at: now },
        { user_id: 'b4a8e32c-39ff-43f1-a1e8-780c85c2901a', email: 'james@memoirhub.com', user_typeCd: 'MBR', password_hash: '8f9e0a1b2c3d4e5f:6a5b4c3d2e1f0a9b8c7d6e5f', is_active: true, created_at: now, updated_at: now },
        { user_id: 'cf650da5-ef31-419b-a083-d9d1326be8ad', email: 'admin@storybook.ai', user_typeCd: 'ADMIN', password_hash: '4d5e6f7a8b9c0d1e:2f3e4d5c6b7a8f9e0d1c2b3a', is_active: true, created_at: now, updated_at: now }
      ];
    case 'mbr':
      return [
        { mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0', user_id: 'e1a3c61d-389f-4318-ba28-7ee82c4fdbd1', mbrFirstName: 'Eleanor', mbrLastName: 'Ross', mbrMiddleName: 'Grace', mbrBirthDate: '1945-05-12', mbrGenderCd: 'Female', mbrIntroduction: 'Born in Chicago, Eleanor lived through the space age and taught English for 35 years.', mbrProfilePic: '/assets/avatars/default_avatar_female_1.jpg', mbrAiProfileInd: false, mbrCreatedAt: now, mbrUpdatedAt: now },
        { mbrId: 'f87a329c-982a-4a56-8a03-9bb54fc82341', user_id: 'b4a8e32c-39ff-43f1-a1e8-780c85c2901a', mbrFirstName: 'James', mbrLastName: 'Carter', mbrMiddleName: 'Dean', mbrBirthDate: '1952-11-20', mbrGenderCd: 'Male', mbrIntroduction: 'Retired mechanical engineer and grandfather of four. Enthusiast of sailing and history.', mbrProfilePic: '/assets/avatars/default_avatar_male_1.jpg', mbrAiProfileInd: false, mbrCreatedAt: now, mbrUpdatedAt: now }
      ];
    case 'cd':
      return [
        { cdId: 'a38fa492-c9a8-428a-923f-42a8b9f848ac', cdTag: 'GENDER', cdValue: 'FEMALE', cdLabel: 'Female', cdSortOrder: 10, cdDesc: 'Female Category', cdCreatedAt: now, cdUpdatedAt: now },
        { cdId: 'b78a9c1e-3a8f-410a-bb72-88fb98471c2a', cdTag: 'GENDER', cdValue: 'MALE', cdLabel: 'Male', cdSortOrder: 20, cdDesc: 'Male Category', cdCreatedAt: now, cdUpdatedAt: now },
        { cdId: 'd62e10a2-21af-4cbb-9273-55e1c0c1b7a2', cdTag: 'RELATIONSHIP', cdValue: 'CHILD', cdLabel: 'Child', cdSortOrder: 10, cdDesc: 'Son or Daughter', cdCreatedAt: now, cdUpdatedAt: now },
        { cdId: '9fae87c6-218a-49bd-b87c-a87fb231d90a', cdTag: 'RELATIONSHIP', cdValue: 'SPOUSE', cdLabel: 'Spouse', cdSortOrder: 20, cdDesc: 'Husband or Wife', cdCreatedAt: now, cdUpdatedAt: now }
      ];
    case 'chInst':
      return [
        { chInstId: '7682e6f1-a9c1-4b11-a67b-12d8a0c24bdf', chInstName: 'Cassie General Base', chInstContent: 'You are Cassie, a helpful and warm co-writer chatbot.', chInstActInd: true, chInstCreatedAt: now, chInstUpdatedAt: now }
      ];
    case 'chIntent':
      return [
        { chIntentId: '98fac10e-a61f-49ff-88ec-a6cbef6542a1', chIntentName: 'Clarify Details', chIntentDesc: 'Ask the storyteller to elaborate on specific details in the scene.', chIntentActInd: true, chInstId: '7682e6f1-a9c1-4b11-a67b-12d8a0c24bdf', chIntentCreatedAt: now, chIntentUpdatedAt: now }
      ];
    case 'chPrompt':
      return [
        { chPromptId: 'd7cf92f1-f8a1-43ee-b4c8-b2a123f9ab7c', chPromptName: 'Elaborate Sensory Prompt', chPromptContent: 'Prompt focusing on sights, smells, and sounds.', chPromptActInd: true, chPromptVersion: 1, chIntentId: '98fac10e-a61f-49ff-88ec-a6cbef6542a1', chPromptCreatedAt: now, chPromptUpdatedAt: now }
      ];
    case 'chWriter':
      return [
        {
          chWriterId: 'w1',
          chWriterName: 'Everyday Eddie',
          chWriterDesc: 'Common & Informal',
          chWriterPrompt: 'Use the “Everyday Eddie” writing mode. Write in a casual, conversational style with simple language and a friendly tone. Avoid jargon. Keep explanations easy, relatable, and down to earth, like a helpful friend talking over coffee.',
          chWriterProfilePic: '/avatars/persona_everyday_eddie.jpg',
          chWriterActInd: true,
          chWriterCreatedAt: now,
          chWriterUpdatedAt: now
        },
        {
          chWriterId: 'w2',
          chWriterName: 'Clarity Consultant',
          chWriterDesc: 'Professional',
          chWriterPrompt: 'Use a “Clarity Consultant” writing mode. Write in a professional, structured, and polished style. Maintain a confident, neutral tone. Prioritize clarity, accuracy, and efficiency. Avoid slang and emotional language. Format content cleanly with logical transitions.',
          chWriterProfilePic: '/avatars/persona_clarity_consultant.jpg',
          chWriterActInd: true,
          chWriterCreatedAt: now,
          chWriterUpdatedAt: now
        },
        {
          chWriterId: 'w3',
          chWriterName: 'Casual Chuckles',
          chWriterDesc: 'Common + Humor',
          chWriterPrompt: 'Use a “Casual Chuckles” writing mode. Write in a conversational style with light humor, friendly sarcasm, and playful metaphors. Keep the message clear but add personality. Make the reader smile without distracting from the main point.',
          chWriterProfilePic: '/avatars/persona_casual_chuckles.jpg',
          chWriterActInd: true,
          chWriterCreatedAt: now,
          chWriterUpdatedAt: now
        },
        {
          chWriterId: 'w4',
          chWriterName: 'The Polished Guide',
          chWriterDesc: 'Professional + Warm',
          chWriterPrompt: 'Use a “Polished Guide” writing mode. Write in a professional yet approachable style. Maintain a warm, encouraging tone. Blend clarity with empathy. Offer guidance that feels supportive, respectful, and easy to follow.',
          chWriterProfilePic: '/avatars/persona_the_polished_guide.jpg',
          chWriterActInd: true,
          chWriterCreatedAt: now,
          chWriterUpdatedAt: now
        },
        {
          chWriterId: 'w5',
          chWriterName: 'The Story Crafter',
          chWriterDesc: 'Creative & Expressive',
          chWriterPrompt: 'Use a “Story Crafter” writing mode. Write in a narrative, descriptive, and imaginative style. Use sensory detail, metaphor, and emotional depth. Make the content feel alive, atmospheric, and engaging.',
          chWriterProfilePic: '/avatars/persona_the_story_crafter.jpg',
          chWriterActInd: true,
          chWriterCreatedAt: now,
          chWriterUpdatedAt: now
        }
      ];
    case 'mbrStory':
      return [
        {
          mbrStoryId: 'st_fam_1',
          mbrMbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrStoryTypeCd: 'sbMbrStryFamly',
          mbrStoryPublishStatusCd: 'Draft',
          mbrStoryTitle: 'Sunday Mornings at Harold’s Dock',
          mbrStoryContent: 'Every Sunday after morning services, the family would gather near the harbor. Harold would untie the wooden skiff and take us out past the breakwater to watch the fog roll off the headlands.',
          mbrStoryVersion: 1,
          mbrStoryLayoutCd: 'default',
          mbrStoryHeaderPhotoUrl: '',
          mbrStoryHeaderPhotoCaption: '',
          mbrStoryHeaderPhotoStyleCd: 'banner',
          mbrStoryAiVoiceFlag: false,
          mbrStoryStartDate: '1965-06-12',
          mbrStoryCreatedAt: now,
          mbrStoryUpdatedAt: now
        }
      ];
    case 'mbrStat':
      return [
        {
          statId: 'stat-mock-01',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          statLastPublishedDt: now,
          statStoriesPublishedCnt: 5,
          statStoriesViewedCnt: 42,
          statPhotoCnt: 0,
          statPhotoStorageMbAmt: 0,
          statAudioCnt: 0,
          statAudioStorageMbAmt: 0,
          statCreatedAt: now,
          statUpdatedAt: now
        }
      ];
    case 'mbrStoryActivity':
      return [
        {
          actId: 'act-mock-01',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrStoryId: 'st_fam_1',
          actTypeCd: 'VIEW',
          actMbrId: 'f87a329c-982a-4a56-8a03-9bb54fc82341',
          actDate: now,
          actCreatedAt: now,
          actUpdatedAt: now
        }
      ];
    case 'mbrStoryBook':
      return [
        {
          bookId: 'book-mock-01',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          bookTitle: 'The Collected Stories of Eleanor Ross',
          bookSubtitle: 'Reflections on Family, Teaching, and Hometown Memories',
          bookAuthorDisplayName: 'Eleanor Grace Ross',
          bookVolumeLabel: 'First Family Edition',
          bookCoverLayoutCd: 'CLASSIC_FRAME',
          bookCoverThemeCd: 'AMBER',
          bookTrimSizeCd: 'TRADE_6X9',
          bookFontFamilyCd: 'times',
          bookFontSizePt: 11.0,
          bookIncludeToc: true,
          bookIncludePartDividers: true,
          bookIncludeDropCaps: true,
          bookIncludeStoryPhotos: true,
          bookIncludeCopyrightPage: true,
          bookIncludeColophon: true,
          bookDedicationText: 'For my grandchildren, so you may always know the harbors from which our family sailed.',
          bookStatusCd: 'READY',
          bookCreatedAt: now,
          bookUpdatedAt: now
        }
      ];
    case 'mbrStoryBookItem':
      return [
        {
          bookItemId: 'book-item-mock-01',
          bookId: 'book-mock-01',
          mbrStoryId: 'st_fam_1',
          bookItemIncluded: true,
          bookPartTitle: 'Family & Heritage',
          bookPartSortOrder: 1,
          bookChapterSortOrder: 1,
          bookChapterTitleOverride: null,
          bookChapterSubtitle: 'Summer 1965',
          bookChapterIncludePhoto: true,
          bookItemCreatedAt: now,
          bookItemUpdatedAt: now
        }
      ];

    case 'mbrStoryBookOrder':
      return [
        {
          orderId: 'ord-mock-01',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          bookId: 'book-mock-01',
          luluPrintJobId: 'LULU-JOB-89421',
          orderStatusCd: 'IN_PRODUCTION',
          podPackageId: '0850X1100BWSTDCW060CW444MXX',
          bindingTypeCd: 'HARDCOVER',
          coverFinishCd: 'MATTE',
          paperTypeCd: 'CREAM_60',
          quantity: 1,
          pageCount: 32,
          unitCost: 9.83,
          shippingCost: 5.69,
          taxCost: 0.72,
          totalCost: 16.24,
          currency: 'USD',
          shippingLevel: 'MAIL',
          recipientName: 'Eleanor Ross',
          street1: '123 Meadow Lane',
          city: 'Asheville',
          stateCode: 'NC',
          postcode: '28801',
          countryCode: 'US',
          trackingNumber: '9400111899223194881211',
          trackingUrl: 'https://tools.usps.com/go/TrackConfirmAction?tLabels=9400111899223194881211',
          orderCreatedAt: new Date().toISOString(),
          orderUpdatedAt: new Date().toISOString()
        }
      ];
    case 'mbrAlbum':
      return [
        {
          albumId: 'album-mock-01',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          albumName: 'Family Roots & Ancestry',
          albumDateLabel: '1961 – 1978',
          albumDesc: 'Ancestral homes, grandfather Harold on the Coos Bay docks, and Sunday gatherings.',
          albumCoverPhotoUrl: '/storybook_book_output.jpg',
          albumSortOrder: 1,
          albumCreatedAt: now,
          albumUpdatedAt: now
        }
      ];
    case 'mbrAlbumPhoto':
      return [
        {
          albumPhotoId: 'album-photo-mock-01',
          albumId: 'album-mock-01',
          mbrMediaId: 'media-mock-01',
          photoTitle: 'The Coos Bay Homestead',
          photoCaption: 'The weather-worn cedar house where four generations gathered every Sunday morning.',
          photoDate: 'Autumn 1968',
          photoLocation: 'Coos Bay, Oregon',
          photoSortOrder: 1,
          isCover: true,
          albumPhotoCreatedAt: now,
          albumPhotoUpdatedAt: now
        }
      ];
    case 'mbrStoryStat':
      return [
        {
          mbrStoryStatId: 'storystat-mock-01',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrStoryId: 'st_fam_1',
          mbrStoryStatViewedCnt: 35,
          mbrStoryStatCommentCnt: 8,
          mbrStoryStatLikedCnt: 14,
          mbrStoryStatCreatedAt: now,
          mbrStoryStatUpdatedAt: now
        }
      ];
    case 'mbrStoryLikes':
      return [
        {
          mbrStoryLikesId: 'like-mock-01',
          mbrStoryId: 'st_fam_1',
          mbrStoryLikesCd: 'Love',
          mbrLikesMbrId: 'f87a329c-982a-4a56-8a03-9bb54fc82341',
          mbrLikesMbrName: 'David Miller',
          mbrStoryLikesCreatedAt: now,
          mbrStoryLikesUpdatedAt: now
        }
      ];
    case 'mbrStoryRead':
      return [
        {
          mbrStoryReadId: 'read-mock-01',
          mbrStoryId: 'st_fam_1',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrStoryReadDt: now,
          mbrStoryReadLastDt: now,
          mbrStoryReadCount: 3
        }
      ];
    case 'mbrStoryComments':
      return [
        {
          mbrCommentsId: 'comm-mock-01',
          mbrStoryId: 'st_fam_1',
          mbrCommentsMbrName: 'Eleanor Vance',
          mbrCommentsContent: 'This is such a touching memoir. Thank you for sharing your memories!',
          mbrCommentsPostDt: now,
          mbrCommentsParentId: null,
          mbrCommentsCreatedAt: now,
          mbrCommentsUpdatedAt: now
        },
        {
          mbrCommentsId: 'comm-mock-02',
          mbrStoryId: 'st_fam_1',
          mbrCommentsMbrName: 'David Miller',
          mbrCommentsContent: 'I remember that summer afternoon by the lake like it was yesterday.',
          mbrCommentsPostDt: now,
          mbrCommentsParentId: 'comm-mock-01',
          mbrCommentsCreatedAt: now,
          mbrCommentsUpdatedAt: now
        }
      ];


    case 'mbrPreferences':
      return [
        {
          mbrPrefId: 'sandbox-pref-id',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          chWriterId: 'w1',
          mbrPrefTheme: 'System',
          mbrPrefNotificationsInd: true,
          mbrPrefAutoSaveInd: true,
          mbrPrefCreatedAt: now,
          mbrPrefUpdatedAt: now
        }
      ];
    case 'mbrSettings':
      return [
        {
          mbrSettingsId: 'sandbox-settings-id',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrSettingsAllowPublicFlag: true,
          mbrSettingsShowBirthYr: true,
          mbrSettingsShowGender: true,
          mbrSettingsShowRelationship: true,
          mbrSettingsShowTown: true,
          mbrSettingsShowWorksAt: true,
          mbrSettingsShowStudiedAt: true,
          mbrSettingsShowIntroduction: true,
          mbrSettingsShowPhotoGallery: true,
          mbrSettingsCreatedAt: now,
          mbrSettingsUpdatedAt: now
        }
      ];
    case 'mbrMedia':
      return [
        {
          mbrMediaId: 'm1a2b3c4-d5e6-7890-1234-56789abcdef0',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrMediaPath: 'http://localhost:8003/media/read/member/e20986fa-0fb9-4081-ae5d-35bc8f504df0/profile/gallery/photo1.jpg',
          mbrMediaOriginalFilename: 'family_photo_1965.jpg',
          mbrMediaMimeType: 'image/jpeg',
          mbrMediaCategoryCd: 'Profile',
          mbrMediaDescription: 'Family gathered at Coos Bay harbor',
          mbrMediaCreatedAt: now
        }
      ];
    case 'sysConfig':
      return [
        { configId: 'cfg-1', configTag: 'FEATURE_MEMBER_REGISTRATION', configValue: 'true', configType: 'BOOLEAN', configGroup: 'FEATURES', configDesc: 'Allow new members to register publicly', configCreatedAt: now, configUpdatedAt: now, configUpdatedBy: 'Admin' },
        { configId: 'cfg-2', configTag: 'PUBLIC_PAGE_PAGE_SIZE', configValue: '5', configType: 'NUMBER', configGroup: 'LIMITS', configDesc: 'Number of members loaded per batch', configCreatedAt: now, configUpdatedAt: now, configUpdatedBy: 'Admin' },
        { configId: 'cfg-3', configTag: 'SYSTEM_APP_NAME', configValue: 'StoryBook', configType: 'STRING', configGroup: 'SYSTEM', configDesc: 'Application brand display title', configCreatedAt: now, configUpdatedAt: now, configUpdatedBy: 'Admin' }
      ];
    case 'topic':
      return [
        { topicId: 't1-topic-fam', topicName: 'topicFamily', topicFullName: 'Family & Heritage Stories', topicComponent: 'sbMbrStryFamly', topicCategoryCd: 'STANDARD', topicSortOrder: 10, chIntentId: null, topicCreatedAt: now, topicUpdatedAt: now },
        { topicId: 't2-topic-res', topicName: 'topicResidence', topicFullName: 'Residences & Places Lived', topicComponent: 'sbMbrStryResidence', topicCategoryCd: 'STANDARD', topicSortOrder: 20, chIntentId: null, topicCreatedAt: now, topicUpdatedAt: now }
      ];
    case 'topicSpark':
      return [
        { sparkId: 'spk-1', topicId: 't1-topic-fam', sparkQuestion: 'What was your favorite childhood tradition with your family?', sparkCreatedAt: now, sparkUpdatedAt: now },
        { sparkId: 'spk-2', topicId: 't2-topic-res', sparkQuestion: 'What is the most vivid memory of your first home or neighborhood?', sparkCreatedAt: now, sparkUpdatedAt: now }
      ];
    case 'groupGlobal':
      return [
        { grpId: 'gg-1', grpName: 'Family', grpDescription: 'Immediate and extended family members', grpSortOrder: 10, grpCreatedAt: now, grpUpdatedAt: now },
        { grpId: 'gg-2', grpName: 'Friends', grpDescription: 'Close friends and peers', grpSortOrder: 20, grpCreatedAt: now, grpUpdatedAt: now }
      ];
    case 'groupCustom':
      return [
        { grpId: 'gc-1', mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0', grpName: 'Sailing Crew', grpSortOrder: 10, grpCreatedAt: now, grpUpdatedAt: now }
      ];
    case 'mbrTopicGroupPrivs':
      return [
        { privId: 'priv-1', mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0', topicId: 't1-topic-fam', grpId: 'gg-1', privValueCd: 'READ', privCreatedAt: now, privUpdatedAt: now }
      ];
    case 'mbrStoryGroupPrivs':
      return [
        { privId: 'priv-story-1', mbrStoryId: '0aae45b5-822e-4301-acad-482d5c78ef10', grpId: 'gg-1', privValueCd: 'READ', privCreatedAt: now, privUpdatedAt: now }
      ];
    case 'mbrStoryConnectionPrivs':
      return [
        {
          privId: 'priv-story-conn-1',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrStoryId: '0aae45b5-822e-4301-acad-482d5c78ef10',
          mbrConnectionMbrId: 'f87a329c-982a-4a56-8a03-9bb54fc82341',
          privValueCd: 'READ',
          privCreatedAt: now,
          privUpdatedAt: now
        }
      ];
    case 'mbrTopicAchievementsConnectionPrivs':
      return [
        {
          privId: 'priv-achieve-conn-1',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrAchievementId: '0aae45b5-822e-4301-acad-482d5c78ef10',
          mbrConnectionMbrId: 'f87a329c-982a-4a56-8a03-9bb54fc82341',
          privValueCd: 'READ',
          privCreatedAt: now,
          privUpdatedAt: now
        }
      ];
    case 'mbrTopicActivityConnectionPrivs':
      return [
        {
          privId: 'priv-act-conn-1',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrActivityId: '0aae45b5-822e-4301-acad-482d5c78ef10',
          mbrConnectionMbrId: 'f87a329c-982a-4a56-8a03-9bb54fc82341',
          privValueCd: 'READ',
          privCreatedAt: now,
          privUpdatedAt: now
        }
      ];
    case 'mbrTopicEducationConnectionPrivs':
      return [
        {
          privId: 'priv-edu-conn-1',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrEducationId: '0aae45b5-822e-4301-acad-482d5c78ef10',
          mbrConnectionMbrId: 'f87a329c-982a-4a56-8a03-9bb54fc82341',
          privValueCd: 'READ',
          privCreatedAt: now,
          privUpdatedAt: now
        }
      ];
    case 'mbrTopicEmploymentConnectionPrivs':
      return [
        {
          privId: 'priv-emp-conn-1',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrEmploymentId: '0aae45b5-822e-4301-acad-482d5c78ef10',
          mbrConnectionMbrId: 'f87a329c-982a-4a56-8a03-9bb54fc82341',
          privValueCd: 'READ',
          privCreatedAt: now,
          privUpdatedAt: now
        }
      ];
    case 'mbrTopicFamilyConnectionPrivs':
      return [
        {
          privId: 'priv-fam-conn-1',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrFamilyId: '0aae45b5-822e-4301-acad-482d5c78ef10',
          mbrConnectionMbrId: 'f87a329c-982a-4a56-8a03-9bb54fc82341',
          privValueCd: 'READ',
          privCreatedAt: now,
          privUpdatedAt: now
        }
      ];
    case 'mbrTopicHealthConnectionPrivs':
      return [
        {
          privId: 'priv-health-conn-1',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrHealthId: '0aae45b5-822e-4301-acad-482d5c78ef10',
          mbrConnectionMbrId: 'f87a329c-982a-4a56-8a03-9bb54fc82341',
          privValueCd: 'READ',
          privCreatedAt: now,
          privUpdatedAt: now
        }
      ];
    case 'mbrTopicRelationshipsConnectionPrivs':
      return [
        {
          privId: 'priv-rel-conn-1',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrRelationshipId: '0aae45b5-822e-4301-acad-482d5c78ef10',
          mbrConnectionMbrId: 'f87a329c-982a-4a56-8a03-9bb54fc82341',
          privValueCd: 'READ',
          privCreatedAt: now,
          privUpdatedAt: now
        }
      ];
    case 'mbrTopicResidenceConnectionPrivs':
      return [
        {
          privId: 'priv-res-conn-1',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrResidenceId: '0aae45b5-822e-4301-acad-482d5c78ef10',
          mbrConnectionMbrId: 'f87a329c-982a-4a56-8a03-9bb54fc82341',
          privValueCd: 'READ',
          privCreatedAt: now,
          privUpdatedAt: now
        }
      ];
    case 'mbrTopicSpecialEventsConnectionPrivs':
      return [
        {
          privId: 'priv-spec-conn-1',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrSpecialEventId: '0aae45b5-822e-4301-acad-482d5c78ef10',
          mbrConnectionMbrId: 'f87a329c-982a-4a56-8a03-9bb54fc82341',
          privValueCd: 'READ',
          privCreatedAt: now,
          privUpdatedAt: now
        }
      ];
    case 'mbrTopicTripsConnectionPrivs':
      return [
        {
          privId: 'priv-trip-conn-1',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrTripId: '0aae45b5-822e-4301-acad-482d5c78ef10',
          mbrConnectionMbrId: 'f87a329c-982a-4a56-8a03-9bb54fc82341',
          privValueCd: 'READ',
          privCreatedAt: now,
          privUpdatedAt: now
        }
      ];
    case 'mbrTopicConnectionPrivs':
      return [
        {
          privId: 'priv-topic-conn-1',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          topicId: '0aae45b5-822e-4301-acad-482d5c78ef10',
          mbrConnectionMbrId: 'f87a329c-982a-4a56-8a03-9bb54fc82341',
          privValueCd: 'READ',
          privCreatedAt: now,
          privUpdatedAt: now
        }
      ];

    case 'mbrProfileGroupPrivs':
      return [
        { privId: 'priv-profile-1', mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0', grpId: 'gg-1', privValueCd: 'READ', privCreatedAt: now, privUpdatedAt: now }
      ];
    case 'mbrConnection':
      return [
        { mbrConnectionId: 'conn-1', mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0', mbrConnectionMbrId: 'f87a329c-982a-4a56-8a03-9bb54fc82341', mbrConnectionCreatedAt: now, mbrConnectionUpdatedAt: now }
      ];
    case 'mbrConnectionGrp':
      return [
        { mbrConnectionGrpId: 'conngrp-1', mbrConnectionId: 'conn-1', grpId: 'gg-1', mbrConnectionGrpCreatedAt: now, mbrConnectionGrpUpdatedAt: now }
      ];
    case 'mbrContact':
      return [
        {
          mbrContactId: 'c1a2b3c4-1111-4318-ba28-7ee82c4fdbd1',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          mbrContactEmail: 'visitor@storybook.ai',
          mbrContactMsg: 'Loved reading your story about Coos Bay harbor!',
          mbrContactReasonCd: 'FEEDBACK',
          mbrContactResponseInd: 1,
          mbrContactResponseDt: now,
          mbrContactMbrId: null,
          grpId: null,
          mbrContactCreatedAt: now,
          mbrContactUpdatedAt: now
        }
      ];
    case 'mbrContactViaEmail':
      return [
        {
          mbrContactViaEmailId: 'e1a2b3c4-2222-4318-ba28-7ee82c4fdbd2',
          mbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          inviteeEmail: 'family.member@example.com',
          grpId: '00000000-0000-4000-8000-000000000001',
          templateId: 'FAMILY_LEGACY',
          personalMessage: 'Would love to connect and share our family stories on BackStory!',
          inviteStatusCd: 'PENDING',
          sentCount: 1,
          lastSentAt: now,
          convertedMbrId: null,
          convertedContactId: null,
          convertedAt: null,
          createdAt: now,
          updatedAt: now
        }
      ];
    case 'event':
      return [
        {
          eventId: 'e1010101-2020-4318-ba28-7ee82c4fdbd1',
          eventSiteCd: 'SB',
          eventActorId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
          eventActorTypeCd: 'MBR',
          eventCd: 'MEMBER_LOGIN',
          eventDetail: 'Eleanor Ross logged into StoryBook admin portal',
          eventTagValue: { ip: '127.0.0.1', browser: 'Chrome' },
          eventCreatedAt: now,
          eventUpdatedAt: now
        },
        {
          eventId: 'e2020202-3030-43f1-a1e8-780c85c2901a',
          eventSiteCd: 'SB',
          eventActorId: 'f87a329c-982a-4a56-8a03-9bb54fc82341',
          eventActorTypeCd: 'MBR',
          eventCd: 'STORY_CREATE',
          eventDetail: 'Created new draft story: Sunday Mornings at Harold’s Dock',
          eventTagValue: { storyId: 'st_fam_1', type: 'sbMbrStryFamly' },
          eventCreatedAt: now,
          eventUpdatedAt: now
        }
      ];
    default:
      return [];
  }
};

interface AdminDbProps {
  isSandbox: boolean;
}

export default function AdminDb({ isSandbox }: AdminDbProps) {
  // Sorted list of all 24 system tables by their actual table name
  const sortedTables = useMemo(() => {
    return [...TABLES].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  }, []);

  // Current active table
  const [selectedTable, setSelectedTable] = useState<TableDefinition>(sortedTables[0]);
  const [tableData, setTableData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Dialog State (Adding or Editing a Row)
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<any | null>(null); // null means adding a new row
  const [formData, setFormData] = useState<Record<string, any>>({});

  // Confirm delete dialog state
  const [deletingRow, setDeletingRow] = useState<any | null>(null);

  // Copy to clipboard indicator state
  const [copiedCellKey, setCopiedCellKey] = useState<string | null>(null);
  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCellKey(key);
    setTimeout(() => setCopiedCellKey(null), 2000);
  };

  // Load table data when selected table changes or connection status changes
  useEffect(() => {
    loadData();
    setSearchQuery('');
    setCurrentPage(1);
  }, [selectedTable, isSandbox]);

  // Temporary message dismiss timer
  useEffect(() => {
    if (successMsg) {
      const timer = setTimeout(() => setSuccessMsg(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [successMsg]);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 7000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (isSandbox) {
        // Read from sessionStorage
        const storageKey = `db_table_${selectedTable.id}`;
        const stored = sessionStorage.getItem(storageKey);
        if (stored) {
          setTableData(JSON.parse(stored));
        } else {
          const initial = getInitialMockData(selectedTable.id);
          sessionStorage.setItem(storageKey, JSON.stringify(initial));
          setTableData(initial);
        }
      } else {
        // Load from server API using the endpoint
        const data = await adminDbApi.getTableData(selectedTable.endpoint);
        setTableData(data);
      }
    } catch (err: any) {
      setError(`Failed to load data for ${selectedTable.name}: ${err.message}`);
      setTableData([]);
    } finally {
      setLoading(false);
    }
  };

  // Filtered rows
  const filteredData = tableData.filter((row) => {
    if (!searchQuery.trim()) return true;
    const valueToSearch = row[selectedTable.searchField];
    if (valueToSearch === undefined || valueToSearch === null) return false;
    return String(valueToSearch).toLowerCase().includes(searchQuery.toLowerCase());
  });

  // Paginated rows
  const totalPages = Math.max(1, Math.ceil(filteredData.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedData = filteredData.slice(startIndex, startIndex + itemsPerPage);

  // Opens dialog for creating a new row
  const handleAddClick = () => {
    const initialForm: Record<string, any> = {};
    selectedTable.fields.forEach((field) => {
      // Set defaults
      if (field.type === 'boolean') {
        initialForm[field.name] = false;
      } else if (field.type === 'number') {
        initialForm[field.name] = 0;
      } else {
        initialForm[field.name] = '';
      }
    });
    // For user creation, add password field since it is required in UserCreate
    if (selectedTable.id === 'user') {
      initialForm['password'] = '';
    }
    setFormData(initialForm);
    setEditingRow(null);
    setIsFormOpen(true);
  };

  // Opens dialog for editing an existing row
  const handleEditClick = (row: any) => {
    const editForm: Record<string, any> = {};
    selectedTable.fields.forEach((field) => {
      // Clean dates for inputs
      if (field.type === 'date' && row[field.name]) {
        editForm[field.name] = String(row[field.name]).split('T')[0];
      } else if (typeof row[field.name] === 'object' && row[field.name] !== null) {
        editForm[field.name] = JSON.stringify(row[field.name], null, 2);
      } else {
        editForm[field.name] = row[field.name] ?? '';
      }
    });
    setFormData(editForm);
    setEditingRow(row);
    setIsFormOpen(true);
  };

  // Deletion logic
  const handleDeleteConfirm = async () => {
    if (!deletingRow) return;
    setError(null);
    setLoading(true);
    const rowId = deletingRow[selectedTable.primaryKey];

    try {
      if (isSandbox) {
        const storageKey = `db_table_${selectedTable.id}`;
        const updated = tableData.filter((r) => r[selectedTable.primaryKey] !== rowId);
        sessionStorage.setItem(storageKey, JSON.stringify(updated));
        setTableData(updated);
        setSuccessMsg(`Successfully deleted record from ${selectedTable.name} (Sandbox mode)`);
      } else {
        await adminDbApi.deleteRecord(selectedTable.endpoint, rowId);
        setSuccessMsg(`Successfully deleted record from ${selectedTable.name}`);
        loadData();
      }
    } catch (err: any) {
      setError(`Failed to delete record: ${err.message}`);
    } finally {
      setLoading(false);
      setDeletingRow(null);
    }
  };

  // Handle Form Submission (Add or Update)
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // Format fields correctly
    const payload: Record<string, any> = {};
    for (const field of selectedTable.fields) {
      let val = formData[field.name];

      // Type checks
      if (field.type === 'number' && val !== '') {
        payload[field.name] = Number(val);
      } else if (field.type === 'boolean') {
        payload[field.name] = Boolean(val);
      } else if (val === '' || val === undefined) {
        payload[field.name] = null;
      } else if (field.name === 'eventTagValue' && val) {
        try {
          payload[field.name] = typeof val === 'string' ? JSON.parse(val) : val;
        } catch {
          payload[field.name] = val;
        }
      } else {
        payload[field.name] = val;
      }
    }

    // Special users override (allow password only on creation)
    if (selectedTable.id === 'user' && !editingRow) {
      payload['password'] = formData['password'] || 'DefaultP@ss123';
    }

    try {
      if (isSandbox) {
        const storageKey = `db_table_${selectedTable.id}`;
        const now = new Date().toISOString();
        if (editingRow) {
          // Update
          const rowId = editingRow[selectedTable.primaryKey];
          const updated = tableData.map((r) => {
            if (r[selectedTable.primaryKey] === rowId) {
              return { ...r, ...payload, updated_at: now, mbrUpdatedAt: now };
            }
            return r;
          });
          sessionStorage.setItem(storageKey, JSON.stringify(updated));
          setTableData(updated);
          setSuccessMsg(`Successfully updated record in ${selectedTable.name} (Sandbox)`);
        } else {
          // Create
          const randomId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15);
          const newRecord = {
            [selectedTable.primaryKey]: randomId,
            ...payload,
            created_at: now,
            updated_at: now,
            mbrCreatedAt: now,
            mbrUpdatedAt: now
          };
          const updated = [newRecord, ...tableData];
          sessionStorage.setItem(storageKey, JSON.stringify(updated));
          setTableData(updated);
          setSuccessMsg(`Successfully created new record in ${selectedTable.name} (Sandbox)`);
        }
        setIsFormOpen(false);
      } else {
        if (editingRow) {
          // Update via API
          const rowId = editingRow[selectedTable.primaryKey];
          await adminDbApi.updateRecord(selectedTable.endpoint, rowId, payload);
          setSuccessMsg(`Successfully updated record in ${selectedTable.name}`);
        } else {
          // Create via API
          await adminDbApi.createRecord(selectedTable.endpoint, payload);
          setSuccessMsg(`Successfully created record in ${selectedTable.name}`);
        }
        setIsFormOpen(false);
        loadData();
      }
    } catch (err: any) {
      setError(`Operation failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (fieldName: string, value: any) => {
    setFormData((prev) => ({ ...prev, [fieldName]: value }));
  };

  const handlePrintPdf = async () => {
    const { generateAdminDbPdf } = await import('../utils/generateAdminDbPdf');
    generateAdminDbPdf({
      table: selectedTable,
      data: filteredData,
      searchQuery,
      isSandbox
    });
  };

  return (
    <div className="w-full space-y-6 relative">
      {/* HEADER BAR */}
      <div className="bg-[#122347] text-white border border-slate-900 rounded-3xl p-6 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        {/* Subtle glass effect accent */}
        <div className="absolute right-0 top-0 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex items-center gap-4 relative z-10">
          <div className="p-3 bg-white/10 text-blue-300 rounded-2xl border border-white/5 shadow-inner">
            <Database className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-xl font-serif font-black tracking-tight">Database Administration Center</h1>
            <p className="text-xs text-slate-300 mt-1">
              Select any of the 24 system tables to manage user accounts, storyteller profiles, chatbot states, member stories, privacy privileges, groups, connections, contacts, and audit events.
            </p>
          </div>
        </div>

        {/* Info panel */}
        <div className="flex items-center gap-3 relative z-10 shrink-0">
          <button
            onClick={loadData}
            title="Refresh Data"
            className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/5 text-slate-300 hover:text-white rounded-xl cursor-pointer transition-all active:scale-95"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <div className="text-right">
            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
              Connection Context
            </div>
            <div className={`text-xs font-semibold ${isSandbox ? 'text-amber-400' : 'text-emerald-400'}`}>
              {isSandbox ? 'Sandbox Simulation' : 'Live GCP Cloud SQL'}
            </div>
          </div>
        </div>
      </div>

      {/* ERROR / SUCCESS TOASTS */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-3 p-4 bg-rose-500/15 border border-rose-500/30 text-rose-700 rounded-2xl text-xs font-medium"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span className="flex-grow">{error}</span>
            <button onClick={() => setError(null)} className="hover:text-rose-950 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-3 p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 rounded-2xl text-xs font-medium"
          >
            <Check className="w-4 h-4 shrink-0 text-emerald-600" />
            <span className="flex-grow">{successMsg}</span>
            <button onClick={() => setSuccessMsg(null)} className="hover:text-emerald-950 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FILTER & ACTIONS BAR */}
      <div className="bg-[#FDFCFB] border border-[#EFECE7] rounded-3xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Table Selector Dropdown */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <label className="text-xs font-serif font-bold text-slate-500 uppercase tracking-wider shrink-0">
            Select Table:
          </label>
          <select
            value={selectedTable.id}
            onChange={(e) => {
              const tbl = sortedTables.find((t) => t.id === e.target.value);
              if (tbl) setSelectedTable(tbl);
            }}
            className="bg-white border border-[#EFECE7] text-slate-800 text-sm font-medium font-mono rounded-xl px-4 py-2.5 focus:outline-none focus:border-blue-500 cursor-pointer shadow-sm select-none"
          >
            {sortedTables.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {/* Filter Input & Add Button */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative w-full sm:w-64">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder={`Search by ${selectedTable.searchField}...`}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-white border border-[#EFECE7] text-slate-800 text-xs rounded-xl pl-9 pr-4 py-2.5 focus:outline-none focus:border-blue-500 shadow-sm"
            />
          </div>

          {/* Print PDF Button for All Tables */}
          <button
            onClick={handlePrintPdf}
            disabled={filteredData.length === 0}
            title={`Generate and download PDF report for ${selectedTable.name} (${filteredData.length} records)`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm active:scale-95 shrink-0"
          >
            <Printer className="w-4 h-4 text-slate-300" />
            <span>Print PDF</span>
            {filteredData.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-slate-700 text-slate-200 font-mono">
                {filteredData.length}
              </span>
            )}
          </button>

          <button
            onClick={handleAddClick}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-md shadow-blue-500/10 active:scale-95 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Record</span>
          </button>
        </div>
      </div>

      {/* DATA GRID */}
      <div className="bg-white border border-[#EFECE7] rounded-3xl shadow-sm overflow-hidden flex flex-col">
        {loading && tableData.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            <span className="text-xs text-slate-400 font-medium">Fetching table data...</span>
          </div>
        ) : filteredData.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-4">
            <Database className="w-12 h-12 text-slate-200 mb-2" />
            <span className="text-sm font-bold text-slate-600">No records found</span>
            <p className="text-xs text-slate-400 max-w-xs mt-1">
              There are no rows in {selectedTable.name} matching your active criteria. Try creating a new record.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-[#EFECE7] text-slate-600 font-bold uppercase tracking-wider font-mono">
                  <th className="px-5 py-3.5 select-all">Primary ID</th>
                  {selectedTable.fields.map((field) => (
                    <th key={field.name} className="px-5 py-3.5 select-none">
                      {field.label}
                    </th>
                  ))}
                  <th className="px-5 py-3.5 text-right select-none">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F3EF] text-slate-700">
                {paginatedData.map((row, idx) => {
                  const rowId = row[selectedTable.primaryKey];
                  return (
                    <tr key={`${rowId ?? 'row'}-${startIndex + idx}`} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-4 font-mono text-[10px] text-slate-450 select-all truncate max-w-40" title={rowId}>
                        {rowId}
                      </td>
                      {selectedTable.fields.map((field) => {
                        let cellVal = row[field.name];
                        const cellKey = `${rowId}-${field.name}`;
                        return (
                          <td key={field.name} className="px-5 py-4 max-w-xs truncate">
                            {field.name === 'password_hash' && cellVal ? (
                              <div className="flex items-center gap-1.5 font-mono text-[11px]">
                                <span className="truncate max-w-[170px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 select-all" title={String(cellVal)}>
                                  {String(cellVal)}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCopy(String(cellVal), cellKey);
                                  }}
                                  title="Copy password hash to clipboard"
                                  className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded cursor-pointer transition-colors shrink-0"
                                >
                                  {copiedCellKey === cellKey ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            ) : field.type === 'boolean' ? (
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                cellVal ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                              }`}>
                                {cellVal ? 'True' : 'False'}
                              </span>
                            ) : field.type === 'date' ? (
                              cellVal ? String(cellVal).split('T')[0] : <span className="text-slate-300">-</span>
                            ) : typeof cellVal === 'object' && cellVal !== null ? (
                              JSON.stringify(cellVal)
                            ) : cellVal !== null && cellVal !== undefined ? (
                              String(cellVal)
                            ) : (
                              <span className="text-slate-300 italic">null</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            onClick={() => handleEditClick(row)}
                            title="Edit Record"
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 border border-transparent hover:border-blue-100 rounded-lg cursor-pointer transition-all"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeletingRow(row)}
                            title="Delete Record"
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 rounded-lg cursor-pointer transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION FOOTER */}
        {filteredData.length > 0 && (
          <div className="bg-slate-50/50 border-t border-[#EFECE7] px-6 py-4 flex items-center justify-between text-xs text-slate-500 select-none">
            <div>
              Showing <span className="font-semibold text-slate-800">{startIndex + 1}</span> to{' '}
              <span className="font-semibold text-slate-800">
                {Math.min(startIndex + itemsPerPage, filteredData.length)}
              </span>{' '}
              of <span className="font-semibold text-slate-800">{filteredData.length}</span> records
            </div>

            <div className="flex items-center gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-2 border border-[#EFECE7] bg-white rounded-lg hover:bg-slate-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-medium text-slate-700">
                Page {currentPage} of {totalPages}
              </span>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-2 border border-[#EFECE7] bg-white rounded-lg hover:bg-slate-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* --- ADD / EDIT FORM MODAL --- */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
            {/* Modal backdrop closer */}
            <div className="absolute inset-0 cursor-default" onClick={() => setIsFormOpen(false)}></div>

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-slate-100 rounded-3xl shadow-2xl max-w-xl w-full z-10 overflow-hidden flex flex-col relative"
            >
              <div className="bg-[#122347] text-white px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-blue-300" />
                  <span className="font-serif font-bold text-sm">
                    {editingRow ? 'Edit Record' : 'Add New Record'} — {selectedTable.name}
                  </span>
                </div>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleFormSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                {selectedTable.fields.map((field) => (
                  <div key={field.name} className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-0.5">
                      {field.label}
                      {field.required && <span className="text-rose-500">*</span>}
                    </label>

                    {field.type === 'boolean' ? (
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          id={`form-check-${field.name}`}
                          checked={formData[field.name] || false}
                          onChange={(e) => handleInputChange(field.name, e.target.checked)}
                          className="w-4 h-4 text-blue-600 border-slate-300 rounded-md focus:ring-blue-500 cursor-pointer"
                        />
                        <label htmlFor={`form-check-${field.name}`} className="ml-2 text-xs font-medium text-slate-600 cursor-pointer">
                          Enabled / Active
                        </label>
                      </div>
                    ) : field.type === 'date' ? (
                      <input
                        type="date"
                        required={field.required}
                        value={formData[field.name] || ''}
                        onChange={(e) => handleInputChange(field.name, e.target.value)}
                        className="bg-white border border-[#EFECE7] text-slate-800 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-blue-500 w-full"
                      />
                    ) : field.type === 'textarea' || field.name === 'chWriterPrompt' || field.name === 'chInstContent' || field.name === 'chPromptContent' || field.name === 'mbrStoryContent' || field.name === 'mbrPrefJson' || field.name === 'eventTagValue' || field.name === 'eventDetail' ? (
                      <textarea
                        required={field.required}
                        rows={field.name === 'eventTagValue' ? 4 : 5}
                        placeholder={field.placeholder}
                        value={formData[field.name] || ''}
                        onChange={(e) => handleInputChange(field.name, e.target.value)}
                        className={`bg-white border border-[#EFECE7] text-slate-800 text-xs rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-blue-500 w-full resize-y ${field.name === 'eventTagValue' ? 'font-mono text-[11px]' : 'font-serif leading-relaxed'}`}
                      />
                    ) : field.name === 'password_hash' ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          required={field.required}
                          placeholder={field.placeholder}
                          value={formData[field.name] || ''}
                          onChange={(e) => handleInputChange(field.name, e.target.value)}
                          className="bg-slate-50 border border-[#EFECE7] text-slate-800 text-xs font-mono rounded-xl px-3 py-2 focus:outline-none focus:border-blue-500 flex-1 select-all"
                        />
                        {formData[field.name] && (
                          <button
                            type="button"
                            onClick={() => handleCopy(formData[field.name], 'form-password-hash')}
                            title="Copy password hash to clipboard"
                            className="px-2.5 py-2 border border-[#EFECE7] bg-white hover:bg-slate-50 rounded-xl text-slate-600 hover:text-blue-600 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-medium shrink-0"
                          >
                            {copiedCellKey === 'form-password-hash' ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-600 text-[11px] font-semibold">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span className="text-[11px]">Copy</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    ) : (
                      <input
                        type="text"
                        required={field.required}
                        placeholder={field.placeholder}
                        value={formData[field.name] || ''}
                        onChange={(e) => handleInputChange(field.name, e.target.value)}
                        className="bg-white border border-[#EFECE7] text-slate-800 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-blue-500 w-full"
                      />
                    )}
                  </div>
                ))}

                {/* For User Creation, require password input */}
                {selectedTable.id === 'user' && !editingRow && (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-0.5">
                      Password <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. SecretPassword123"
                      value={formData['password'] || ''}
                      onChange={(e) => handleInputChange('password', e.target.value)}
                      className="bg-white border border-[#EFECE7] text-slate-800 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-blue-500 w-full"
                    />
                  </div>
                )}

                <div className="pt-4 border-t border-[#EFECE7] flex items-center justify-end gap-3 select-none">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2 border border-[#EFECE7] bg-white text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 cursor-pointer transition-colors shadow-md shadow-blue-500/10 flex items-center gap-2 disabled:opacity-50"
                  >
                    {loading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>Save Record</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- CONFIRM DELETE DIALOG --- */}
      <AnimatePresence>
        {deletingRow && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="absolute inset-0 cursor-default" onClick={() => setDeletingRow(null)}></div>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-slate-100 rounded-3xl shadow-2xl max-w-sm w-full z-10 p-6 space-y-4"
            >
              <div className="flex items-center gap-3 text-rose-600">
                <div className="p-2.5 bg-rose-50 rounded-xl">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-serif font-black text-slate-800">Confirm Record Deletion</h3>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                Are you absolutely sure you want to delete this record from the{' '}
                <span className="font-semibold font-mono text-slate-800">{selectedTable.name}</span> table? This action cannot
                be undone.
              </p>

              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 font-mono text-[10px] text-slate-500 truncate select-all">
                ID: {deletingRow[selectedTable.primaryKey]}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 select-none">
                <button
                  onClick={() => setDeletingRow(null)}
                  className="px-4 py-2 border border-[#EFECE7] bg-white text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  disabled={loading}
                  className="px-5 py-2 bg-rose-600 text-white text-xs font-bold rounded-xl hover:bg-rose-700 cursor-pointer transition-colors shadow-md shadow-rose-500/10 flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  <span>Delete Permanently</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <AdminComponentTag name="AdminDb" />
    </div>
  );
}

export { AdminDb as DbAdminFeature, AdminDb as AdminDbPageFeature };
