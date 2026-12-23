/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type HelpCategoryId =
  | 'getting-started'
  | 'stories-authoring'
  | 'books-audio'
  | 'connections-messaging'
  | 'account-credits'
  | 'privacy-security';

export interface HelpFaqItem {
  id: string;
  category: HelpCategoryId;
  question: string;
  summary: string;
  steps?: string[];
  answer: string;
  tip?: string;
  tags: string[];
}

export interface HelpCategoryMeta {
  id: HelpCategoryId;
  title: string;
  subtitle: string;
  description: string;
  accentGradient: string;
  activeBox: string;
  activeIconBg: string;
  activeCheck: string;
  badgeClass: string;
}

export const HELP_CATEGORIES: HelpCategoryMeta[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    subtitle: 'Profile, Navigation & Preferences',
    description: 'Learn how to personalize your BackStory profile, navigate the workspace, customize themes and text size, and replay guided tours.',
    accentGradient: 'from-[#13547A] to-blue-600',
    activeBox: 'bg-blue-50/90 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 shadow-xs',
    activeIconBg: 'bg-[#13547A] text-white shadow-xs',
    activeCheck: 'text-blue-600 dark:text-blue-400',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    id: 'stories-authoring',
    title: 'Writing, Stories & Photos',
    subtitle: 'Drafts, StoryMate AI & Photo Book',
    description: 'Everything you need to capture memories, use Topic Sparks, co-write with StoryMate AI, and organize your Photo Book albums.',
    accentGradient: 'from-amber-600 to-orange-500',
    activeBox: 'bg-amber-50/90 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800 shadow-xs',
    activeIconBg: 'bg-amber-600 text-white shadow-xs',
    activeCheck: 'text-amber-600 dark:text-amber-400',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    id: 'books-audio',
    title: 'Books & Audio',
    subtitle: 'Book Studio & AI Voice Narration',
    description: 'Compile your published stories into heirloom hardcover or paperback books and create lifelike AI voice narrations.',
    accentGradient: 'from-purple-600 to-indigo-600',
    activeBox: 'bg-purple-50/90 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800 shadow-xs',
    activeIconBg: 'bg-purple-600 text-white shadow-xs',
    activeCheck: 'text-purple-600 dark:text-purple-400',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  {
    id: 'connections-messaging',
    title: 'Connections & Messaging',
    subtitle: 'Family, Email Invites, Groups & Mail',
    description: 'Connect with loved ones, invite family and friends by email, organize Groups, and exchange private messages inside BackStory.',
    accentGradient: 'from-emerald-600 to-teal-500',
    activeBox: 'bg-emerald-50/90 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800 shadow-xs',
    activeIconBg: 'bg-emerald-600 text-white shadow-xs',
    activeCheck: 'text-emerald-600 dark:text-emerald-400',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    id: 'account-credits',
    title: 'Credits & Billing',
    subtitle: 'Story, Voice & Image Credits',
    description: 'Understand how Story, Voice, and Image credits work, how to top up your balance, and how to review or download your ledger.',
    accentGradient: 'from-teal-600 to-cyan-600',
    activeBox: 'bg-teal-50/90 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800 shadow-xs',
    activeIconBg: 'bg-teal-600 text-white shadow-xs',
    activeCheck: 'text-teal-600 dark:text-teal-400',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    id: 'privacy-security',
    title: 'Privacy, Security & Legacy',
    subtitle: 'MFA, Story Privacy & Legacy Contacts',
    description: 'Protect your account with Email MFA and Trusted Devices, control who sees every story or album, and designate Legacy Contacts.',
    accentGradient: 'from-indigo-600 to-slate-800',
    activeBox: 'bg-indigo-50/90 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800 shadow-xs',
    activeIconBg: 'bg-indigo-600 text-white shadow-xs',
    activeCheck: 'text-indigo-600 dark:text-indigo-400',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
];

export const HELP_FAQ_ITEMS: HelpFaqItem[] = [
  // Getting Started
  {
    id: 'gs-navigation',
    category: 'getting-started',
    question: 'How do I navigate the main sections of BackStory?',
    summary: 'Jump between Home, Author, Photos, Book, Connections, Stories, Messaging, and your Me account menu.',
    answer: 'The main navigation menu — located at the top of the screen on desktop and along the bottom of the screen on mobile — gives you one-click access to every studio in BackStory: Home (daily sparks & onboarding), Author (write and manage stories), Photos (My Photo Book & albums), Book (Story Book Generator), Connections (friends, family & groups), Stories (your connections’ story feed), and Messaging (private mail).',
    steps: [
      'Use the Explore BackStory card on your Home page anytime for a quick visual guide to each main section.',
      'Open the Me menu (top-right on desktop, or in the bottom navigation menu on mobile) to reach My Profile, My Credits, My Security, My Preferences, My Privacy, and Help.',
    ],
    tip: 'You can collapse or hide the Getting Started and Explore BackStory cards on your Home page and re-enable them anytime under Me → My Preferences → My Workspace.',
    tags: ['navigation', 'menu', 'home', 'author', 'photos', 'book', 'stories', 'explore'],
  },
  {
    id: 'gs-profile',
    category: 'getting-started',
    question: 'How do I complete or update my BackStory profile?',
    summary: 'Add your photo, personal introduction (with StoryMate AI help), hometown, and life details.',
    answer: 'Your profile introduces you to your connections and powers personalized nostalgia prompts and timelines across BackStory.',
    steps: [
      'Open the Me menu (top navigation bar on desktop, or bottom navigation bar on mobile) and select My Profile.',
      'Upload a profile photo, add gallery photos, and fill in your hometown, demographics, and Personal Introduction (click the StoryMate AI button if you want help drafting your intro).',
      'Click Save Profile at the top or bottom of the page — your updates appear immediately.',
    ],
    tip: 'Control which sections of your profile visitors can see under My Profile → My Profile Display Settings.',
    tags: ['profile', 'avatar', 'bio', 'photo', 'setup', 'introduction', 'display settings'],
  },
  {
    id: 'gs-theme',
    category: 'getting-started',
    question: 'How do I change my theme, text size, StoryMate persona, or notifications?',
    summary: 'Choose from 8 visual themes, 3 reading text sizes, your AI StoryMate persona, and email notification preferences.',
    answer: 'BackStory lets you tailor both the look of your workspace and your writing companion under My Preferences.',
    steps: [
      'Open Me → My Preferences.',
      'Use My Story Mate to pick your preferred AI co-writer persona, My Workspace to choose a color theme (Default, Dark, Rustic, Luxury, Tech, Earthy, Minimalist, or Ocean) and Reading Text Size (Standard, Large, or Extra Large), and My Notifications to manage email alerts.',
      'Click Save Changes to apply and persist your selections.',
    ],
    tip: 'You can also hide or re-enable Home page cards and reset guided page tours from My Preferences → My Workspace.',
    tags: ['theme', 'dark mode', 'text size', 'font size', 'preferences', 'storymate', 'notifications', 'appearance'],
  },
  {
    id: 'gs-tours',
    category: 'getting-started',
    question: 'How do I replay a guided page tour?',
    summary: 'Use the interactive Tour button on major pages or reset tours from My Preferences.',
    answer: 'Major BackStory pages (such as Home, Author, Profile, Credits, and Privacy) include an interactive guided tour that highlights key buttons and workflows step by step.',
    steps: [
      'Look for the Tour button near the top-right header of the page (for example, Home Tour, Author Tour, or Privacy Tour).',
      'Click it to walk through each highlighted control at your own pace.',
      'To re-enable automatic first-visit tours across the site, open Me → My Preferences → My Workspace and click Reset Guided Tours.',
    ],
    tags: ['tour', 'coach marks', 'walkthrough', 'onboarding', 'guide'],
  },

  // Writing, Stories & Photos
  {
    id: 'st-create',
    category: 'stories-authoring',
    question: 'How do I write and publish my first story?',
    summary: 'Start from a life topic on your Author page, write your draft, and publish when ready.',
    answer: 'Your Author page organizes your memories by meaningful life topics (Family, Relationships, Residencies, Trips & Vacations, Education, Employment, Achievements, Activities, Health, Special Events, Childhood, Life Reflections, Journal, and Custom Topics).',
    steps: [
      'Select Author in the main menu (top bar on desktop, bottom bar on mobile) and choose a life topic from the Story Index (or record structured details in the InfoCard Index).',
      'Click New Story to open the Story Editor, enter a title, and write your memory (press Ctrl+S / Cmd+S anytime to quick-save).',
      'Save as a Draft while editing, or open the Story Actions menu and click Publish Story to share it with your permitted connections.',
    ],
    tip: 'Not sure where to begin? Click a Topic Spark prompt or a Daily Spark on your Home page to jump straight into a new draft.',
    tags: ['write', 'story', 'draft', 'publish', 'author', 'topic sparks', 'infocard'],
  },
  {
    id: 'st-storymate',
    category: 'stories-authoring',
    question: 'How does StoryMate AI co-writing work?',
    summary: 'Brainstorm details, polish prose, or expand quick notes while keeping your authentic voice.',
    answer: 'StoryMate AI is your built-in co-writing companion inside the Story Editor (and your Profile Introduction). It helps outline a memory, polish phrasing, or ask gentle follow-up questions — while leaving you in complete control of every word.',
    steps: [
      'Open any story in Edit mode and click the StoryMate AI button to open the StoryMate ChatBot drawer.',
      'Share quick bullet points, a rough draft, or ask StoryMate to interview you about a memory.',
      'Review suggested paragraphs and insert or edit only what feels true to your voice.',
    ],
    tip: 'Switch your StoryMate writing persona anytime under Me → My Preferences → My Story Mate.',
    tags: ['ai', 'storymate', 'co-writing', 'assistant', 'chatbot', 'edit'],
  },
  {
    id: 'st-photos',
    category: 'stories-authoring',
    question: 'How do I add photos or AI-generated illustrations to a story?',
    summary: 'Upload high-resolution photos (up to 20 MB / 60 MP), pick from your Photo Book, or generate AI Story Photos.',
    answer: 'Visuals bring memories to life. You can upload photos straight from your phone or computer (up to 20 MB and 60 MP — automatically optimized for fast loading), pick existing photos from your Photo Book, or generate custom artwork with AI Story Photo Generation.',
    steps: [
      'Inside the Story Editor, open the Header Photo or Story Photo Gallery controls.',
      'Upload an image from your device, choose one from your BackStory Photo Book, or generate an AI illustration.',
      'Add a caption and choose a layout style (Banner or Split) to frame your story.',
    ],
    tags: ['photos', 'images', 'albums', 'upload', 'ai photo', 'media', '20mb'],
  },
  {
    id: 'st-photobook',
    category: 'stories-authoring',
    question: 'How do I organize and share albums in My Photo Book?',
    summary: 'Create heirloom photo albums, drag-and-drop uploads, set cover photos, and share albums with friends and family.',
    answer: 'My Photo Book (Photos in the main menu — top bar on desktop, bottom bar on mobile) stores all of your family photographs across Albums and All Photographs.',
    steps: [
      'Select Photos in the main menu (top bar on desktop, bottom bar on mobile) to view your Albums or switch to All Photographs.',
      'Click Upload Photo to select or drag-and-drop JPEG, PNG, or WebP images (up to 20 MB each) into an album.',
      'Look for the Privacy Shield icon on any album to control which Groups or individual connections can view that album.',
    ],
    tip: 'Open any album and use the 3-dot menu to change the album cover, edit album details, or update privacy settings.',
    tags: ['photo book', 'albums', 'share albums', 'upload', 'drag and drop', 'cover photo', 'privacy'],
  },

  // Books & Audio
  {
    id: 'ba-book',
    category: 'books-audio',
    question: 'How do I turn my stories into a printed Story Book?',
    summary: 'Open Book Studio from the main menu, curate chapters, design your cover, preview a free PDF, and order printed copies.',
    answer: 'The Story Book Generator (Book in the main menu — top bar on desktop, bottom bar on mobile) compiles your selected published stories and photos into a professionally typeset hardcover or paperback keepsake book printed in full color.',
    steps: [
      'Select Book in the main menu (top bar on desktop, bottom bar on mobile) to open Book Studio.',
      'Step through Stories & Topics, Book Cover (choose from Classic Frame, Full-Bleed Hero, Portrait Medallion, or Minimalist Linen), Front Matter, Back Matter, and Print & Trim Size while watching the Live Book Preview.',
      'Generate a free PDF preview to proofread every page, then switch to Publish, Print & Ship Book to validate your shipping address, select your binding and quantity, and complete checkout via Stripe.',
    ],
    tip: 'Track production status and shipping details anytime from the Order History & Tracking tab inside Book Studio.',
    tags: ['book', 'book studio', 'print', 'pdf', 'hardcover', 'paperback', 'chapters', 'shipping', 'orders'],
  },
  {
    id: 'ba-voice',
    category: 'books-audio',
    question: 'How do I create AI Voice Narration or clone my own voice?',
    summary: 'Generate warm audio narration for your stories, including optional personal voice cloning.',
    answer: 'AI Voice Narration turns your written chapters into lifelike audio recordings that family members can listen to directly from the Stories feed and Story Page.',
    steps: [
      'To create a personal voice clone, open Me → My Profile → My Voice Translation and record a short calibration sample.',
      'Open a story in Draft mode inside the Story Editor and launch AI Voice Narration to pick a voice and render audio.',
      'Once published, anyone with permission to read the story can press Play to listen.',
    ],
    tip: 'If you edit a story’s text after generating narration, regenerate the audio so the recording matches your latest words.',
    tags: ['voice', 'audio', 'narration', 'voice clone', 'voice translation', 'listen'],
  },

  // Connections & Messaging
  {
    id: 'cm-connect',
    category: 'connections-messaging',
    question: 'How do I connect with family and friends, invite by email, and organize Groups?',
    summary: 'Connect with existing members, send email invitations to loved ones, and organize contacts into sharing Groups.',
    answer: 'Connections let you share private stories, photo albums, and messages with the people who matter most.',
    steps: [
      'Select Connections in the main menu (top bar on desktop, bottom bar on mobile).',
      'Use Make Connections to search existing members and send a connection request, or click Invite Others via Email to invite family and friends who aren’t on BackStory yet.',
      'Review incoming requests under My Invitations and assign each connection to a Group (such as Family, Friends, or custom groups) under My Connections.',
    ],
    tip: 'On mobile, open the Connections menu bar at the top of the screen to switch between My Connections, My Invitations, My Requests, Make Connections, and Invite Others via Email.',
    tags: ['connections', 'friends', 'family', 'groups', 'invite', 'email invite', 'invitations'],
  },
  {
    id: 'cm-messaging',
    category: 'connections-messaging',
    question: 'How do I send a private message to one or more connections?',
    summary: 'Use Messaging to write individual or group notes with type-ahead member suggestions.',
    answer: 'BackStory Messaging gives you a clean private inbox where you can message one or many connected members, reply to threads, star important notes, and organize folders (Inbox, Starred, Sent, Archive, and Trash).',
    steps: [
      'Select Messaging in the main menu (top bar on desktop, bottom bar on mobile).',
      'Click New Message, start typing a connected member’s name in the To field to select from suggested connections, add a subject and message, and click Send.',
      'Click any conversation row to read the full thread and Reply, Reply All, Archive, or Move to Trash.',
    ],
    tip: 'For your privacy, you can only send and receive messages with members you are connected with.',
    tags: ['messaging', 'mail', 'inbox', 'sent', 'reply', 'thread', 'private message'],
  },

  // Account & Credits
  {
    id: 'ac-credits',
    category: 'account-credits',
    question: 'What are Story Credits, Voice Credits, and Image Credits, and how do I buy more?',
    summary: 'Each credit balance powers a creative studio inside BackStory — manage balances and top ups under My Credits.',
    answer: 'New members receive complimentary starter credits upon registration. Story Credits power AI co-writing and book formatting; Voice Credits power AI audio narration; and Image Credits power AI story illustrations. The BackStory Help Assistant chatbot is always free (0 credits).',
    steps: [
      'Open Me → My Credits to view your current balances and transaction ledger.',
      'Switch between My Story Credits, My Voice Credits, and My Image Credits in the menu.',
      'Choose any credit package to securely top up via embedded Stripe Checkout, or filter and download your Credit Statement from the Activity Ledger.',
    ],
    tags: ['credits', 'my credits', 'billing', 'stripe', 'balance', 'ledger', 'statement', 'story credits', 'voice credits', 'image credits'],
  },

  // Privacy, Security & Legacy
  {
    id: 'ps-mfa',
    category: 'privacy-security',
    question: 'How does Two-Factor Authentication (Email MFA) and Trusted Devices work?',
    summary: 'Email MFA is automatically enabled for every member, with an optional 30-day Trusted Device setting.',
    answer: 'To keep your stories and personal memories safe, Email Two-Factor Authentication (MFA) is automatically enabled for every BackStory member — no manual setup required. Whenever you sign in from a new or unrecognized browser, BackStory emails a one-time 6-digit security code to your verified address.',
    steps: [
      'Sign in with your email and password, then enter the 6-digit verification code sent to your inbox.',
      'On your personal computer or phone, leave "Trust this device for 30 days" checked so you won’t be prompted for a code on that browser for the next 30 days.',
      'Review remembered browsers or revoke access anytime under Me → My Security → My Trusted Devices.',
    ],
    tip: 'Avoid checking "Trust this device" on shared or public computers. You can revoke all trusted devices at once from My Security.',
    tags: ['mfa', '2fa', 'two-factor', 'trusted device', 'email verification', 'security'],
  },
  {
    id: 'ps-password',
    category: 'privacy-security',
    question: 'How do I change my password or recover a forgotten login?',
    summary: 'Update your password in My Security, or use Forgot username? / Forgot password? on Sign In.',
    answer: 'You can change your password anytime while signed in, or reset it securely via email if you get locked out.',
    steps: [
      'While signed in: go to Me → My Security → My Password, enter your current password and new password (8+ characters), and click Update Password.',
      'If signed out: click Forgot password? on the Sign In screen to receive a 6-digit reset code, or click Forgot username? to have your sign-in email reminded to your inbox.',
    ],
    tip: 'Check "Revoke all trusted devices" when changing your password if you ever suspect someone else used your account.',
    tags: ['password', 'change password', 'forgot password', 'forgot username', 'reset', 'login'],
  },
  {
    id: 'ps-privacy',
    category: 'privacy-security',
    question: 'Who can see my stories, life topics, and photo albums?',
    summary: 'Manage access By Group, By Member, or By Story in My Story Privacy — look for the Privacy Shield icon.',
    answer: 'Draft stories are always 100% private to you. When you publish a story or share a photo album, BackStory enforces your Group permissions and any per-member overrides so only the people you choose can read or view them.',
    steps: [
      'Open Me → My Privacy (My Story Privacy) to manage access By Group, By Member, or By Story.',
      'Look for the Privacy Shield icon on any Group, Member, Story, Topic, or Photo Album to edit access.',
      'To control which biographical details appear on your profile card, open Me → My Profile → My Profile Display Settings.',
    ],
    tags: ['privacy', 'my story privacy', 'visibility', 'permissions', 'privacy shield', 'private', 'public'],
  },
  {
    id: 'ps-legacy',
    category: 'privacy-security',
    question: 'How do I designate a Legacy / Memorial Contact?',
    summary: 'Appoint a trusted custodian under My Profile → My Legacy Contacts to preserve your stories for family posterity.',
    answer: 'Legacy Contacts let you designate trusted family members or friends who can help safeguard and preserve your published stories for future generations.',
    steps: [
      'Open Me → My Profile and select My Legacy Contacts from the profile menu.',
      'Add one or more trusted contacts along with their relationship and contact details.',
      'Update or remove your designated Legacy Contacts at any time.',
    ],
    tags: ['legacy', 'memorial', 'custodian', 'heirloom', 'posterity', 'family'],
  },
];
