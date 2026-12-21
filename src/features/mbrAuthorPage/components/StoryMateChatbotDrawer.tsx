/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageCircle, Sparkles, Minus } from 'lucide-react';
import StoryMatePanel from './StoryMatePanel';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { playUiSound } from '@/src/services/soundService';

export interface StoryMateChatbotDrawerProps {
  isEditing: boolean;
  sessionKey: string;
  memberName?: string;
  componentName?: string;
  topicId?: string;
  storyTitle?: string;
  storyContent?: string;
  mbrStoryThreadID?: string;
  chIntentId?: string;
  topicCustomName?: string;
  topicCustomTopicDesc?: string;
  topicCustomId?: string;
  subordinateId?: string;
  onOpen?: () => void;
  onApplyStory?: (content: string) => void;
}

export default function StoryMateChatbotDrawer({
  isEditing,
  sessionKey,
  memberName = 'Eleanor',
  componentName,
  topicId,
  storyTitle,
  storyContent,
  mbrStoryThreadID,
  chIntentId,
  topicCustomName,
  topicCustomTopicDesc,
  topicCustomId,
  subordinateId,
  onOpen,
  onApplyStory,
}: StoryMateChatbotDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [isPulsing, setIsPulsing] = useState(false);
  const wasEditingRef = useRef(false);

  // Pulse & play an inviting sound when StoryMate AI appears (entering edit mode)
  useEffect(() => {
    const justAppeared = isEditing && !wasEditingRef.current;
    wasEditingRef.current = isEditing;

    if (!isEditing) {
      setIsOpen(false);
      setHasOpened(false);
      setIsPulsing(false);
      return;
    }

    if (justAppeared) {
      setIsPulsing(true);
      playUiSound('STORYMATE_CHAT_APPEAR');
    }
  }, [isEditing]);

  // Guaranteed auto-stop for the pulse after ~2.8 seconds (StrictMode-safe)
  useEffect(() => {
    if (!isPulsing) return;
    const timer = setTimeout(() => {
      setIsPulsing(false);
    }, 2800);
    return () => clearTimeout(timer);
  }, [isPulsing]);

  useEffect(() => {
    setHasOpened(false);
    setIsOpen(false);
  }, [sessionKey]);

  const handleOpen = useCallback(() => {
    setIsPulsing(false);
    setIsOpen((prevOpen) => {
      if (!prevOpen) {
        playUiSound('STORYMATE_CHAT_OPEN');
      }
      return true;
    });
    setHasOpened((prevHasOpened) => {
      if (!prevHasOpened) {
        onOpen?.();
      }
      return true;
    });
  }, [onOpen]);

  useEffect(() => {
    if (!isEditing) return;
    const onOpenEvent = () => {
      handleOpen();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('open-storymate-chatbot', onOpenEvent);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('open-storymate-chatbot', onOpenEvent);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isEditing, isOpen, handleOpen]);

  if (!isEditing) {
    return null;
  }

  const handleApplyStory = (generatedContent: string) => {
    onApplyStory?.(generatedContent);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsOpen(false);
    }
  };

  return (
    <div id="story-mate-chatbot" data-story-mate-chatbot="true">
      {/* --- FLOATING LAUNCH BUTTON (FAB) --- */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            type="button"
            id="btn-open-storymate-chatbot"
            data-story-mate-chatbot="true"
            initial={{ scale: 0.85, opacity: 0, y: 12 }}
            animate={
              isPulsing
                ? {
                    scale: [1, 1.08, 1, 1.07, 1],
                    opacity: 1,
                    y: 0,
                    boxShadow: [
                      '0 10px 25px -5px rgba(245, 158, 11, 0.45)',
                      '0 0 0 10px rgba(251, 191, 36, 0.35), 0 14px 32px -4px rgba(245, 158, 11, 0.65)',
                      '0 10px 25px -5px rgba(245, 158, 11, 0.45)',
                      '0 0 0 10px rgba(251, 191, 36, 0.35), 0 14px 32px -4px rgba(245, 158, 11, 0.65)',
                      '0 10px 25px -5px rgba(245, 158, 11, 0.45)',
                    ],
                  }
                : { scale: 1, opacity: 1, y: 0 }
            }
            exit={{ scale: 0.85, opacity: 0, y: 12 }}
            transition={
              isPulsing
                ? { duration: 2.2, ease: 'easeInOut' }
                : { duration: 0.18 }
            }
            onClick={handleOpen}
            aria-label="Open StoryMate AI ChatBot"
            className="fixed bottom-20 right-4 sm:right-6 lg:bottom-6 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-amber-600 via-amber-500 to-orange-500 hover:from-amber-700 hover:via-amber-600 hover:to-orange-600 text-white shadow-xl hover:shadow-2xl border border-white/25 cursor-pointer transition-all active:scale-95 group"
          >
            {isPulsing && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full bg-amber-400/50 animate-ping"
              />
            )}
            <span className="relative flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
              <Sparkles className="w-3 h-3 text-yellow-200 absolute -top-1 -right-1.5" />
            </span>
            <span className="relative text-xs sm:text-sm font-bold tracking-tight">StoryMate AI</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* --- FLOATING CHATBOT DRAWER (Preserves conversation while minimized during edit) --- */}
      {hasOpened && (
        <motion.div
          id="storymate-chatbot-drawer"
          data-story-mate-chatbot="true"
          role="dialog"
          aria-label="StoryMate AI ChatBot"
          aria-hidden={!isOpen}
          initial={false}
          animate={
            isOpen
              ? { opacity: 1, y: 0, scale: 1, pointerEvents: 'auto' as const }
              : { opacity: 0, y: 24, scale: 0.96, pointerEvents: 'none' as const }
          }
          transition={{ duration: 0.2, ease: 'easeOut' }}
          style={{ visibility: isOpen ? 'visible' : 'hidden' }}
          className="fixed bottom-20 right-3 sm:right-6 lg:bottom-6 z-[45] w-[calc(100vw-1.5rem)] sm:w-[400px] lg:w-[360px] xl:w-[420px] h-[min(640px,calc(100dvh-10rem))] lg:h-[min(680px,calc(100dvh-5rem))] bg-[#FAF9F6] dark:bg-slate-900 border border-amber-200/90 dark:border-slate-700 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Compact Top Accent Bar with Minimize */}
          <div className="shrink-0 flex items-center justify-between px-4 py-2 bg-gradient-to-r from-amber-600 via-amber-500 to-orange-500 text-white">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-yellow-200 shrink-0" />
              <span className="text-xs font-serif font-bold tracking-tight truncate">
                StoryMate AI ChatBot
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-2 -mr-1 rounded-xl hover:bg-white/20 text-white/90 hover:text-white transition-colors cursor-pointer"
              title="Minimize StoryMate AI ChatBot"
              aria-label="Minimize StoryMate AI ChatBot"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>

          {/* Full StoryMate AI Engine (reuses existing intent, persona, prompt, and story generation logic) */}
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <StoryMatePanel
              key={sessionKey}
              variant="chatbot"
              memberName={memberName}
              componentName={componentName}
              topicId={topicId}
              storyTitle={storyTitle}
              storyContent={storyContent}
              mbrStoryThreadID={mbrStoryThreadID}
              chIntentId={chIntentId}
              topicCustomName={topicCustomName}
              topicCustomTopicDesc={topicCustomTopicDesc}
              topicCustomId={topicCustomId}
              subordinateId={subordinateId}
              onClose={() => setIsOpen(false)}
              onApplyStory={handleApplyStory}
            />
          </div>

          <AdminComponentTag name="StoryMateChatbotDrawer" />
        </motion.div>
      )}
    </div>
  );
}
