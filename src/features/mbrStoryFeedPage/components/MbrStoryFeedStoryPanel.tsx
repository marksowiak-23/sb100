/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, Calendar, MapPin, Sparkles, ChevronLeft, ChevronRight, ChevronDown, User, Users, UserCheck,
  Bookmark, CheckCircle2, ThumbsUp, MessageSquare, Send, CornerDownRight, 
  X, MessageCircle, Loader2, Clock, Reply, Pencil, Trash2, Check, Camera, Images, Image as ImageIcon
} from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { playUiSound } from '@/src/services/soundService';
import { resolveMediaUrl, taskApi, MbrStoryLikes, MbrStoryComments, MbrMedia, parseHeaderPhotoStyle } from '@/src/services/api';
import { storyCache } from '@/src/utils/storyCache';

const StoryAudioPlayer = lazy(() => import('@/src/components/StoryAudioPlayer'));

export interface FeedStoryItem {
  mbrStoryId: string;
  mbrStoryTitle: string;
  mbrStoryTitleSub?: string | null;
  mbrStoryContent?: string;
  mbrStoryPublishStatusCd?: string;
  mbrStoryPublishedDate?: string;
  mbrStoryCreatedAt?: string;
  mbrStoryUpdatedAt?: string;
  mbrStoryTypeCd?: string;
  mbrStoryTopicName?: string;
  mbrStoryLayoutCd?: string;
  mbrStoryHeaderPhotoUrl?: string;
  mbrStoryHeaderPhotoCaption?: string;
  mbrStoryHeaderPhotoStyleCd?: string;
  mbrStoryAiVoiceFlag?: boolean;
  authorMbrId: string;
  authorName: string;
  authorLocation?: string;
  authorAvatarUrl?: string;
  authorInitials?: string;
  connectionGrpName?: string;
  isConnection?: boolean;
  isDirectShared?: boolean;
  initialLikes?: MbrStoryLikes[];
  initialComments?: MbrStoryComments[];
  initialMedia?: MbrMedia[];
  publishedTs?: number;
}

export interface ParsedFeedStoryLayout {
  layout: 'default' | 'news_header';
  photoUrl: string;
  caption: string;
  style: 'banner' | 'split';
  bgColor: string;
  cleanContent: string;
}

export function parseFeedStoryLayout(content?: string, storyObj?: Partial<FeedStoryItem>): ParsedFeedStoryLayout {
  let layout: 'default' | 'news_header' = (storyObj?.mbrStoryLayoutCd === 'news_header' || storyObj?.mbrStoryLayoutCd === 'default')
    ? storyObj.mbrStoryLayoutCd
    : 'default';
  let photoUrl = storyObj?.mbrStoryHeaderPhotoUrl || '';
  let caption = storyObj?.mbrStoryHeaderPhotoCaption || '';
  const initialStyleParsed = parseHeaderPhotoStyle(storyObj?.mbrStoryHeaderPhotoStyleCd);
  let style: 'banner' | 'split' = initialStyleParsed.style;
  let bgColor: string = initialStyleParsed.bgColor;
  let cleanContent = content || '';

  const match = cleanContent.match(/<!--story-layout:([\s\S]*?)-->/);
  if (match) {
    try {
      const meta = JSON.parse(match[1]);
      if (!storyObj?.mbrStoryLayoutCd && (meta.layout === 'news_header' || meta.layout === 'default')) {
        layout = meta.layout;
      }
      if (!photoUrl && (meta.headerPhotoUrl || meta.photoUrl)) {
        photoUrl = meta.headerPhotoUrl || meta.photoUrl;
      }
      if (!caption && (meta.headerPhotoCaption || meta.caption)) {
        caption = meta.headerPhotoCaption || meta.caption;
      }
      if (!storyObj?.mbrStoryHeaderPhotoStyleCd && (meta.headerPhotoStyle || meta.style)) {
        const parsedMeta = parseHeaderPhotoStyle(meta.headerPhotoStyle || meta.style);
        style = parsedMeta.style;
        bgColor = parsedMeta.bgColor;
      }
    } catch {}
  }
  // Thoroughly strip all layout comment blocks anywhere in the content
  cleanContent = cleanContent.replace(/<!--story-layout:[\s\S]*?-->\s*/g, '').trim();

  return { layout, photoUrl, caption, style, bgColor, cleanContent };
}

export interface MbrStoryFeedStoryPanelProps {
  key?: string;
  story: FeedStoryItem;
  isFirstCard?: boolean;
  isRead?: boolean;
  onClickReadStory?: (storyId: string, memberId: string) => void;
  onClickViewAuthor?: (memberId: string) => void;
}

const topicBadgeColors: Record<string, { bg: string; text: string; border: string }> = {
  family: { bg: 'bg-rose-50 dark:bg-rose-950/30', text: 'text-rose-700 dark:text-rose-300', border: 'border-rose-200 dark:border-rose-800/40' },
  sbmbrstryfamly: { bg: 'bg-rose-50 dark:bg-rose-950/30', text: 'text-rose-700 dark:text-rose-300', border: 'border-rose-200 dark:border-rose-800/40' },
  residencies: { bg: 'bg-emerald-50 dark:bg-emerald-950/30', text: 'text-emerald-700 dark:text-emerald-300', border: 'border-emerald-200 dark:border-emerald-800/40' },
  sbmbrstryresidence: { bg: 'bg-emerald-50 dark:bg-emerald-950/30', text: 'text-emerald-700 dark:text-emerald-300', border: 'border-emerald-200 dark:border-emerald-800/40' },
  achievements: { bg: 'bg-amber-50 dark:bg-amber-950/30', text: 'text-amber-700 dark:text-amber-300', border: 'border-amber-200 dark:border-amber-800/40' },
  sbmbrstryachievement: { bg: 'bg-amber-50 dark:bg-amber-950/30', text: 'text-amber-700 dark:text-amber-300', border: 'border-amber-200 dark:border-amber-800/40' },
  education: { bg: 'bg-blue-50 dark:bg-blue-950/30', text: 'text-blue-700 dark:text-blue-300', border: 'border-blue-200 dark:border-blue-800/40' },
  sbmbrstryeducation: { bg: 'bg-blue-50 dark:bg-blue-950/30', text: 'text-blue-700 dark:text-blue-300', border: 'border-blue-200 dark:border-blue-800/40' },
  employment: { bg: 'bg-purple-50 dark:bg-purple-950/30', text: 'text-purple-700 dark:text-purple-300', border: 'border-purple-200 dark:border-purple-800/40' },
  sbmbrstryemployment: { bg: 'bg-purple-50 dark:bg-purple-950/30', text: 'text-purple-700 dark:text-purple-300', border: 'border-purple-200 dark:border-purple-800/40' },
  hobbies: { bg: 'bg-teal-50 dark:bg-teal-950/30', text: 'text-teal-700 dark:text-teal-300', border: 'border-teal-200 dark:border-teal-800/40' },
  activities: { bg: 'bg-teal-50 dark:bg-teal-950/30', text: 'text-teal-700 dark:text-teal-300', border: 'border-teal-200 dark:border-teal-800/40' },
  sbmbrstryactivity: { bg: 'bg-teal-50 dark:bg-teal-950/30', text: 'text-teal-700 dark:text-teal-300', border: 'border-teal-200 dark:border-teal-800/40' },
  other: { bg: 'bg-indigo-50 dark:bg-indigo-950/30', text: 'text-indigo-700 dark:text-indigo-300', border: 'border-indigo-200 dark:border-indigo-800/40' },
  custom: { bg: 'bg-indigo-50 dark:bg-indigo-950/30', text: 'text-indigo-700 dark:text-indigo-300', border: 'border-indigo-200 dark:border-indigo-800/40' },
  sbmbrstrycustom: { bg: 'bg-indigo-50 dark:bg-indigo-950/30', text: 'text-indigo-700 dark:text-indigo-300', border: 'border-indigo-200 dark:border-indigo-800/40' },
};

const formatTopicName = (typeCd?: string, topicName?: string): string => {
  if (topicName) return topicName;
  if (!typeCd) return 'Story Chapter';
  const clean = typeCd.toLowerCase().replace('sbmbrstry', '').replace('mbrstry', '');
  if (clean === 'famly' || clean === 'family') return 'Family';
  if (clean === 'residence' || clean === 'residencies') return 'Residencies';
  if (clean === 'achievement' || clean === 'achievements') return 'Achievements';
  if (clean === 'education') return 'Education';
  if (clean === 'employment' || clean === 'career') return 'Employment';
  if (clean === 'activity' || clean === 'activities' || clean === 'hobbies') return 'Hobbies & Activities';
  if (clean === 'sports' || clean === 'sport' || clean === 'athletics') return 'Sports';
  if (clean === 'custom' || clean === 'other') return 'Custom Topic';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
};

const formatDate = (dateStr?: string | null): string => {
  if (!dateStr) return 'Recently Published';
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    }
  } catch {}
  return dateStr;
};

const formatCommentTime = (dateStr?: string | null): string => {
  if (!dateStr) return 'Just now';
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  } catch {}
  return dateStr;
};

interface ReactionConfig {
  code: string;
  label: string;
  emoji: string;
  color: string;
  bgColor: string;
  hoverColor: string;
  badgeColor: string;
}

const REACTION_CONFIGS: Record<string, ReactionConfig> = {
  Like: {
    code: 'Like',
    label: 'Like',
    emoji: '👍',
    color: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-50 dark:bg-blue-950/40',
    hoverColor: 'hover:bg-blue-100 dark:hover:bg-blue-900/60',
    badgeColor: 'bg-blue-500 text-white'
  },
  Love: {
    code: 'Love',
    label: 'Love',
    emoji: '❤️',
    color: 'text-rose-600 dark:text-rose-400',
    bgColor: 'bg-rose-50 dark:bg-rose-950/40',
    hoverColor: 'hover:bg-rose-100 dark:hover:bg-rose-900/60',
    badgeColor: 'bg-rose-500 text-white'
  },
  Care: {
    code: 'Care',
    label: 'Care',
    emoji: '🥰',
    color: 'text-amber-600 dark:text-amber-400',
    bgColor: 'bg-amber-50 dark:bg-amber-950/40',
    hoverColor: 'hover:bg-amber-100 dark:hover:bg-amber-900/60',
    badgeColor: 'bg-amber-500 text-white'
  },
  HaHa: {
    code: 'HaHa',
    label: 'HaHa',
    emoji: '😆',
    color: 'text-yellow-600 dark:text-yellow-400',
    bgColor: 'bg-yellow-50 dark:bg-yellow-950/40',
    hoverColor: 'hover:bg-yellow-100 dark:hover:bg-yellow-900/60',
    badgeColor: 'bg-yellow-500 text-white'
  },
  Wow: {
    code: 'Wow',
    label: 'Wow',
    emoji: '😮',
    color: 'text-amber-500 dark:text-amber-300',
    bgColor: 'bg-amber-50 dark:bg-amber-950/40',
    hoverColor: 'hover:bg-amber-100 dark:hover:bg-amber-900/60',
    badgeColor: 'bg-amber-500 text-white'
  },
  Sad: {
    code: 'Sad',
    label: 'Sad',
    emoji: '😢',
    color: 'text-indigo-600 dark:text-indigo-400',
    bgColor: 'bg-indigo-50 dark:bg-indigo-950/40',
    hoverColor: 'hover:bg-indigo-100 dark:hover:bg-indigo-900/60',
    badgeColor: 'bg-indigo-500 text-white'
  },
  Angry: {
    code: 'Angry',
    label: 'Angry',
    emoji: '😡',
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-50 dark:bg-red-950/40',
    hoverColor: 'hover:bg-red-100 dark:hover:bg-red-900/60',
    badgeColor: 'bg-red-600 text-white'
  }
};

const ORDERED_REACTIONS = ['Like', 'Love', 'Care', 'HaHa', 'Wow', 'Sad', 'Angry'];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const getLoggedInMemberInfo = (): { mbrId: string; mbrName: string } => {
  let mbrId = '';
  let mbrName = '';

  const storedMbr = sessionStorage.getItem('sb_current_mbr') || sessionStorage.getItem('mbr') || sessionStorage.getItem('sandbox_mbr');
  if (storedMbr) {
    try {
      const m = JSON.parse(storedMbr);
      if (m.mbrId) mbrId = m.mbrId;
      const full = `${m.mbrFirstName || ''} ${m.mbrLastName || ''}`.trim();
      if (full) mbrName = full;
    } catch {}
  }

  const storedUser = sessionStorage.getItem('user');
  if (storedUser) {
    try {
      const u = JSON.parse(storedUser);
      if (!mbrId && u.mbrId) mbrId = u.mbrId;
      if (!mbrName) {
        if (u.first_name || u.last_name) {
          mbrName = `${u.first_name || ''} ${u.last_name || ''}`.trim();
        } else if (u.email) {
          mbrName = u.email.split('@')[0];
        }
      }
    } catch {}
  }

  return { 
    mbrId: mbrId || '299da1e4-a233-4333-ab7c-b9ca64b6b7d4', 
    mbrName: mbrName || 'Mark Sowiak' 
  };
};

export interface CommentTreeNode {
  comment: MbrStoryComments;
  children: CommentTreeNode[];
}

interface CommentThreadItemProps {
  key?: React.Key;
  node: CommentTreeNode;
  depth?: number;
  onReply: (comment: MbrStoryComments) => void;
  onUpdateComment: (commentId: string, newContent: string) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
  formatTime: (dt?: string) => string;
  commentMap: Map<string, MbrStoryComments>;
  activeReplyCommentId?: string | null;
  loggedInMbrId?: string;
  loggedInMbrName?: string;
}

function CommentThreadItem({
  node,
  depth = 0,
  onReply,
  onUpdateComment,
  onDeleteComment,
  formatTime,
  commentMap,
  activeReplyCommentId,
  loggedInMbrId,
  loggedInMbrName,
}: CommentThreadItemProps) {
  const { comment, children } = node;
  const parentComment = comment.mbrCommentsParentId ? commentMap.get(comment.mbrCommentsParentId) : null;
  const isRoot = depth === 0;
  const [isExpanded, setIsExpanded] = useState(false);

  // Edit / Delete Local States
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.mbrCommentsContent);
  const [isSaving, setIsSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Author verification: loggedInMbrId equals mbrCommentsMbrId (or fallback match by name for older seeded data)
  const isAuthor = Boolean(
    (loggedInMbrId && comment.mbrCommentsMbrId && comment.mbrCommentsMbrId === loggedInMbrId) ||
    (!comment.mbrCommentsMbrId && loggedInMbrName && comment.mbrCommentsMbrName && comment.mbrCommentsMbrName === loggedInMbrName)
  );

  const handleSaveEdit = async () => {
    if (!editContent.trim() || isSaving) return;
    setIsSaving(true);
    try {
      await onUpdateComment(comment.mbrCommentsId, editContent.trim());
      setIsEditing(false);
    } catch (err) {
      console.error('Failed to update comment:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await onDeleteComment(comment.mbrCommentsId);
    } catch (err) {
      console.error('Failed to delete comment:', err);
      setIsDeleting(false);
    }
  };

  // Compute total nested replies under this node
  const totalReplies = useMemo(() => {
    const countNodeReplies = (currNode: CommentTreeNode): number => {
      let cnt = currNode.children.length;
      for (const ch of currNode.children) {
        cnt += countNodeReplies(ch);
      }
      return cnt;
    };
    return countNodeReplies(node);
  }, [node]);

  // Auto-expand if active reply targets this comment or one of its descendants
  useEffect(() => {
    if (activeReplyCommentId && isRoot) {
      const isTargetInNode = (n: CommentTreeNode): boolean => {
        if (n.comment.mbrCommentsId === activeReplyCommentId) return true;
        return n.children.some(isTargetInNode);
      };
      if (isTargetInNode(node)) {
        setIsExpanded(true);
      }
    }
  }, [activeReplyCommentId, isRoot, node]);

  const avatarGradients = [
    'from-blue-500 to-indigo-600',
    'from-purple-500 to-indigo-600',
    'from-teal-500 to-emerald-600',
    'from-amber-500 to-orange-600',
    'from-rose-500 to-pink-600',
  ];
  const avatarGradient = avatarGradients[depth % avatarGradients.length];

  const isReplyTarget = activeReplyCommentId === comment.mbrCommentsId;

  return (
    <div
      className={
        isRoot
          ? `bg-white dark:bg-slate-800/70 rounded-2xl px-3.5 py-3 border space-y-2 shadow-2xs transition-colors ${
              isReplyTarget
                ? 'border-blue-300 dark:border-blue-700 ring-2 ring-blue-500/20'
                : 'border-stone-200/80 dark:border-slate-700/80 hover:border-stone-300/90 dark:hover:border-slate-600'
            }`
          : `bg-stone-50/80 dark:bg-slate-900/70 rounded-xl px-3 py-2.5 border space-y-1.5 transition-colors ${
              isReplyTarget
                ? 'border-blue-300 dark:border-blue-700 ring-2 ring-blue-500/20'
                : 'border-stone-200/70 dark:border-slate-800'
            }`
      }
    >
      {/* Header with avatar, author name, replying-to metadata, timestamp & actions */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`${
              isRoot ? 'w-7 h-7 text-xs' : 'w-6 h-6 text-[10px]'
            } rounded-full bg-gradient-to-tr ${avatarGradient} text-white font-bold flex items-center justify-center shrink-0 ring-2 ring-white dark:ring-slate-800 shadow-xs`}
          >
            {(comment.mbrCommentsMbrName || 'M').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
            <span
              className={`font-bold ${
                isRoot ? 'text-xs text-slate-900 dark:text-white' : 'text-[11.5px] text-slate-800 dark:text-slate-200'
              } truncate`}
            >
              {comment.mbrCommentsMbrName || 'Member'}
            </span>
            {parentComment && !isRoot && (
              <span className="text-[10.5px] text-blue-600 dark:text-blue-400 font-medium flex items-center gap-0.5 bg-blue-50/80 dark:bg-blue-950/40 px-1.5 py-0.5 rounded-full">
                <CornerDownRight className="w-2.5 h-2.5 inline shrink-0" />
                <span className="font-semibold">@{parentComment.mbrCommentsMbrName || 'Member'}</span>
              </span>
            )}
            <span className="text-[10.5px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
              <Clock className="w-2.5 h-2.5" />
              {formatTime(comment.mbrCommentsPostDt || comment.mbrCommentsCreatedAt)}
            </span>
          </div>
        </div>

        {/* Action Buttons: Edit, Delete, Reply */}
        <div className="flex items-center gap-1 shrink-0">
          {/* If Author: show Edit & Delete actions */}
          {isAuthor && !isEditing && !showDeleteConfirm && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditContent(comment.mbrCommentsContent);
                  setIsEditing(true);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 cursor-pointer px-2 py-0.5 rounded-lg hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
                title="Edit your comment"
              >
                <Pencil className="w-2.5 h-2.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 cursor-pointer px-2 py-0.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                title="Delete your comment"
              >
                <Trash2 className="w-2.5 h-2.5" />
                <span>Delete</span>
              </button>
            </>
          )}

          {/* Delete Inline Confirmation */}
          {showDeleteConfirm && (
            <div className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 rounded-lg px-2 py-0.5 text-[10.5px] animate-in fade-in duration-100">
              <span className="text-rose-700 dark:text-rose-300 font-medium">Delete?</span>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="font-bold text-rose-600 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-200 underline cursor-pointer px-0.5"
              >
                {isDeleting ? '...' : 'Yes'}
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer px-0.5"
              >
                No
              </button>
            </div>
          )}

          {/* Reply Action Button */}
          {!isEditing && (
            <button
              type="button"
              onClick={() => onReply(comment)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 cursor-pointer px-2 py-0.5 rounded-lg bg-blue-50/70 hover:bg-blue-100/80 dark:bg-blue-950/40 dark:hover:bg-blue-900/50 transition-colors"
              title={`Reply to ${comment.mbrCommentsMbrName || 'this comment'}`}
            >
              <Reply className="w-3 h-3" />
              <span>Reply</span>
            </button>
          )}
        </div>
      </div>

      {/* Comment Text Content or Inline Editor */}
      {isEditing ? (
        <div className={`space-y-1.5 ${isRoot ? 'pl-9' : 'pl-8'}`}>
          <textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            rows={2}
            className="w-full resize-none px-3 py-2 text-xs sm:text-[13px] rounded-xl border border-blue-400 dark:border-blue-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSaveEdit();
              } else if (e.key === 'Escape') {
                setIsEditing(false);
              }
            }}
            autoFocus
          />
          <div className="flex items-center gap-1.5 justify-end">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-2.5 py-1 text-[11px] rounded-lg font-medium text-slate-600 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!editContent.trim() || isSaving}
              onClick={handleSaveEdit}
              className="inline-flex items-center gap-1 px-3 py-1 text-[11px] rounded-lg font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white transition-colors cursor-pointer shadow-2xs"
            >
              {isSaving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
              <span>Save</span>
            </button>
          </div>
        </div>
      ) : (
        <p
          className={`text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line ${
            isRoot ? 'pl-9' : 'pl-8'
          }`}
        >
          {comment.mbrCommentsContent}
        </p>
      )}

      {/* Accordion Toggle for Top-Level Comment Replies */}
      {isRoot && children.length > 0 && (
        <div className="pl-9 pt-0.5">
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors cursor-pointer py-0.5 px-2 -ml-2 rounded-lg hover:bg-blue-50/80 dark:hover:bg-blue-950/40"
          >
            <ChevronDown
              className={`w-3 h-3 transition-transform duration-200 ${
                isExpanded ? 'rotate-180 text-blue-700 dark:text-blue-300' : ''
              }`}
            />
            <span>{isExpanded ? 'Hide replies' : `View ${totalReplies} ${totalReplies === 1 ? 'reply' : 'replies'}`}</span>
          </button>
        </div>
      )}

      {/* Nested Child Replies Indented Hierarchically (Rendered if expanded or if sub-branch) */}
      {children.length > 0 && (!isRoot || isExpanded) && (
        <div
          className={`mt-2 pl-3 space-y-2 border-l-2 border-blue-200/80 dark:border-blue-900/60 ${
            isRoot ? 'ml-3' : 'ml-2'
          }`}
        >
          {children.map((childNode) => (
            <CommentThreadItem
              key={childNode.comment.mbrCommentsId}
              node={childNode}
              depth={depth + 1}
              onReply={onReply}
              onUpdateComment={onUpdateComment}
              onDeleteComment={onDeleteComment}
              formatTime={formatTime}
              commentMap={commentMap}
              activeReplyCommentId={activeReplyCommentId}
              loggedInMbrId={loggedInMbrId}
              loggedInMbrName={loggedInMbrName}
            />
          ))}
        </div>
      )}
    </div>
  );
}

const MbrStoryFeedStoryPanel = React.memo(function MbrStoryFeedStoryPanel({
  story,
  isFirstCard = false,
  isRead = false,
  onClickReadStory,
  onClickViewAuthor
}: MbrStoryFeedStoryPanelProps) {
  const topicKey = (story.mbrStoryTypeCd || '').toLowerCase();
  const badgeStyle = topicBadgeColors[topicKey] || {
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-200 dark:border-slate-700'
  };

  const displayTopic = formatTopicName(story.mbrStoryTypeCd, story.mbrStoryTopicName);
  const formattedDate = formatDate(story.mbrStoryPublishedDate || story.mbrStoryUpdatedAt || story.mbrStoryCreatedAt);

  // Compute story layout configuration (Banner / Split Photo Layout vs Default Manuscript)
  const layoutInfo = useMemo(() => {
    return parseFeedStoryLayout(story.mbrStoryContent, story);
  }, [
    story.mbrStoryContent,
    story.mbrStoryLayoutCd,
    story.mbrStoryHeaderPhotoUrl,
    story.mbrStoryHeaderPhotoCaption,
    story.mbrStoryHeaderPhotoStyleCd
  ]);

  // Associated story media & carousel state for photo layout
  const [storyMedia, setStoryMedia] = useState<MbrMedia[]>(() => story.initialMedia || []);
  const [currentPhotoIdx, setCurrentPhotoIdx] = useState(0);

  const handleOpenStory = () => {
    storyCache.set(story.mbrStoryId, story);
    if (story.authorMbrId) {
      storyCache.setAuthorProfile(story.authorMbrId, {
        mbrFirstName: (story.authorName || '').split(' ')[0],
        mbrLastName: (story.authorName || '').split(' ').slice(1).join(' ') || '',
        mbrLivesCityState: story.authorLocation,
        mbrProfilePic: story.authorAvatarUrl
      });
      if (storyMedia && storyMedia.length > 0) {
        storyCache.setMemberMedia(story.authorMbrId, storyMedia);
      }
    }
    onClickReadStory?.(story.mbrStoryId, story.authorMbrId);
  };

  useEffect(() => {
    let isCancelled = false;
    const loadMedia = async () => {
      const list: MbrMedia[] = [];
      const sId = story.mbrStoryId;
      // 1. Sandbox media
      const saved = sessionStorage.getItem('sandbox_media');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            list.push(...parsed.filter((m: MbrMedia) => m.mbrMediaSubordinateId === sId));
          }
        } catch {}
      }
      // 2. If pre-fetched initialMedia is provided by the feed endpoint, merge without making a per-card network request
      if (Array.isArray(story.initialMedia)) {
        for (const m of story.initialMedia) {
          const mPath = m.mbrMediaPath || (m as any).mbrMediaUrl;
          if (!list.some(existing => (existing.mbrMediaId && existing.mbrMediaId === m.mbrMediaId) || (existing.mbrMediaPath && existing.mbrMediaPath === mPath))) {
            list.push(m);
          }
        }
        if (!isCancelled) {
          setStoryMedia(list);
        }
        return;
      }
      // 3. Fallback Live DB media only if story uses photo layout and initialMedia wasn't supplied
      if (story.authorMbrId && layoutInfo.layout === 'news_header') {
        try {
          const apiMedia = await taskApi.getMemberMedia(story.authorMbrId);
          if (Array.isArray(apiMedia)) {
            const matching = apiMedia.filter(m => m.mbrMediaSubordinateId === sId);
            matching.forEach(m => {
              const mPath = m.mbrMediaPath || (m as any).mbrMediaUrl;
              if (!list.some(existing => (existing.mbrMediaId && existing.mbrMediaId === m.mbrMediaId) || (existing.mbrMediaPath && existing.mbrMediaPath === mPath))) {
                list.push(m);
              }
            });
          }
        } catch {}
      }
      if (!isCancelled) {
        setStoryMedia(list);
      }
    };
    loadMedia();
    return () => { isCancelled = true; };
  }, [story.mbrStoryId, story.authorMbrId, story.initialMedia, layoutInfo.layout]);

  // Pre-resolved audio media for StoryAudioPlayer (eliminates per-card audio media request)
  const storyAudioMedia = useMemo<MbrMedia | null | undefined>(() => {
    const isAudio = (m: MbrMedia) =>
      Boolean(
        m.mbrMediaSubordinateId === story.mbrStoryId &&
        (
          (m.mbrMediaMimeType && m.mbrMediaMimeType.toLowerCase().startsWith('audio/')) ||
          (m.mbrMediaOriginalFilename && (m.mbrMediaOriginalFilename.toLowerCase().endsWith('.mp3') || m.mbrMediaOriginalFilename.toLowerCase().endsWith('.wav'))) ||
          (m.mbrMediaDescription && m.mbrMediaDescription.toLowerCase().includes('narration'))
        )
      );
    const found = storyMedia.find(isAudio);
    if (found) return found;
    if (Array.isArray(story.initialMedia)) return null;
    return undefined;
  }, [storyMedia, story.initialMedia, story.mbrStoryId]);

  // Combined carousel photos: primary photo first, followed by other associated story photos
  const carouselPhotos = useMemo<{ url: string; caption?: string }[]>(() => {
    const items: { url: string; caption?: string }[] = [];
    const seenUrls = new Set<string>();

    const cleanDesc = (desc?: string) => {
      if (!desc) return '';
      return desc.trim().toLowerCase() === 'enter a description' ? '' : desc;
    };

    const primaryUrl = layoutInfo.photoUrl;
    if (primaryUrl) {
      seenUrls.add(primaryUrl);
      const matchingMedia = storyMedia.find(m => (m.mbrMediaPath || (m as any).mbrMediaUrl) === primaryUrl);
      items.push({
        url: primaryUrl,
        caption: layoutInfo.caption || cleanDesc(matchingMedia?.mbrMediaDescription) || (matchingMedia as any)?.mbrMediaDesc || ''
      });
    }

    for (const m of storyMedia) {
      const isAudio =
        (m.mbrMediaMimeType && m.mbrMediaMimeType.toLowerCase().startsWith('audio/')) ||
        (m.mbrMediaOriginalFilename && (m.mbrMediaOriginalFilename.toLowerCase().endsWith('.mp3') || m.mbrMediaOriginalFilename.toLowerCase().endsWith('.wav')));
      if (isAudio) continue;
      const u = m.mbrMediaPath || (m as any).mbrMediaUrl || '';
      if (u && !seenUrls.has(u)) {
        seenUrls.add(u);
        items.push({
          url: u,
          caption: cleanDesc(m.mbrMediaDescription) || (m as any)?.mbrMediaDesc || ''
        });
      }
    }

    return items;
  }, [layoutInfo.photoUrl, layoutInfo.caption, storyMedia]);

  const activePhoto = useMemo(() => {
    if (carouselPhotos.length === 0) {
      return { url: layoutInfo.photoUrl, caption: layoutInfo.caption };
    }
    const safeIdx = (currentPhotoIdx >= 0 && currentPhotoIdx < carouselPhotos.length) ? currentPhotoIdx : 0;
    return carouselPhotos[safeIdx];
  }, [carouselPhotos, currentPhotoIdx, layoutInfo.photoUrl, layoutInfo.caption]);

  const handlePrevPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (carouselPhotos.length <= 1) return;
    setCurrentPhotoIdx(prev => (prev > 0 ? prev - 1 : carouselPhotos.length - 1));
  };

  const handleNextPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (carouselPhotos.length <= 1) return;
    setCurrentPhotoIdx(prev => (prev < carouselPhotos.length - 1 ? prev + 1 : 0));
  };

  const handleSelectCarouselIndex = (targetIdx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (targetIdx >= 0 && targetIdx < carouselPhotos.length) {
      setCurrentPhotoIdx(targetIdx);
    }
  };

  const { mbrId: loggedInMbrId, mbrName: loggedInMbrName } = useMemo(() => getLoggedInMemberInfo(), []);

  // --- Reaction / Likes State ---
  const [likes, setLikes] = useState<MbrStoryLikes[]>(() => story.initialLikes || []);
  const [userReaction, setUserReaction] = useState<MbrStoryLikes | null>(() => {
    if (Array.isArray(story.initialLikes)) {
      return story.initialLikes.find((l) => l.mbrLikesMbrId === loggedInMbrId) || null;
    }
    return null;
  });
  const [showReactionsPopup, setShowReactionsPopup] = useState(false);
  const [hoveredReactionCd, setHoveredReactionCd] = useState<string | null>(null);
  const [isLiking, setIsLiking] = useState(false);
  const hideTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reactionContainerRef = useRef<HTMLDivElement | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');

  // --- Comments State & Dialog Box ---
  const [comments, setComments] = useState<MbrStoryComments[]>(() => story.initialComments || []);
  const [isCommentModalOpen, setIsCommentModalOpen] = useState(false);
  const [newCommentContent, setNewCommentContent] = useState('');
  const [replyToComment, setReplyToComment] = useState<MbrStoryComments | null>(null);
  const [isPostingComment, setIsPostingComment] = useState(false);
  const commentsEndRef = useRef<HTMLDivElement | null>(null);
  const commentInputRef = useRef<HTMLTextAreaElement | null>(null);

  // Fetch likes on mount only if not pre-supplied by the feed
  useEffect(() => {
    if (Array.isArray(story.initialLikes)) {
      setLikes(story.initialLikes);
      const mine = story.initialLikes.find((l) => l.mbrLikesMbrId === loggedInMbrId);
      setUserReaction(mine || null);
      return;
    }
    let isCancelled = false;
    const loadLikes = async () => {
      if (!UUID_REGEX.test(story.mbrStoryId)) {
        return;
      }
      try {
        const fetchedLikes = await taskApi.getMemberStoryLikes({ mbrStoryId: story.mbrStoryId });
        if (isCancelled) return;
        setLikes(fetchedLikes || []);
        const mine = (fetchedLikes || []).find((l) => l.mbrLikesMbrId === loggedInMbrId);
        setUserReaction(mine || null);
      } catch (err) {
        console.warn('Could not load likes for story:', story.mbrStoryId, err);
      }
    };
    loadLikes();
    return () => {
      isCancelled = true;
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
    };
  }, [story.mbrStoryId, story.initialLikes, loggedInMbrId]);

  // Fetch comments on mount only if not pre-supplied by the feed
  useEffect(() => {
    if (Array.isArray(story.initialComments)) {
      setComments(story.initialComments);
      return;
    }
    let isCancelled = false;
    const loadComments = async () => {
      if (!UUID_REGEX.test(story.mbrStoryId)) return;
      try {
        const fetchedComments = await taskApi.getStoryComments({ mbrStoryId: story.mbrStoryId });
        if (!isCancelled) {
          setComments(fetchedComments || []);
        }
      } catch (err) {
        console.warn('Could not load comments for story:', story.mbrStoryId, err);
      }
    };
    loadComments();
    return () => {
      isCancelled = true;
    };
  }, [story.mbrStoryId, story.initialComments]);

  // Dismiss reactions popup when tapping outside or pressing Escape
  useEffect(() => {
    if (!showReactionsPopup) return;
    const handleOutsidePointerDown = (event: PointerEvent) => {
      if (
        reactionContainerRef.current &&
        !reactionContainerRef.current.contains(event.target as Node)
      ) {
        setShowReactionsPopup(false);
        setHoveredReactionCd(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowReactionsPopup(false);
        setHoveredReactionCd(null);
      }
    };
    document.addEventListener('pointerdown', handleOutsidePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showReactionsPopup]);

  const isTouchOrMobileViewport = () => {
    if (typeof window === 'undefined') return false;
    return (
      lastPointerTypeRef.current === 'touch' ||
      lastPointerTypeRef.current === 'pen' ||
      window.matchMedia('(hover: none)').matches ||
      window.innerWidth < 768
    );
  };

  const handleMouseEnter = () => {
    if (typeof window !== 'undefined' && (window.matchMedia('(hover: none)').matches || window.innerWidth < 768)) {
      return;
    }
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
    setShowReactionsPopup(true);
  };

  const handleMouseLeave = () => {
    if (typeof window !== 'undefined' && (window.matchMedia('(hover: none)').matches || window.innerWidth < 768)) {
      return;
    }
    hideTimeoutRef.current = setTimeout(() => {
      setShowReactionsPopup(false);
      setHoveredReactionCd(null);
    }, 300);
  };

  const handleSelectReaction = async (reactionCd: string) => {
    if (isLiking) return;
    setIsLiking(true);
    setShowReactionsPopup(false);
    setHoveredReactionCd(null);

    const isDbReady = UUID_REGEX.test(story.mbrStoryId) && UUID_REGEX.test(loggedInMbrId);

    try {
      if (userReaction && userReaction.mbrStoryLikesCd === reactionCd) {
        // User clicked the same reaction -> Undo / Delete!
        const targetId = userReaction.mbrStoryLikesId;
        setUserReaction(null);
        setLikes((prev) => prev.filter((l) => l.mbrStoryLikesId !== targetId));

        if (isDbReady && UUID_REGEX.test(targetId)) {
          await taskApi.deleteMemberStoryLike(targetId);
        }
      } else if (userReaction) {
        // User clicked a different reaction -> Update!
        const targetId = userReaction.mbrStoryLikesId;
        const optimistic: MbrStoryLikes = {
          ...userReaction,
          mbrStoryLikesCd: reactionCd,
          mbrLikesMbrName: loggedInMbrName,
          mbrStoryLikesUpdatedAt: new Date().toISOString()
        };
        setUserReaction(optimistic);
        setLikes((prev) => prev.map((l) => (l.mbrStoryLikesId === targetId ? optimistic : l)));

        if (isDbReady && UUID_REGEX.test(targetId)) {
          const updated = await taskApi.updateMemberStoryLike(targetId, {
            mbrStoryLikesCd: reactionCd,
            mbrLikesMbrName: loggedInMbrName
          });
          setUserReaction(updated);
          setLikes((prev) => prev.map((l) => (l.mbrStoryLikesId === targetId ? updated : l)));
        }
      } else {
        // User clicked a new reaction -> Create!
        const optimisticId = `like-temp-${Date.now()}`;
        const optimistic: MbrStoryLikes = {
          mbrStoryLikesId: optimisticId,
          mbrStoryId: story.mbrStoryId,
          mbrStoryLikesCd: reactionCd,
          mbrLikesMbrId: loggedInMbrId,
          mbrLikesMbrName: loggedInMbrName,
          mbrStoryLikesCreatedAt: new Date().toISOString(),
          mbrStoryLikesUpdatedAt: new Date().toISOString()
        };
        setUserReaction(optimistic);
        setLikes((prev) => [optimistic, ...prev]);

        if (isDbReady) {
          const created = await taskApi.createMemberStoryLike({
            mbrStoryId: story.mbrStoryId,
            mbrStoryLikesCd: reactionCd,
            mbrLikesMbrId: loggedInMbrId,
            mbrLikesMbrName: loggedInMbrName,
          });
          setUserReaction(created);
          setLikes((prev) => prev.map((l) => (l.mbrStoryLikesId === optimisticId ? created : l)));
        }
      }
    } catch (err) {
      console.error('Error updating story like:', err);
    } finally {
      setIsLiking(false);
    }
  };

  const handleMainButtonClick = () => {
    // On mobile / touch viewports, tapping the Like button toggles the emotion picker
    // so users can easily choose or change their reaction without needing hover.
    if (isTouchOrMobileViewport()) {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
        hideTimeoutRef.current = null;
      }
      setShowReactionsPopup((prev) => !prev);
      return;
    }
    if (userReaction) {
      // Toggle off / Undo
      handleSelectReaction(userReaction.mbrStoryLikesCd);
    } else {
      // Default to 'Like'
      handleSelectReaction('Like');
    }
  };

  const handlePostComment = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newCommentContent.trim() || isPostingComment) return;

    const trimmed = newCommentContent.trim();
    setIsPostingComment(true);

    const isDbReady = UUID_REGEX.test(story.mbrStoryId);
    const optimisticId = `comm-temp-${Date.now()}`;
    const parentId = replyToComment ? replyToComment.mbrCommentsId : null;

    const optimistic: MbrStoryComments = {
      mbrCommentsId: optimisticId,
      mbrStoryId: story.mbrStoryId,
      mbrCommentsContent: trimmed,
      mbrCommentsParentId: parentId,
      mbrCommentsMbrId: loggedInMbrId,
      mbrCommentsMbrName: loggedInMbrName,
      mbrCommentsPostDt: new Date().toISOString(),
      mbrCommentsCreatedAt: new Date().toISOString(),
      mbrCommentsUpdatedAt: new Date().toISOString()
    };

    setComments((prev) => [...prev, optimistic]);
    setNewCommentContent('');
    setReplyToComment(null);

    try {
      if (isDbReady) {
        const created = await taskApi.createStoryComment({
          mbrStoryId: story.mbrStoryId,
          mbrCommentsContent: trimmed,
          mbrCommentsParentId: parentId || undefined,
          mbrCommentsMbrId: loggedInMbrId || undefined,
          mbrCommentsMbrName: loggedInMbrName
        });
        setComments((prev) => prev.map((c) => (c.mbrCommentsId === optimisticId ? created : c)));
      }
      setTimeout(() => {
        commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      playUiSound('COMMENT_POST');
    } catch (err) {
      console.error('Failed to post comment:', err);
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleUpdateComment = async (commentId: string, newContent: string) => {
    setComments((prev) =>
      prev.map((c) =>
        c.mbrCommentsId === commentId
          ? { ...c, mbrCommentsContent: newContent, mbrCommentsUpdatedAt: new Date().toISOString() }
          : c
      )
    );
    if (UUID_REGEX.test(story.mbrStoryId) && UUID_REGEX.test(commentId)) {
      try {
        await taskApi.updateStoryComment(commentId, { mbrCommentsContent: newContent });
      } catch (err) {
        console.error('Failed to update comment in backend:', err);
      }
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    const getDescendantIds = (targetId: string, list: MbrStoryComments[]): Set<string> => {
      const ids = new Set<string>([targetId]);
      let added = true;
      while (added) {
        added = false;
        for (const c of list) {
          if (c.mbrCommentsParentId && ids.has(c.mbrCommentsParentId) && !ids.has(c.mbrCommentsId)) {
            ids.add(c.mbrCommentsId);
            added = true;
          }
        }
      }
      return ids;
    };

    const toRemove = getDescendantIds(commentId, comments);
    setComments((prev) => prev.filter((c) => !toRemove.has(c.mbrCommentsId)));
    if (UUID_REGEX.test(story.mbrStoryId) && UUID_REGEX.test(commentId)) {
      try {
        await taskApi.deleteStoryComment(commentId);
      } catch (err) {
        console.error('Failed to delete comment in backend:', err);
      }
    }
  };

  const handleInitiateReply = (comment: MbrStoryComments) => {
    setReplyToComment(comment);
    commentInputRef.current?.focus();
  };

  const activeReactionConfig = userReaction?.mbrStoryLikesCd
    ? REACTION_CONFIGS[userReaction.mbrStoryLikesCd] || REACTION_CONFIGS.Like
    : null;

  // Organize comments into a lookup map and hierarchical tree
  const commentMap = useMemo(() => {
    const map = new Map<string, MbrStoryComments>();
    comments.forEach((c) => {
      map.set(c.mbrCommentsId, c);
    });
    return map;
  }, [comments]);

  const commentTree = useMemo<CommentTreeNode[]>(() => {
    const nodeMap = new Map<string, CommentTreeNode>();
    const roots: CommentTreeNode[] = [];

    // Initialize all nodes
    comments.forEach((c) => {
      nodeMap.set(c.mbrCommentsId, { comment: c, children: [] });
    });

    // Link parents and children
    comments.forEach((c) => {
      const node = nodeMap.get(c.mbrCommentsId)!;
      if (c.mbrCommentsParentId && nodeMap.has(c.mbrCommentsParentId)) {
        nodeMap.get(c.mbrCommentsParentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    });

    return roots;
  }, [comments]);

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className={`bg-white dark:bg-slate-900 border rounded-2xl p-3.5 sm:px-5 sm:py-4 shadow-sm hover:shadow-md transition-shadow relative overflow-visible group ${
        isRead
          ? 'border-emerald-200/80 dark:border-emerald-800/50 bg-emerald-50/20 dark:bg-emerald-950/10'
          : 'border-slate-200/80 dark:border-slate-800'
      }`}
    >
      {/* Top Accent Line */}
      <div className="absolute inset-x-0 top-0 h-4 overflow-hidden rounded-t-2xl pointer-events-none">
        <div
          className={`h-1 w-full transition-opacity ${
            isRead
              ? 'bg-emerald-500 opacity-90'
              : 'bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-60 group-hover:opacity-100'
          }`}
        />
      </div>

      {/* Header: Author Info & Connection Metadata */}
      <div className="flex items-start justify-between gap-2 sm:gap-3 mb-2.5 sm:mb-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {/* Author Avatar */}
          <button
            type="button"
            onClick={() => (onClickViewAuthor ? onClickViewAuthor(story.authorMbrId) : onClickReadStory?.(story.mbrStoryId, story.authorMbrId))}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden bg-gradient-to-tr from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800 border-2 border-white dark:border-slate-800 shadow-sm flex items-center justify-center shrink-0 hover:ring-2 hover:ring-blue-500/50 transition-all focus:outline-none cursor-pointer"
            title={`View ${story.authorName}'s backstory`}
          >
            {story.authorAvatarUrl ? (
              <img
                src={story.authorAvatarUrl}
                alt={story.authorName}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            ) : (
              <span className="font-bold text-slate-600 dark:text-slate-300 text-xs sm:text-sm">
                {story.authorInitials || story.authorName.charAt(0) || 'M'}
              </span>
            )}
          </button>

          {/* Author Name & Subtext */}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap leading-tight">
              <button
                type="button"
                onClick={() => (onClickViewAuthor ? onClickViewAuthor(story.authorMbrId) : onClickReadStory?.(story.mbrStoryId, story.authorMbrId))}
                className="font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 text-sm sm:text-[15px] transition-colors truncate text-left cursor-pointer"
              >
                {story.authorName}
              </button>

              {story.connectionGrpName && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                  {story.isDirectShared ? (
                    <UserCheck className="w-3 h-3 text-indigo-500 shrink-0" />
                  ) : (
                    <Users className="w-3 h-3 text-blue-500 shrink-0" />
                  )}
                  {story.connectionGrpName}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5 flex-wrap">
              {story.authorLocation && (
                <span className="flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                  <span className="truncate">{story.authorLocation}</span>
                </span>
              )}
              {story.authorLocation && <span className="text-slate-300 dark:text-slate-600">•</span>}
              <span className="flex items-center gap-1 shrink-0">
                <Calendar className="w-3 h-3 shrink-0 text-slate-400" />
                {formattedDate}
              </span>
            </div>
          </div>
        </div>

        {/* Right Header: Topic Badge & Read Status */}
        <div className="flex items-center gap-1 shrink-0">
          <span
            className={`text-[11px] font-semibold ${badgeStyle.text} whitespace-nowrap`}
          >
            Topic : {displayTopic}
          </span>

          {isRead && (
            <span
              className="p-0.5 text-emerald-600 dark:text-emerald-400"
              title="You have read this story"
            >
              <CheckCircle2 className="w-4 h-4" />
            </span>
          )}
        </div>
      </div>

      {/* --- STORY PRESENTATION: PHOTO LAYOUT (BANNER OR SPLIT) vs DEFAULT MANUSCRIPT --- */}
      {layoutInfo.layout === 'news_header' && (activePhoto.url || layoutInfo.photoUrl) ? (
        layoutInfo.style === 'banner' ? (
          /* HERO BANNER PHOTO LAYOUT */
          <div className="flex flex-col gap-2 mb-2.5">
            {/* Hero Image */}
            <div 
              onClick={handleOpenStory}
              style={{ backgroundColor: layoutInfo.bgColor }}
              className="relative w-full rounded-xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-sm max-h-[260px] sm:max-h-[300px] group/photo cursor-pointer"
            >
              <img
                src={resolveMediaUrl(activePhoto.url || layoutInfo.photoUrl)}
                alt={activePhoto.caption || layoutInfo.caption || story.mbrStoryTitle}
                loading={isFirstCard ? 'eager' : 'lazy'}
                decoding="async"
                className="w-full h-[180px] sm:h-[220px] md:h-[260px] object-cover transition-transform duration-500 group-hover/photo:scale-[1.02]"
              />

              {/* Carousel controls if more than 1 picture associated with story */}
              {carouselPhotos.length > 1 && (
                <>
                  {/* Previous Button */}
                  <button
                    type="button"
                    onClick={handlePrevPhoto}
                    aria-label="Previous photo"
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 hover:bg-black/85 text-white backdrop-blur-xs transition-all shadow-md opacity-80 group-hover/photo:opacity-100 cursor-pointer z-10 hover:scale-105 active:scale-95"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  {/* Next Button */}
                  <button
                    type="button"
                    onClick={handleNextPhoto}
                    aria-label="Next photo"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 hover:bg-black/85 text-white backdrop-blur-xs transition-all shadow-md opacity-80 group-hover/photo:opacity-100 cursor-pointer z-10 hover:scale-105 active:scale-95"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  {/* Indicator badge */}
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-[10.5px] font-mono text-white font-bold shadow-xs z-10">
                    <Images className="w-3 h-3 text-amber-400" />
                    <span>{currentPhotoIdx + 1} / {carouselPhotos.length}</span>
                  </div>

                  {/* Dot navigation */}
                  <div className={`absolute ${activePhoto.caption ? 'bottom-10' : 'bottom-2.5'} left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10`}>
                    {carouselPhotos.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={(e) => handleSelectCarouselIndex(idx, e)}
                        className={`rounded-full transition-all cursor-pointer ${
                          idx === currentPhotoIdx
                            ? 'bg-amber-400 w-4 h-1.5 shadow-xs'
                            : 'bg-white/60 hover:bg-white w-1.5 h-1.5'
                        }`}
                        aria-label={`Go to photo ${idx + 1}`}
                      />
                    ))}
                  </div>
                </>
              )}

              {activePhoto.caption && (
                <div className="px-3 py-1.5 bg-slate-900/85 backdrop-blur-xs text-white text-[11.5px] font-sans flex items-center border-t border-white/10">
                  <span className="italic flex items-center gap-1.5 text-slate-200 truncate">
                    <Camera className="w-3 h-3 text-amber-400 shrink-0" />
                    <span className="truncate">{activePhoto.caption}</span>
                  </span>
                </div>
              )}
            </div>

            {/* Story Title */}
            <h3
              onClick={handleOpenStory}
              className="font-serif text-lg sm:text-xl font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer leading-snug tracking-tight"
            >
              {story.mbrStoryTitle}
            </h3>
            {story.mbrStoryTitleSub && (
              <p className="font-serif text-sm italic text-slate-500 dark:text-slate-300 leading-snug -mt-1">
                {story.mbrStoryTitleSub}
              </p>
            )}

            {/* Narrative Excerpt */}
            {layoutInfo.cleanContent && (
              <p className="text-slate-700 dark:text-slate-200 font-serif text-[14.5px] sm:text-[15px] leading-[1.6] line-clamp-3 whitespace-pre-line font-normal">
                {layoutInfo.cleanContent}
              </p>
            )}
          </div>
        ) : (
          /* SIDE-BY-SIDE SPLIT PHOTO LAYOUT */
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 mb-2.5 items-start">
            <div className="md:col-span-7 flex flex-col justify-start gap-1.5">
              <h3
                onClick={handleOpenStory}
                className="font-serif text-lg sm:text-xl font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer leading-snug tracking-tight"
              >
                {story.mbrStoryTitle}
              </h3>
              {story.mbrStoryTitleSub && (
                <p className="font-serif text-sm italic text-slate-500 dark:text-slate-300 leading-snug">
                  {story.mbrStoryTitleSub}
                </p>
              )}

              {activePhoto.caption && (
                <div className="px-2.5 py-1.5 bg-amber-50/70 dark:bg-amber-950/30 border-l-2 border-amber-500 rounded-r-lg text-[11.5px] font-serif italic text-amber-900 dark:text-amber-200">
                  “{activePhoto.caption}”
                </div>
              )}

              {layoutInfo.cleanContent && (
                <p className="text-slate-700 dark:text-slate-200 font-serif text-[14px] sm:text-[14.5px] leading-[1.55] line-clamp-3 sm:line-clamp-4 whitespace-pre-line font-normal">
                  {layoutInfo.cleanContent}
                </p>
              )}
            </div>

            <div 
              onClick={handleOpenStory}
              className="md:col-span-5 flex flex-col gap-1 cursor-pointer group/split"
            >
              <div
                style={{ backgroundColor: layoutInfo.bgColor }}
                className="relative rounded-xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-sm max-h-[195px]"
              >
                <img
                  src={resolveMediaUrl(activePhoto.url || layoutInfo.photoUrl)}
                  alt={activePhoto.caption || layoutInfo.caption || story.mbrStoryTitle}
                  loading={isFirstCard ? 'eager' : 'lazy'}
                  decoding="async"
                  className="w-full h-full max-h-[185px] object-cover transition-transform duration-500 group-hover/split:scale-[1.02]"
                />

                {/* Carousel controls if more than 1 picture associated with story */}
                {carouselPhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrevPhoto}
                      aria-label="Previous photo"
                      className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 hover:bg-black/85 text-white backdrop-blur-xs transition-all shadow-md opacity-80 group-hover/split:opacity-100 cursor-pointer z-10 hover:scale-105 active:scale-95"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={handleNextPhoto}
                      aria-label="Next photo"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 hover:bg-black/85 text-white backdrop-blur-xs transition-all shadow-md opacity-80 group-hover/split:opacity-100 cursor-pointer z-10 hover:scale-105 active:scale-95"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-[10px] font-mono text-white font-bold z-10">
                      <span>{currentPhotoIdx + 1} / {carouselPhotos.length}</span>
                    </div>

                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
                      {carouselPhotos.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={(e) => handleSelectCarouselIndex(idx, e)}
                          className={`rounded-full transition-all cursor-pointer ${
                            idx === currentPhotoIdx
                              ? 'bg-amber-400 w-3.5 h-1.5 shadow-xs'
                              : 'bg-white/60 hover:bg-white w-1.5 h-1.5'
                          }`}
                          aria-label={`Go to photo ${idx + 1}`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
              {activePhoto.caption && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-serif italic px-1 text-center truncate">
                  {activePhoto.caption}
                </p>
              )}
            </div>
          </div>
        )
      ) : (
        /* DEFAULT CLASSIC MANUSCRIPT LAYOUT */
        <>
          <h3
            onClick={handleOpenStory}
            className="font-serif text-lg sm:text-[19px] font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors cursor-pointer mb-1.5 leading-snug tracking-tight"
          >
            {story.mbrStoryTitle}
          </h3>
          {story.mbrStoryTitleSub && (
            <p className="font-serif text-sm italic text-slate-500 dark:text-slate-300 leading-snug -mt-1 mb-1.5">
              {story.mbrStoryTitleSub}
            </p>
          )}

          {layoutInfo.cleanContent && (
            <p className="text-slate-700 dark:text-slate-200 font-serif text-[14.5px] sm:text-[15px] leading-[1.6] line-clamp-3 sm:line-clamp-4 mb-2.5 whitespace-pre-line font-normal">
              {layoutInfo.cleanContent}
            </p>
          )}
        </>
      )}

      {/* Card Action Footer */}
      <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
        {/* Left Side: Thumbs Up / Reaction Trigger & Summary + Comment Button */}
        <div className="flex items-center gap-1.5 sm:gap-2 relative flex-wrap">
          {/* Reaction Trigger Button Container */}
          <div
            ref={reactionContainerRef}
            className="relative inline-flex items-center"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            {/* Animated Pop-up Reactions Row */}
            <AnimatePresence>
              {showReactionsPopup && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.92 }}
                  transition={{ type: 'spring', damping: 24, stiffness: 380 }}
                  onMouseEnter={handleMouseEnter}
                  onMouseLeave={handleMouseLeave}
                  role="menu"
                  aria-label="Choose a reaction"
                  className="absolute bottom-full left-0 mb-2.5 z-50 bg-white/98 dark:bg-slate-800/98 backdrop-blur-md border border-slate-200/90 dark:border-slate-700 shadow-2xl rounded-2xl sm:rounded-full px-1.5 py-1.5 sm:px-2 sm:py-1.5 flex items-center gap-0.5 sm:gap-1.5 max-w-[calc(100vw-2rem)]"
                >
                  {ORDERED_REACTIONS.map((cd) => {
                    const config = REACTION_CONFIGS[cd];
                    const isSelected = userReaction?.mbrStoryLikesCd === cd;

                    return (
                      <motion.button
                        key={cd}
                        type="button"
                        role="menuitem"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectReaction(cd);
                        }}
                        onMouseEnter={() => setHoveredReactionCd(cd)}
                        onMouseLeave={() => setHoveredReactionCd(null)}
                        whileHover={{ scale: 1.25, y: -3 }}
                        whileTap={{ scale: 0.92 }}
                        transition={{ type: 'spring', stiffness: 450, damping: 18 }}
                        className={`relative min-w-[40px] sm:min-w-0 px-1 py-1 sm:p-1.5 rounded-xl sm:rounded-full flex flex-col sm:flex-row items-center justify-center gap-0.5 transition-all cursor-pointer touch-manipulation ${
                          isSelected
                            ? 'bg-blue-100 dark:bg-blue-900/60 ring-2 ring-blue-500'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-700 active:bg-slate-100 dark:active:bg-slate-700'
                        }`}
                        title={isSelected ? `${config.label} (Tap to remove)` : config.label}
                      >
                        <span className="text-[22px] sm:text-xl leading-none select-none filter drop-shadow-xs">
                          {config.emoji}
                        </span>
                        <span className="sm:hidden text-[9px] font-semibold leading-none text-slate-600 dark:text-slate-300 select-none">
                          {config.label}
                        </span>

                        {/* Animated Tooltip Label on Desktop Hover */}
                        <AnimatePresence>
                          {hoveredReactionCd === cd && (
                            <motion.span
                              initial={{ opacity: 0, y: 4, scale: 0.8 }}
                              animate={{ opacity: 1, y: -24, scale: 1 }}
                              exit={{ opacity: 0, y: 4, scale: 0.8 }}
                              transition={{ duration: 0.12 }}
                              className="hidden sm:inline-block absolute pointer-events-none px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-md whitespace-nowrap z-50"
                            >
                              {config.label}
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </motion.button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Main Reaction Button */}
            <button
              type="button"
              onPointerDown={(e) => {
                lastPointerTypeRef.current = e.pointerType;
              }}
              onClick={handleMainButtonClick}
              disabled={isLiking}
              aria-label={activeReactionConfig ? activeReactionConfig.label : 'Like'}
              aria-haspopup="menu"
              aria-expanded={showReactionsPopup}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-2 sm:py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer border touch-manipulation ${
                activeReactionConfig
                  ? `${activeReactionConfig.bgColor} ${activeReactionConfig.color} border-slate-200 dark:border-slate-700 shadow-xs font-bold`
                  : 'bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700/80 hover:text-blue-600 dark:hover:text-blue-400 shadow-2xs'
              }`}
              title={
                activeReactionConfig
                  ? `Reacted with ${activeReactionConfig.label} (Click to undo)${likes.length > 0 ? ` • Liked by: ${likes.map(l => l.mbrLikesMbrName || 'Member').join(', ')}` : ''}`
                  : `Like this story (Hover for more reactions)${likes.length > 0 ? ` • Liked by: ${likes.map(l => l.mbrLikesMbrName || 'Member').join(', ')}` : ''}`
              }
            >
              {activeReactionConfig ? (
                <span className="text-sm leading-none">{activeReactionConfig.emoji}</span>
              ) : (
                <ThumbsUp className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 group-hover:text-blue-600 transition-colors" />
              )}
              {likes.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60">
                  {likes.length}
                </span>
              )}
            </button>
          </div>

          {/* Comment Trigger Button */}
          <button
            type="button"
            onClick={() => setIsCommentModalOpen(true)}
            aria-label="Comments"
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer border bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700/80 hover:text-blue-600 dark:hover:text-blue-400 shadow-2xs"
            title="Read full story and join the conversation"
          >
            <MessageSquare className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
            {comments.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60">
                {comments.length}
              </span>
            )}
          </button>
        </div>

        {/* Right Side: Audio Narration + Read Full Story Button */}
        <div className="flex items-center gap-2 flex-wrap justify-end">
          {story.mbrStoryAiVoiceFlag === true && layoutInfo.cleanContent && (
            <Suspense fallback={null}>
              <StoryAudioPlayer
                text={`${story.mbrStoryTitle}. ${layoutInfo.cleanContent}`}
                storyId={story.mbrStoryId}
                title={story.mbrStoryTitle}
                variant="inline-button"
                initialAudioMedia={storyAudioMedia}
                authorMbrId={story.authorMbrId}
              />
            </Suspense>
          )}

          <button
            type="button"
            onClick={handleOpenStory}
            className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-colors focus:outline-none cursor-pointer ${
              isRead
                ? 'bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/40'
                : 'bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-900/40 text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-300'
            }`}
          >
            <span>{isRead ? 'Read Again' : 'Read Full Story'}</span>
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>

      {/* --- STORY COMMENTS & CONVERSATION DIALOG MODAL --- */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isCommentModalOpen && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
                {/* Backdrop overlay */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsCommentModalOpen(false)}
                  className="fixed inset-0 bg-slate-950/70 backdrop-blur-md"
                />

            {/* Modal Dialog Window */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 18 }}
              transition={{ type: 'spring', damping: 26, stiffness: 360 }}
              className="relative w-full max-w-xl sm:max-w-2xl bg-[#FDFCFB] dark:bg-slate-900 rounded-3xl shadow-[0_24px_64px_-12px_rgba(15,23,42,0.35)] border border-stone-200/90 dark:border-slate-800 ring-1 ring-black/5 dark:ring-white/5 flex flex-col max-h-[88vh] z-10 overflow-hidden"
            >
              {/* Decorative Top Accent Bar */}
              <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-amber-500 shrink-0" />

              {/* Modal Header */}
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-stone-200/80 dark:border-slate-800 bg-gradient-to-r from-[#FAF6EE]/90 via-white to-blue-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/60 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shrink-0 ring-2 ring-white dark:ring-slate-800 shadow-sm">
                    {story.authorAvatarUrl ? (
                      <img src={story.authorAvatarUrl} alt={story.authorName} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-bold text-white text-sm">
                        {story.authorInitials || story.authorName.charAt(0) || 'M'}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-serif font-bold text-slate-900 dark:text-white text-sm sm:text-[15px] leading-tight truncate">
                      {story.authorName}
                    </h4>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{formattedDate}</span>
                      <span className="text-stone-300 dark:text-slate-600">•</span>
                      <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300 truncate">
                        {displayTopic}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsCommentModalOpen(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-white/80 dark:bg-slate-800/80 border border-stone-200/80 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-700 shadow-2xs transition-all cursor-pointer shrink-0"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Modal Body: Full Story View + Scrollable Comments Window */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-5 custom-scrollbar bg-[#FDFCFB] dark:bg-slate-900">
                {/* 1. Story View Summary Card - Editorial Excerpt */}
                <div className="bg-gradient-to-br from-[#FAF6EE]/90 via-white to-stone-50/80 dark:from-slate-800/70 dark:via-slate-850/60 dark:to-slate-900 rounded-2xl p-4 sm:p-5 border border-stone-200/80 dark:border-slate-700/80 border-l-4 border-l-amber-500/80 dark:border-l-amber-400/70 space-y-2.5 shadow-sm">
                  <div className="flex items-center gap-2.5 pb-2 border-b border-stone-200/70 dark:border-slate-700/60 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-amber-100/80 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                      <BookOpen className="w-3.5 h-3.5" />
                    </div>
                    <h2 className="font-serif text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug truncate">
                      {story.mbrStoryTitle}
                    </h2>
                  </div>

                  {layoutInfo.cleanContent ? (
                    <div className="font-serif text-[13px] sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line max-h-44 sm:max-h-52 overflow-y-auto pr-2 custom-scrollbar select-text">
                      {layoutInfo.cleanContent}
                    </div>
                  ) : (
                    <p className="text-xs italic text-slate-400 dark:text-slate-500">
                      (No content text provided for this story chapter)
                    </p>
                  )}
                </div>

                {/* 2. Comments Header & Count */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-stone-200/80 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-blue-100/80 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                        <MessageCircle className="w-3.5 h-3.5" />
                      </div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                        Comments &amp; Replies
                      </h4>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-600/10 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300">
                        {comments.length}
                      </span>
                    </div>
                  </div>

                  {/* 3. Existing Story Comments List (Scrollable Area) */}
                  {comments.length === 0 ? (
                    <div className="py-8 px-4 text-center bg-gradient-to-b from-stone-50/80 to-white dark:from-slate-800/40 dark:to-slate-900/40 rounded-2xl border border-dashed border-stone-300/80 dark:border-slate-700">
                      <div className="w-11 h-11 mx-auto mb-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/50 flex items-center justify-center text-blue-500 dark:text-blue-400">
                        <MessageSquare className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        No comments on this story yet
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                        Start the conversation by sharing your thoughts or memories below.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {commentTree.map((rootNode) => (
                        <CommentThreadItem
                          key={rootNode.comment.mbrCommentsId}
                          node={rootNode}
                          depth={0}
                          onReply={handleInitiateReply}
                          onUpdateComment={handleUpdateComment}
                          onDeleteComment={handleDeleteComment}
                          formatTime={formatCommentTime}
                          commentMap={commentMap}
                          activeReplyCommentId={replyToComment?.mbrCommentsId}
                          loggedInMbrId={loggedInMbrId}
                          loggedInMbrName={loggedInMbrName}
                        />
                      ))}
                    </div>
                  )}
                  <div ref={commentsEndRef} />
                </div>
              </div>

              {/* 4. Locked / Sticky Bottom Comment Composer Section */}
              <div className="border-t border-stone-200/80 dark:border-slate-800 px-4 sm:px-5 py-3 sm:py-3.5 bg-gradient-to-t from-stone-50/90 to-white dark:from-slate-950/60 dark:to-slate-900 shrink-0 space-y-2 shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.12)]">
                {/* Active Reply Banner */}
                {replyToComment && (
                  <div className="flex items-center justify-between px-3 py-1.5 bg-blue-50/90 dark:bg-blue-950/50 border border-blue-200/80 dark:border-blue-800/80 rounded-xl text-xs text-blue-700 dark:text-blue-300 animate-in fade-in duration-150">
                    <span className="truncate flex items-center gap-1.5 min-w-0">
                      <CornerDownRight className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                      <span className="truncate">
                        Replying to <span className="font-semibold">@{replyToComment.mbrCommentsMbrName || 'Member'}</span>: <span className="font-medium italic">"{replyToComment.mbrCommentsContent.slice(0, 36)}{replyToComment.mbrCommentsContent.length > 36 ? '...' : ''}"</span>
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setReplyToComment(null)}
                      className="text-blue-500 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-200 ml-2 shrink-0 p-1 cursor-pointer rounded-lg hover:bg-blue-100/80 dark:hover:bg-blue-900/40 transition-colors"
                      title="Cancel reply"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Comment Form */}
                <form onSubmit={handlePostComment} className="flex gap-2.5 items-end">
                  <textarea
                    ref={commentInputRef}
                    value={newCommentContent}
                    onChange={(e) => setNewCommentContent(e.target.value)}
                    placeholder={replyToComment ? 'Write a friendly reply...' : 'Share a thoughtful comment or memory...'}
                    rows={2}
                    className="flex-1 resize-none px-3.5 py-2.5 text-xs sm:text-[13px] rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-900 dark:text-white focus:outline-none focus:border-blue-400 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all placeholder:text-slate-400 shadow-inner"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handlePostComment();
                      }
                    }}
                  />
                  <button
                    type="submit"
                    disabled={!newCommentContent.trim() || isPostingComment}
                    className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-sm hover:shadow-md transition-all shrink-0 cursor-pointer h-10"
                  >
                    {isPostingComment ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>{replyToComment ? 'Reply' : 'Post'}</span>
                  </button>
                </form>
                <p className="hidden sm:block text-[10px] text-slate-400 dark:text-slate-500 px-1">
                  Press <kbd className="font-sans font-semibold text-slate-500 dark:text-slate-400">Enter</kbd> to send · <kbd className="font-sans font-semibold text-slate-500 dark:text-slate-400">Shift+Enter</kbd> for a new line
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body
        )}

      <AdminComponentTag name="mbrStoryFeedStoryPanel" />
    </motion.article>
  );
});

export default MbrStoryFeedStoryPanel;
export { MbrStoryFeedStoryPanel as mbrStoryFeedStoryPanel };
