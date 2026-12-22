/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CoachTourDefinition, CoachTourId } from './types';

export const COACH_TOUR_CATALOG: Record<CoachTourId, CoachTourDefinition> = {
  home_tour: {
    id: 'home_tour',
    name: 'Home Page Tour',
    steps: [
      {
        targetId: 'home-welcome-card',
        badge: 'Welcome Home',
        title: 'Your BackStory Hub',
        description:
          'Everything starts here—check your progress, discover daily memory sparks, and jump into writing whenever inspiration strikes.',
        placement: 'bottom'
      },
      {
        targetId: 'nav-author',
        badge: 'Top Menu · Author',
        title: 'Write in Your Author Studio',
        description:
          'Open Author anytime to write and organize your life chapters across 22 topics and Info Cards with StoryMate AI, AI Voice narration, and AI Photo Studio.',
        placement: 'bottom'
      },
      {
        targetId: 'nav-photos',
        badge: 'Top Menu · My Photos',
        title: 'Curate & Share Photo Albums',
        description:
          'Organize cherished family photographs into albums, browse All Photos, and share albums with friends and family using the Privacy Shield icon.',
        placement: 'bottom'
      },
      {
        targetId: 'nav-book',
        badge: 'Top Menu · Book Studio',
        title: 'Turn Stories into a Printed Book',
        description:
          'Curate your published stories and Info Card grids into a professionally typeset hardcover or paperback heirloom book, or download a print-ready PDF.',
        placement: 'bottom'
      },
      {
        targetId: 'nav-connections',
        badge: 'Top Menu · Connections',
        title: 'Build Your Personal Circle',
        description:
          'Manage your Connections, organize family and friends into sharing Groups, invite loved ones via Email, and respond to incoming invitations.',
        placement: 'bottom'
      },
      {
        targetId: 'nav-stories',
        badge: 'Top Menu · Stories',
        title: 'Explore Your Stories Feed',
        description:
          'Visit Stories to read, react to, comment on, and listen to published life chapters shared by your circle.',
        placement: 'bottom'
      },
      {
        targetId: 'nav-comms',
        badge: 'Top Menu · Activity',
        title: 'Messaging & Notifications',
        description:
          'Send direct messages to connected members and stay up to date when friends accept invites, comment on chapters, or publish new stories.',
        placement: 'bottom'
      },
      {
        targetId: 'nav-me',
        badge: 'Top Menu · Me',
        title: 'Profile, Account, Security & Privacy',
        description:
          'Open the Me menu to manage My Profile, My Account & Credits, My Security (MFA & Password), My Preferences, My Story Privacy, and Help.',
        placement: 'bottom'
      },
      {
        targetId: 'home-getting-started',
        badge: 'Quick Start',
        title: 'Track Your Onboarding Steps',
        description:
          'Follow this interactive checklist to complete your profile, pick your StoryMate AI co-writer, publish your first story, and invite loved ones.',
        placement: 'bottom'
      },
      {
        targetId: 'home-nav-intro',
        badge: 'Site Guide',
        title: 'Quick Navigation Overview',
        description:
          'Use this compact guide whenever you want a quick reminder of what each main BackStory area does—collapse or hide it anytime.',
        placement: 'bottom'
      },
      {
        targetId: 'home-daily-sparks',
        badge: 'Daily Inspiration',
        title: 'Personalized Memory Prompts',
        description:
          'Explore "Did You Know?" and "Remember When" flashcards tailored to your hometown, era, and milestones—click any prompt to start a story.',
        placement: 'top'
      },
      {
        targetId: 'home-help-center',
        badge: 'Help & Support',
        title: 'Help Center & AI Help Chatbot',
        description:
          'Have a question? Open the Help Center anytime to browse up-to-date FAQs, chat with our interactive Help Assistant, or submit a support ticket.',
        placement: 'left'
      },
      {
        targetId: 'home-early-adopter',
        badge: 'Member Perks',
        title: 'Your Early Adopter Benefits',
        description:
          'Click your Early Adopter badge anytime to view your complimentary starter AI Story, Voice, and Image credits.',
        placement: 'right'
      }
    ]
  },

  author_tour: {
    id: 'author_tour',
    name: 'Author Studio Tour',
    steps: [
      {
        targetId: 'author-story-index',
        badge: '22 Life Topics',
        title: 'Navigate Your Story Index',
        description:
          'Switch between 22 organized life topics—Family, Residencies, Trips, Career, Childhood, and Custom Topics—plus structured Info Card grids for your key milestones.',
        placement: 'right'
      },
      {
        targetId: 'author-story-spark-card',
        badge: 'Story Sparks',
        title: 'Never Face a Blank Page',
        description:
          'Click "Story Ideas" to browse curated writing prompts for this topic. Pick any idea to launch a new draft with an engaging chapter title ready to go.',
        placement: 'bottom'
      },
      {
        targetId: 'author-story-editor',
        badge: 'Story Editor',
        title: 'Write, Collaborate & Publish',
        description:
          'Draft directly or chat with StoryMate AI to shape your memories, add photos, print a Story PDF, adjust sharing via the Privacy Shield icon, and publish when ready.',
        placement: 'top'
      },
      {
        targetId: 'author-voice-panel',
        badge: 'AI Voice',
        title: 'Narrate Stories in Your Own Voice',
        description:
          'Clone your voice (free to enroll and sample) so family and friends can listen to your published life stories narrated aloud.',
        placement: 'left'
      },
      {
        targetId: 'author-ai-photo-panel',
        badge: 'AI Photo Studio',
        title: 'Illustrate Memories Without a Photo',
        description:
          'When you don\'t have a real photograph for a cherished memory, use AI Photo Studio inside the Story Editor to craft 2K images and keepsake animations.',
        placement: 'left'
      }
    ]
  },

  feed_tour: {
    id: 'feed_tour',
    name: 'Story Feed Tour',
    steps: [
      {
        targetId: 'feed-filters',
        badge: 'Smart Filters',
        title: 'Filter Your Story Feed',
        description:
          'Toggle between "My Connections Only" and all shared stories, or control whether stories you\'ve already read stay in place, move to the end, or hide.',
        placement: 'bottom'
      },
      {
        targetId: 'feed-story-card',
        badge: 'Interactive Stories',
        title: 'Read, React, Comment & Listen',
        description:
          'React with expressive emojis, join the conversation in threaded comments, listen to AI voice narrations, or open the full chapter.',
        placement: 'top'
      }
    ]
  },

  connections_tour: {
    id: 'connections_tour',
    name: 'Connections Page Tour',
    steps: [
      {
        targetId: 'connections-menu',
        badge: 'Your Circle',
        title: 'Manage Connections, Groups & Invites',
        description:
          'Switch between your Connections directory, sharing Groups (Family, Friends, Colleagues), incoming Invitations, pending Requests, and Email Invites.',
        placement: 'right'
      },
      {
        targetId: 'connections-search',
        badge: 'Member Search',
        title: 'Find & Filter BackStory Members',
        description:
          'Search by name, city, school, or workplace, refresh proximity sorting, or toggle "My Connections Only" to explore your circle or the wider community.',
        placement: 'bottom'
      },
      {
        targetId: 'connections-results',
        badge: 'Connect, Group & Message',
        title: 'Manage Each Connection Card',
        description:
          'Click BackStory on any card to read their published chapters, or open the 3-dot menu (⋮) in the upper-right corner to update their Privacy Setting / Group or send a direct Message.',
        placement: 'top'
      }
    ]
  },

  profile_tour: {
    id: 'profile_tour',
    name: 'My Profile Tour',
    steps: [
      {
        targetId: 'profile-nav',
        badge: 'Profile Sections',
        title: 'Profile, Display, Legacy & Voice',
        description:
          'Switch between your core Bio details, public Display Settings, trusted Legacy Contacts, and personal AI Voice cloning. (Email, MFA & Password live in My Security under the Me menu.)',
        placement: 'right'
      },
      {
        targetId: 'profile-photo-gallery',
        badge: 'Portrait & Photos',
        title: 'Upload Your Avatar & Photo Gallery',
        description:
          'Crop a favorite portrait for your profile avatar and keep up to 20 cherished photographs in your member gallery.',
        placement: 'bottom'
      },
      {
        targetId: 'profile-demographics',
        badge: 'Life Details',
        title: 'Personalize Your BackStory Profile',
        description:
          'Your name, birth date, hometown, and bio personalize your daily memory sparks and introduce your life story to family and friends.',
        placement: 'top'
      }
    ]
  },

  account_tour: {
    id: 'account_tour',
    name: 'My Account Tour',
    steps: [
      {
        targetId: 'account-nav',
        badge: 'Credit Pools',
        title: 'Story, Voice & Image Credits',
        description:
          'Manage separate credit balances and usage history for AI Story Co-Writing & PDFs, AI Voice Narration, and 2K AI Story Photos.',
        placement: 'right'
      },
      {
        targetId: 'account-balance-card',
        badge: 'Live Balance',
        title: 'Track Your Available Credits',
        description:
          'Your current balance and account status update immediately after every top-up, AI generation, or book PDF export.',
        placement: 'right'
      },
      {
        targetId: 'account-packages',
        badge: 'Instant Top-Up',
        title: 'Choose a Credit Package Anytime',
        description:
          'Select any package to add credits securely via Stripe (Cards, Apple Pay, Google Pay, or Link)—your credits never expire.',
        placement: 'top'
      }
    ]
  },

  preferences_tour: {
    id: 'preferences_tour',
    name: 'My Preferences Tour',
    steps: [
      {
        targetId: 'preferences-nav',
        badge: '3 Personalization Areas',
        title: 'StoryMate, Workspace & Notifications',
        description:
          'Switch between My Story Mate (AI co-writer persona), My Workspace (theme, reading text size, sound effects, cards & tours), and My Notifications (email & in-app alerts).',
        placement: 'right'
      },
      {
        targetId: 'preferences-main-panel',
        badge: 'Auto-Saved',
        title: 'Tailor BackStory to Your Comfort',
        description:
          'Every preference saves automatically—switch color themes, enlarge reading text size, toggle home page cards, or replay guided tours anytime.',
        placement: 'top'
      }
    ]
  },

  privacy_tour: {
    id: 'privacy_tour',
    name: 'My Story Privacy Tour',
    steps: [
      {
        targetId: 'privacy-tabs',
        badge: '3 Audit Views',
        title: 'Inspect Story Access Three Ways',
        description:
          'Switch between By Group (Family, Friends, etc.), By Member, or By Story to audit exactly who can view or comment on your published chapters.',
        placement: 'right'
      },
      {
        targetId: 'privacy-content',
        badge: 'Privacy Shield Control',
        title: 'Look for the Privacy Shield Icon',
        description:
          'Click the Privacy Shield icon on any group, member, or story to change View, View & Comment, or No Access permissions immediately, or print a PDF access summary.',
        placement: 'top'
      }
    ]
  },

  book_studio_tour: {
    id: 'book_studio_tour',
    name: 'Book Studio Tour',
    steps: [
      {
        targetId: 'book-studio-menu',
        badge: 'Manage my Book',
        title: 'Configure, Order & Track Your Book',
        description:
          'Use the Manage my Book menu to move between the Overview, Configure Book (Stories, Info Cards, Cover, Front/Back Matter, Trim Size), Order & Ship Book, and Order Tracking.',
        placement: 'right'
      },
      {
        targetId: 'book-studio-main',
        badge: 'Heirloom Publishing',
        title: 'Curate Published Stories & Info Cards',
        description:
          'Only Published stories appear for printing. Include Info Card summary grids by topic or as an Appendix, preview your cover & chapters live, download a PDF, or print & ship via Lulu Direct.',
        placement: 'top'
      }
    ]
  },

  photobook_tour: {
    id: 'photobook_tour',
    name: 'Photo Book Tour',
    steps: [
      {
        targetId: 'photobook-menu',
        badge: 'Albums & Library',
        title: 'Browse Albums or All Photographs',
        description:
          'Switch between your curated Photo Albums and All Photographs, create new albums, or upload memories directly from your phone or computer.',
        placement: 'right'
      },
      {
        targetId: 'photobook-share-banner',
        badge: 'Album Sharing',
        title: 'Share Albums with Friends & Family',
        description:
          'Look for the Privacy Shield icon on any album (or inside an album\'s 3-dot menu) to choose exactly which groups or connections can view your photos.',
        placement: 'bottom'
      },
      {
        targetId: 'photobook-search',
        badge: 'Quick Search',
        title: 'Find Any Album or Photo Fast',
        description:
          'Filter your albums and photographs instantly by title or caption to locate cherished moments in seconds.',
        placement: 'bottom'
      }
    ]
  }
};
