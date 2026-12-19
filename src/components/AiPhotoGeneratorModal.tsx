/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useModalA11y } from '@/src/hooks/useModalA11y';
import {
  Sparkles,
  X,
  Check,
  Send,
  Loader2,
  Film,
  Image as ImageIcon,
  RefreshCw,
  Wand2,
  MessageSquare,
  Save,
  AlertCircle,
  CheckCircle2,
  Play,
  Pause,
  Lightbulb,
  SlidersHorizontal,
  ArrowLeft,
  Maximize2,
} from 'lucide-react';
import {
  aiPhotoApi,
  AiPhotoScenePlan,
  AiPhotoUsage,
  eventApi,
  mbrAiUsageLogApi,
  mediaApi,
  taskApi,
  getOrCreateSessionId,
  resolveMediaUrl,
  MEDIA_API_BASE_URL,
  MbrMedia,
} from '@/src/services/api';
import { renderAnimatedGifBlob, PhotoMotionStyle } from '@/src/utils/animateImageToGif';
import { playUiSound } from '@/src/services/soundService';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export interface AiPhotoGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  storyId: string;
  storyTitle: string;
  storyContent: string;
  mbrId: string;
  categoryCd: string;
  isSandbox?: boolean;
  onPhotosSaved?: (savedMedia: MbrMedia[]) => void;
  onAiImageDateUpdated?: (aiImageDate: string) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

interface GeneratedPhoto {
  id: string;
  title: string;
  caption: string;
  prompt: string;
  animatable: boolean;
  motionStyle: PhotoMotionStyle;
  motionReason: string;
  isAnimated: boolean;
  animatedPreviewUrl?: string;
  animatedBlob?: Blob;
  isAnimating?: boolean;
  imageBase64?: string;
  mimeType: string;
  dataUrl?: string;
  status: 'generating' | 'ready' | 'refining' | 'error';
  errorMsg?: string;
  version: number;
  chatHistory: ChatMessage[];
}

const SUGGESTION_COUNT = 3;

const STYLE_OPTIONS = [
  // Contemporary / Current-Day Styles (Ultra-Crisp, Zero Grain)
  {
    id: 'ultra-sharp contemporary full-frame DSLR photography, crystal-clear optical focus, rich dynamic range, clean zero noise, no film grain',
    label: 'Ultra-Crisp Modern DSLR',
  },
  {
    id: 'contemporary lifestyle editorial magazine photography, bright airy natural daylight, crisp fine detail, clean modern color grading, no grain',
    label: 'Modern Lifestyle Editorial',
  },
  {
    id: 'contemporary cinematic 8K cinema still, tack-sharp focus, shallow depth of field, rich natural color, studio-grade lighting, clean digital clarity',
    label: 'Cinematic 8K Still',
  },
  {
    id: 'ultra-high-resolution contemporary travel and nature photography, vivid true-to-life colors, razor-sharp clarity, crisp natural light',
    label: 'Vibrant Modern Travel',
  },
  {
    id: 'modern minimalist contemporary photography, soft natural window light, crisp clean composition, ultra-high definition, zero grain',
    label: 'Modern Minimalist',
  },
  {
    id: 'contemporary golden hour photography, luminous warm sunset glow, razor-sharp full-frame DSLR clarity, clean zero-grain output',
    label: 'Contemporary Golden Hour',
  },
  // Classic & Artistic Heirloom Styles
  {
    id: 'warm editorial medium-format photography, natural lighting, crisp high resolution, rich tones',
    label: 'Warm Editorial Medium-Format',
  },
  {
    id: 'authentic 1970s Kodachrome color photograph, sharp medium-format detail, nostalgic warm palette',
    label: 'Vintage 1970s Kodachrome',
  },
  {
    id: 'museum-grade fine-art heirloom oil painting, luminous brushwork, high-resolution gallery canvas detail',
    label: 'Heirloom Oil Painting',
  },
  {
    id: 'delicate high-resolution storybook watercolor illustration, crisp detail and luminous washes',
    label: 'Watercolor Storybook',
  },
  {
    id: 'high-resolution fine-art monochrome black and white photography, crisp micro-contrast, Leica clarity',
    label: 'Timeless Black & White',
  },
];

const MOTION_OPTIONS: { id: PhotoMotionStyle; label: string }[] = [
  { id: 'ken_burns_zoom', label: 'Cinematic Zoom' },
  { id: 'gentle_pan', label: 'Gentle Pan' },
  { id: 'cinematic_drift', label: 'Living Drift' },
  { id: 'warm_glow', label: 'Warm Sunbeam' },
];

const QUICK_REFINEMENT_CHIPS = [
  'Make it ultra-crisp daylight with vibrant modern colors',
  'Make the lighting warmer and more golden hour',
  'Zoom out slightly to show more of the setting',
  'Sharpen fine details and make it look like a contemporary DSLR photo',
  'Make the mood cozier and more intimate',
  'Add a subtle nostalgic 1970s vintage warmth',
];

const VALID_MOTIONS: PhotoMotionStyle[] = ['ken_burns_zoom', 'gentle_pan', 'cinematic_drift', 'warm_glow'];

const isUuid = (val?: string | null): boolean =>
  Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

function normalizeMotion(val?: string): PhotoMotionStyle {
  return VALID_MOTIONS.includes(val as PhotoMotionStyle) ? (val as PhotoMotionStyle) : 'ken_burns_zoom';
}

export default function AiPhotoGeneratorModal({
  isOpen,
  onClose,
  storyId,
  storyTitle,
  storyContent,
  mbrId,
  categoryCd,
  isSandbox = false,
  onPhotosSaved,
  onAiImageDateUpdated,
}: AiPhotoGeneratorModalProps) {
  const [suggestedPrompts, setSuggestedPrompts] = useState<AiPhotoScenePlan[]>([]);
  const [selectedSuggestionIdx, setSelectedSuggestionIdx] = useState<number | null>(null);
  const [promptText, setPromptText] = useState('');
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');

  const [photo, setPhoto] = useState<GeneratedPhoto | null>(null);
  const [showPromptPicker, setShowPromptPicker] = useState(true);
  const [mobilePane, setMobilePane] = useState<'studio' | 'refine'>('studio');
  const [isImageExpanded, setIsImageExpanded] = useState(false);

  const [selectedStyle, setSelectedStyle] = useState<string>(STYLE_OPTIONS[0].id);
  const [planning, setPlanning] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [saving, setSaving] = useState(false);
  const { dialogProps } = useModalA11y({ isOpen, onClose, closeOnEscape: !saving && !isImageExpanded });
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [globalStatus, setGlobalStatus] = useState<string | null>(null);
  const [hasLoadedSuggestionsForSession, setHasLoadedSuggestionsForSession] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const abortGenerationRef = useRef<boolean>(false);
  const animatedUrlRef = useRef<string | undefined>(undefined);

  const isBusy =
    planning ||
    photo?.status === 'generating' ||
    photo?.status === 'refining' ||
    Boolean(photo?.isAnimating);

  const canSave = Boolean(photo && photo.status === 'ready' && photo.imageBase64);

  // Reset mobile pane & lightbox whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setMobilePane('studio');
      setIsImageExpanded(false);
    }
  }, [isOpen]);

  // Close expanded image lightbox on Escape without closing the studio modal
  useEffect(() => {
    if (!isImageExpanded) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsImageExpanded(false);
      }
    };
    window.addEventListener('keydown', handleEsc, true);
    return () => window.removeEventListener('keydown', handleEsc, true);
  }, [isImageExpanded]);

  // Track latest animatedPreviewUrl for cleanup on unmount
  useEffect(() => {
    animatedUrlRef.current = photo?.animatedPreviewUrl;
  }, [photo?.animatedPreviewUrl]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      abortGenerationRef.current = true;
      if (animatedUrlRef.current) {
        try {
          URL.revokeObjectURL(animatedUrlRef.current);
        } catch {}
      }
    };
  }, []);

  // Scroll chat to bottom when chat history updates
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [photo?.chatHistory.length]);

  // Helper to record AI usage to mbrAiUsageLog
  const recordAiUsage = useCallback(
    async (usage: AiPhotoUsage | undefined, action: string, extraMeta?: Record<string, any>) => {
      if (isSandbox || !mbrId || !isUuid(mbrId) || !usage) return;
      try {
        let userId: string | null = null;
        try {
          const userStr = sessionStorage.getItem('user');
          if (userStr) {
            const u = JSON.parse(userStr);
            userId = u?.user_id || u?.id || null;
          }
        } catch {}

        await mbrAiUsageLogApi.recordUsage({
          mbrId,
          userId: userId && isUuid(userId) ? userId : null,
          sessionId: getOrCreateSessionId(),
          promptTokens: usage.prompt_tokens || 0,
          completionTokens: usage.completion_tokens || 0,
          totalTokens: usage.total_tokens || 0,
          estimatedCostUsd: usage.estimated_cost_usd || 0,
          latencyMs: usage.latency_ms || 0,
          modelName: usage.model_name || 'gemini-2.5-flash-image',
          statusCode: 200,
          isSuccess: true,
          metadataJson: {
            feature: 'AI_PHOTO_GENERATOR',
            action,
            storyId,
            storyTitle,
            ...extraMeta,
          },
        });
      } catch (err) {
        console.warn('Could not record AI photo usage log:', err);
      }
    },
    [isSandbox, mbrId, storyId, storyTitle]
  );

  const selectSuggestion = useCallback((scene: AiPhotoScenePlan, idx: number) => {
    setSelectedSuggestionIdx(idx);
    setPromptText(scene.prompt);
    setPhotoTitle(scene.title);
    setPhotoCaption(scene.caption);
    setGlobalError(null);
  }, []);

  const loadPromptSuggestions = useCallback(
    async (styleOverride?: string) => {
      const styleToUse = styleOverride || selectedStyle;
      const cleanStory = (storyContent || '').replace(/<[^>]+>/g, ' ').replace(/<!--.*?-->/gs, ' ').trim();
      if (!cleanStory && !storyTitle.trim()) {
        setSuggestedPrompts([]);
        setGlobalStatus('Describe the image you want below, or add some text to your story for AI prompt ideas.');
        return;
      }

      abortGenerationRef.current = false;
      setGlobalError(null);
      setGlobalStatus('Analyzing your story to suggest photo prompts...');
      setPlanning(true);

      try {
        const planRes = await aiPhotoApi.planScenes({
          story_title: storyTitle || 'Untitled Story',
          story_content: cleanStory || storyTitle,
          count: SUGGESTION_COUNT,
          style_preference: styleToUse,
        });

        if (abortGenerationRef.current) return;

        void recordAiUsage(planRes.usage, 'PLAN_SCENES', {
          plannedCount: planRes.scenes.length,
          style: styleToUse,
        });

        setSuggestedPrompts(planRes.scenes);
        if (planRes.scenes.length > 0) {
          const first = planRes.scenes[0];
          setSelectedSuggestionIdx(0);
          setPromptText(first.prompt);
          setPhotoTitle(first.title);
          setPhotoCaption(first.caption);
        }
        setGlobalStatus('Pick a suggested prompt below (or customize it) and click Generate Photo.');
      } catch (err: any) {
        if (abortGenerationRef.current) return;
        setGlobalStatus(null);
        setGlobalError(
          err?.message
            ? `Could not load suggested prompts (${err.message}). You can still write your own prompt below.`
            : 'Could not load suggested prompts. You can still write your own prompt below.'
        );
      } finally {
        setPlanning(false);
      }
    },
    [selectedStyle, storyContent, storyTitle, recordAiUsage]
  );

  // Suggest prompts automatically when the modal opens for the first time
  useEffect(() => {
    if (isOpen && !hasLoadedSuggestionsForSession) {
      setHasLoadedSuggestionsForSession(true);
      void loadPromptSuggestions();
    }
    if (!isOpen) {
      abortGenerationRef.current = true;
    }
  }, [isOpen, hasLoadedSuggestionsForSession, loadPromptSuggestions]);

  // Reset session state if the active story changes
  useEffect(() => {
    if (animatedUrlRef.current) {
      try {
        URL.revokeObjectURL(animatedUrlRef.current);
      } catch {}
    }
    setHasLoadedSuggestionsForSession(false);
    setSuggestedPrompts([]);
    setSelectedSuggestionIdx(null);
    setPromptText('');
    setPhotoTitle('');
    setPhotoCaption('');
    setPhoto(null);
    setShowPromptPicker(true);
    setGlobalError(null);
    setGlobalStatus(null);
  }, [storyId]);

  const handleGenerateSinglePhoto = useCallback(
    async (styleOverride?: string) => {
      const styleToUse = styleOverride || selectedStyle;
      const trimmedPrompt = promptText.trim();
      if (!trimmedPrompt) {
        setGlobalError('Please select a suggested prompt or enter your own image description first.');
        return;
      }

      abortGenerationRef.current = false;
      setGlobalError(null);
      setGlobalStatus('Generating your story photograph...');
      setShowPromptPicker(false);

      const matchedSuggestion =
        selectedSuggestionIdx !== null ? suggestedPrompts[selectedSuggestionIdx] : undefined;
      const resolvedTitle =
        photoTitle.trim() || matchedSuggestion?.title || storyTitle || 'Story Photograph';
      const resolvedCaption =
        photoCaption.trim() ||
        matchedSuggestion?.caption ||
        `Illustration for "${storyTitle || 'Untitled Story'}"`;
      const resolvedMotion = normalizeMotion(matchedSuggestion?.suggested_motion);
      const resolvedAnimatable = matchedSuggestion?.animatable ?? true;
      const resolvedMotionReason =
        matchedSuggestion?.motion_reason || 'Subtle cinematic motion enhances this scene.';

      // Revoke any previous animated preview URL
      if (photo?.animatedPreviewUrl) {
        try {
          URL.revokeObjectURL(photo.animatedPreviewUrl);
        } catch {}
      }

      const newPhotoId = `ai-photo-${Date.now()}`;
      setPhoto({
        id: newPhotoId,
        title: resolvedTitle,
        caption: resolvedCaption,
        prompt: trimmedPrompt,
        animatable: resolvedAnimatable,
        motionStyle: resolvedMotion,
        motionReason: resolvedMotionReason,
        isAnimated: false,
        mimeType: 'image/png',
        status: 'generating',
        version: 1,
        chatHistory: [
          {
            id: `sys-${Date.now()}`,
            role: 'assistant',
            text: `Generating "${resolvedTitle}" from your prompt. Once ready, ask me to refine lighting, era, framing, or details anytime.`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ],
      });

      // Log single-image generation event
      eventApi
        .logEvent({
          eventSiteCd: 'SB',
          eventActorId: mbrId || undefined,
          eventActorTypeCd: 'MBR',
          eventCd: 'AI_PHOTO_GENERATE',
          eventDetail: `Member started AI Photo Generation (1 photo) for story '${storyTitle || storyId}'`,
          eventTagValue: {
            mbrStoryId: storyId || undefined,
            storyTitle: storyTitle || undefined,
            count: 1,
            style: styleToUse,
            isSandbox,
          },
        })
        .catch(() => {});

      try {
        const genRes = await aiPhotoApi.generatePhoto({
          prompt: trimmedPrompt,
          style_hint: styleToUse,
        });

        if (abortGenerationRef.current) return;

        const dataUrl = `data:${genRes.mime_type};base64,${genRes.image_base64}`;
        const readyMsg: ChatMessage = {
          id: `ready-${Date.now()}`,
          role: 'assistant',
          text: `Your photo "${resolvedTitle}" is ready! You can refine it in chat below, add subtle motion, or save it to your story.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };

        setPhoto((prev) =>
          prev && prev.id === newPhotoId
            ? {
                ...prev,
                imageBase64: genRes.image_base64,
                mimeType: genRes.mime_type,
                dataUrl,
                status: 'ready',
                chatHistory: [readyMsg],
              }
            : prev
        );

        void recordAiUsage(genRes.usage, 'GENERATE_IMAGE', {
          sceneTitle: resolvedTitle,
          style: styleToUse,
        });

        setGlobalStatus('Your photograph is ready! Refine it in chat, animate it, or save it to your story.');
        playUiSound('AUDIO_GENERATE');
      } catch (genErr: any) {
        if (abortGenerationRef.current) return;
        const message = genErr?.message || 'Generation failed';
        setPhoto((prev) =>
          prev && prev.id === newPhotoId
            ? {
                ...prev,
                status: 'error',
                errorMsg: message,
              }
            : prev
        );
        setGlobalStatus(null);
        setGlobalError(`Could not generate AI photo: ${message}`);
      }
    },
    [
      selectedStyle,
      promptText,
      selectedSuggestionIdx,
      suggestedPrompts,
      photoTitle,
      photoCaption,
      storyTitle,
      storyId,
      mbrId,
      isSandbox,
      photo?.animatedPreviewUrl,
      recordAiUsage,
    ]
  );

  const handleRefinePhoto = async (instructionOverride?: string) => {
    const target = photo;
    const instruction = (instructionOverride ?? chatInput).trim();
    if (!target || !instruction || target.status !== 'ready') return;

    setChatInput('');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: instruction,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setPhoto((prev) =>
      prev
        ? {
            ...prev,
            status: 'refining',
            errorMsg: undefined,
            chatHistory: [...prev.chatHistory, userMsg],
          }
        : prev
    );

    try {
      const genRes = await aiPhotoApi.generatePhoto({
        prompt: target.prompt,
        refinement_instruction: instruction,
        reference_image_base64: target.imageBase64,
        reference_mime_type: target.mimeType,
        style_hint: selectedStyle,
      });

      if (!genRes.image_base64 || genRes.image_base64 === target.imageBase64) {
        const unchangedMsg: ChatMessage = {
          id: `u-same-${Date.now()}`,
          role: 'assistant',
          text: `The image came back unchanged for "${target.title}". Try describing the adjustment more specifically.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setPhoto((prev) =>
          prev ? { ...prev, status: 'ready', chatHistory: [...prev.chatHistory, unchangedMsg] } : prev
        );
        return;
      }

      const newDataUrl = `data:${genRes.mime_type};base64,${genRes.image_base64}`;
      let newAnimPreviewUrl: string | undefined;
      let newAnimBlob: Blob | undefined;

      if (target.isAnimated) {
        try {
          newAnimBlob = await renderAnimatedGifBlob(newDataUrl, target.motionStyle);
          newAnimPreviewUrl = URL.createObjectURL(newAnimBlob);
        } catch {}
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: `Updated "${target.title}" (v${target.version + 1}) based on your feedback. Let me know if you'd like any further adjustments!`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setPhoto((prev) => {
        if (!prev) return prev;
        if (prev.animatedPreviewUrl && newAnimPreviewUrl) {
          try {
            URL.revokeObjectURL(prev.animatedPreviewUrl);
          } catch {}
        }
        return {
          ...prev,
          imageBase64: genRes.image_base64,
          mimeType: genRes.mime_type,
          dataUrl: newDataUrl,
          animatedPreviewUrl: prev.isAnimated ? newAnimPreviewUrl : undefined,
          animatedBlob: prev.isAnimated ? newAnimBlob : undefined,
          status: 'ready',
          version: prev.version + 1,
          chatHistory: [...prev.chatHistory, aiMsg],
        };
      });

      void recordAiUsage(genRes.usage, 'REFINE_IMAGE', {
        sceneTitle: target.title,
        instruction,
        version: target.version + 1,
      });

      eventApi
        .logEvent({
          eventSiteCd: 'SB',
          eventActorId: mbrId || undefined,
          eventActorTypeCd: 'MBR',
          eventCd: 'AI_PHOTO_REFINE',
          eventDetail: `Member refined AI photo '${target.title}' for story '${storyTitle || storyId}'`,
          eventTagValue: {
            mbrStoryId: storyId || undefined,
            sceneTitle: target.title,
            instruction,
            version: target.version + 1,
          },
        })
        .catch(() => {});

      playUiSound('SOFT_POP');
    } catch (err: any) {
      const errMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        text: `I couldn't apply that refinement (${err?.message || 'error'}). Try rephrasing your request.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setPhoto((prev) =>
        prev
          ? {
              ...prev,
              status: prev.dataUrl ? 'ready' : 'error',
              chatHistory: [...prev.chatHistory, errMsg],
            }
          : prev
      );
    }
  };

  const handleToggleAnimate = async (motionOverride?: PhotoMotionStyle) => {
    if (!photo || !photo.dataUrl || photo.isAnimating) return;

    const targetMotion = motionOverride || photo.motionStyle;
    const shouldTurnOn = motionOverride ? true : !photo.isAnimated;

    if (!shouldTurnOn) {
      setPhoto((prev) => {
        if (!prev) return prev;
        if (prev.animatedPreviewUrl) {
          try {
            URL.revokeObjectURL(prev.animatedPreviewUrl);
          } catch {}
        }
        return { ...prev, isAnimated: false, animatedPreviewUrl: undefined, animatedBlob: undefined };
      });
      return;
    }

    setPhoto((prev) => (prev ? { ...prev, isAnimating: true, motionStyle: targetMotion } : prev));

    try {
      const gifBlob = await renderAnimatedGifBlob(photo.dataUrl, targetMotion);
      const previewUrl = URL.createObjectURL(gifBlob);

      setPhoto((prev) => {
        if (!prev) return prev;
        if (prev.animatedPreviewUrl) {
          try {
            URL.revokeObjectURL(prev.animatedPreviewUrl);
          } catch {}
        }
        return {
          ...prev,
          isAnimated: true,
          isAnimating: false,
          motionStyle: targetMotion,
          animatedPreviewUrl: previewUrl,
          animatedBlob: gifBlob,
        };
      });

      eventApi
        .logEvent({
          eventSiteCd: 'SB',
          eventActorId: mbrId || undefined,
          eventActorTypeCd: 'MBR',
          eventCd: 'AI_PHOTO_ANIMATE',
          eventDetail: `Member animated AI photo '${photo.title}' with '${targetMotion}' motion for story '${storyTitle || storyId}'`,
          eventTagValue: {
            mbrStoryId: storyId || undefined,
            sceneTitle: photo.title,
            motionStyle: targetMotion,
          },
        })
        .catch(() => {});

      playUiSound('SOFT_POP');
    } catch (err) {
      console.warn('Could not animate photo:', err);
      setPhoto((prev) => (prev ? { ...prev, isAnimating: false } : prev));
    }
  };

  const handleSavePhoto = async () => {
    if (!photo || photo.status !== 'ready' || !photo.imageBase64) {
      setGlobalError('Please generate a photo first before saving to your story.');
      return;
    }

    setSaving(true);
    setGlobalError(null);

    const savedRecords: MbrMedia[] = [];
    const safeCategory = (categoryCd || 'story').toLowerCase();
    const targetSubordinateId = storyId && isUuid(storyId) ? storyId : storyId || undefined;

    try {
      const slug = (photo.title || 'ai_scene_1')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '')
        .slice(0, 40);

      let fileBlob: Blob;
      let fileExt: string;
      let mimeType: string;

      if (photo.isAnimated && photo.animatedBlob) {
        fileBlob = photo.animatedBlob;
        fileExt = 'gif';
        mimeType = 'image/gif';
      } else {
        fileBlob = base64ToBlob(photo.imageBase64, photo.mimeType || 'image/png');
        fileExt = (photo.mimeType || '').includes('jpeg') ? 'jpg' : 'png';
        mimeType = photo.mimeType || 'image/png';
      }

      const fileName = `ai_${slug}_${Date.now()}.${fileExt}`;
      const destinationPath = targetSubordinateId
        ? `member/${mbrId}/${safeCategory}/${targetSubordinateId}/${fileName}`
        : `member/${mbrId}/${safeCategory}/${fileName}`;

      if (!isSandbox) {
        const uploadRes = await mediaApi.uploadMedia(fileBlob, destinationPath, mimeType);
        const rawUrl = uploadRes.data?.name
          ? `${MEDIA_API_BASE_URL}/media/read/${uploadRes.data.name}`
          : `${MEDIA_API_BASE_URL}/media/read/${destinationPath}`;
        const storageUrl = resolveMediaUrl(rawUrl);

        const mediaRec = await taskApi.createMemberMedia({
          mbrId,
          mbrMediaSubordinateId:
            targetSubordinateId && isUuid(targetSubordinateId) ? targetSubordinateId : undefined,
          mbrMediaPath: storageUrl,
          mbrMediaOriginalFilename: fileName,
          mbrMediaMimeType: mimeType,
          mbrMediaCategoryCd: categoryCd || 'STORY',
          mbrMediaDescription: photo.caption || photo.title || `${storyTitle} AI Photo`,
        });
        savedRecords.push(mediaRec);
      } else {
        const mockUrl =
          photo.isAnimated && photo.animatedPreviewUrl ? photo.animatedPreviewUrl : photo.dataUrl!;
        const mockRec: MbrMedia = {
          mbrMediaId: `ai-photo-mock-${Date.now()}`,
          mbrId,
          mbrMediaSubordinateId: targetSubordinateId,
          mbrMediaPath: mockUrl,
          mbrMediaOriginalFilename: fileName,
          mbrMediaMimeType: mimeType,
          mbrMediaCategoryCd: categoryCd || 'STORY',
          mbrMediaDescription: photo.caption || photo.title || `${storyTitle} AI Photo`,
          mbrMediaCreatedAt: new Date().toISOString(),
        };
        savedRecords.push(mockRec);
      }

      if (isSandbox && savedRecords.length > 0) {
        const existingStr = sessionStorage.getItem('sandbox_media');
        let existingList: MbrMedia[] = [];
        if (existingStr) {
          try {
            existingList = JSON.parse(existingStr);
          } catch {}
        }
        sessionStorage.setItem('sandbox_media', JSON.stringify([...savedRecords, ...existingList]));
      }

      // Log AI_PHOTO_SAVE FIRST so backend credit evaluation checks the story's
      // existing mbrStoryAiImageDate before updating it to today's date.
      await eventApi
        .logEvent({
          eventSiteCd: 'SB',
          eventActorId: mbrId || undefined,
          eventActorTypeCd: 'MBR',
          eventCd: 'AI_PHOTO_SAVE',
          eventDetail: `Member saved 1 AI-generated photo${photo.isAnimated ? ' (animated)' : ''} to story '${storyTitle || storyId}'`,
          eventTagValue: {
            mbrStoryId: storyId || undefined,
            storyTitle: storyTitle || undefined,
            savedCount: 1,
            animatedCount: photo.isAnimated ? 1 : 0,
            mediaIds: savedRecords.map((r) => r.mbrMediaId),
            isSandbox,
          },
        })
        .then(() => {
          window.dispatchEvent(new CustomEvent('credits-updated'));
        })
        .catch(() => {});

      const now = new Date();
      const aiImageDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      if (!isSandbox && storyId && !storyId.startsWith('temp_')) {
        await taskApi
          .updateStory(storyId, { mbrStoryAiImageDate: aiImageDateStr })
          .catch((err) => console.warn('Could not update mbrStoryAiImageDate:', err));
      }
      onAiImageDateUpdated?.(aiImageDateStr);

      window.dispatchEvent(new CustomEvent('media-updated', { detail: { storyId, mbrId } }));
      window.dispatchEvent(new CustomEvent('stats-updated'));
      playUiSound('STORY_SAVE');

      onPhotosSaved?.(savedRecords);
      onClose();
    } catch (err: any) {
      console.error('Failed to save AI photo:', err);
      setGlobalError(`Failed to save photo: ${err?.message || 'Unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  const displaySrc = photo
    ? photo.isAnimated && photo.animatedPreviewUrl
      ? photo.animatedPreviewUrl
      : photo.dataUrl
    : undefined;

  return (
    <AnimatePresence>
      <div
        {...dialogProps}
        className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      >
        <div className="fixed inset-0" onClick={!saving ? onClose : undefined} />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.18 }}
          className="relative z-10 w-full max-w-6xl h-[92vh] sm:h-auto sm:max-h-[92vh] bg-[#FAF8F5] rounded-2xl sm:rounded-3xl border border-[#E6DFD3] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-amber-50 via-purple-50/60 to-white border-b border-[#EFECE7] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 shrink-0">
            <div className="flex items-start sm:items-center justify-between gap-2.5 min-w-0">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-purple-600 text-white flex items-center justify-center shadow-md shadow-amber-500/20 shrink-0">
                  <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-serif text-base sm:text-xl font-bold text-slate-900 flex items-center gap-2 flex-wrap leading-tight">
                    <span>AI Photo Generation Studio</span>
                    <span className="text-[9.5px] sm:text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 font-bold">
                      Single Photo
                    </span>
                  </h2>
                  <p className="text-[11px] sm:text-xs text-slate-500 line-clamp-1 sm:line-clamp-none mt-0.5">
                    Prompt for{' '}
                    <span className="font-semibold text-slate-700">“{storyTitle || 'Untitled Story'}”</span>
                    <span className="hidden sm:inline"> · Generate 1 custom photo, refine via chat, and save.</span>
                  </p>
                </div>
              </div>

              {/* Mobile Close Button pinned top-right */}
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="sm:hidden p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                aria-label="Close AI Photo Studio"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedStyle}
                disabled={isBusy || saving}
                onChange={(e) => setSelectedStyle(e.target.value)}
                className="flex-1 sm:flex-none px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-400/40 cursor-pointer disabled:opacity-50"
                title="Visual style for AI photo generation"
              >
                {STYLE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    Style: {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="hidden sm:inline-flex p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
                aria-label="Close AI Photo Studio"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Mobile Segmented Tab Switcher (< lg only) */}
          <div className="lg:hidden px-4 py-2 bg-white border-b border-[#EFECE7] flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobilePane('studio')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                mobilePane === 'studio'
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {photo && !showPromptPicker ? (
                <ImageIcon className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{photo && !showPromptPicker ? 'Photo Preview' : 'Prompt & Generate'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('refine')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                mobilePane === 'refine'
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span>Refine Chat</span>
              {photo && (
                <span
                  className={`px-1.5 py-px rounded-full text-[10px] font-mono font-bold ${
                    mobilePane === 'refine'
                      ? 'bg-white/25 text-white'
                      : 'bg-purple-100 text-purple-700'
                  }`}
                >
                  v{photo.version}
                </span>
              )}
            </button>
          </div>

          {/* Status / Error Bar */}
          {(globalError || globalStatus) && (
            <div
              className={`px-5 py-2 text-xs font-medium flex items-center justify-between gap-2 border-b ${
                globalError
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-amber-50/70 text-amber-900 border-amber-200/70'
              }`}
            >
              <div className="flex items-center gap-2">
                {globalError ? (
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                ) : isBusy ? (
                  <Loader2 className="w-4 h-4 shrink-0 animate-spin text-amber-600" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                )}
                <span>{globalError || globalStatus}</span>
              </div>
              {photo?.status === 'ready' && !globalError && (
                <span className="font-mono text-[11px] font-bold text-emerald-700 shrink-0">
                  v{photo.version} Ready
                </span>
              )}
            </div>
          )}

          {/* Main Workspace: Mobile Tabbed Full-Height Pane | Desktop 2-Column Split */}
          <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 overflow-hidden">
            {/* LEFT COLUMN: Prompt Picker / Single Photo Canvas */}
            <div
              className={`${
                mobilePane === 'studio' ? 'flex-1 min-h-0 block' : 'hidden lg:block'
              } lg:col-span-7 xl:col-span-8 p-4 sm:p-5 overflow-y-auto space-y-4 lg:border-r border-[#EFECE7]`}
            >
              {showPromptPicker || !photo ? (
                <>
                  {/* Suggested Prompts Header */}
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-amber-500" />
                      <span className="text-[11px] font-mono uppercase tracking-wider font-bold text-slate-600">
                        Suggested Prompts from Your Story
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {photo && (
                        <button
                          type="button"
                          onClick={() => setShowPromptPicker(false)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <ArrowLeft className="w-3 h-3" />
                          <span>Back to Generated Photo</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy || saving}
                        onClick={() => void loadPromptSuggestions(selectedStyle)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 hover:bg-amber-50 text-amber-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        title="Generate fresh prompt suggestions from your story"
                      >
                        <RefreshCw className={`w-3 h-3 ${planning ? 'animate-spin' : ''}`} />
                        <span>Refresh Ideas</span>
                      </button>
                    </div>
                  </div>

                  {/* Suggested Prompt Cards */}
                  {planning ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {Array.from({ length: SUGGESTION_COUNT }).map((_, i) => (
                        <div
                          key={i}
                          className="rounded-2xl border border-[#EFECE7] bg-white p-3.5 space-y-2 animate-pulse"
                        >
                          <div className="h-3.5 bg-slate-200 rounded w-3/4" />
                          <div className="h-2.5 bg-slate-100 rounded w-full" />
                          <div className="h-2.5 bg-slate-100 rounded w-5/6" />
                          <div className="h-2.5 bg-slate-100 rounded w-2/3" />
                        </div>
                      ))}
                    </div>
                  ) : suggestedPrompts.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {suggestedPrompts.map((scene, idx) => {
                        const isSelected = selectedSuggestionIdx === idx;
                        return (
                          <button
                            key={`${scene.title}-${idx}`}
                            type="button"
                            onClick={() => selectSuggestion(scene, idx)}
                            className={`text-left rounded-2xl border p-3.5 transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                              isSelected
                                ? 'bg-purple-50/70 border-purple-500 ring-2 ring-purple-500/20 shadow-xs'
                                : 'bg-white border-[#E6DFD3] hover:border-amber-400 hover:bg-amber-50/30'
                            }`}
                          >
                            <div className="space-y-1">
                              <div className="flex items-start justify-between gap-1.5">
                                <span className="text-xs font-bold text-slate-900 leading-snug">
                                  {scene.title}
                                </span>
                                {isSelected && (
                                  <span className="w-4 h-4 rounded-full bg-purple-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                                    <Check className="w-2.5 h-2.5" />
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-600 leading-snug line-clamp-3">
                                {scene.caption}
                              </p>
                            </div>
                            <span className="text-[10px] font-mono font-semibold text-purple-700">
                              {isSelected ? 'Selected prompt' : 'Use this prompt →'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-4 text-xs text-slate-500 flex items-center gap-2.5">
                      <ImageIcon className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>
                        Write your own prompt below to describe the photograph you want to generate for this story.
                      </span>
                    </div>
                  )}

                  {/* Prompt Editor & Generate Action */}
                  <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4 space-y-3 shadow-2xs">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <label
                        htmlFor="ai-photo-prompt-input"
                        className="text-xs font-bold text-slate-800 flex items-center gap-1.5"
                      >
                        <Wand2 className="w-3.5 h-3.5 text-purple-600" />
                        <span>Image Prompt</span>
                      </label>
                      <span className="text-[10px] text-slate-400">
                        Edit the suggested prompt or write your own before generating
                      </span>
                    </div>

                    <textarea
                      id="ai-photo-prompt-input"
                      rows={4}
                      value={promptText}
                      disabled={isBusy || saving}
                      onChange={(e) => {
                        setPromptText(e.target.value);
                        if (
                          selectedSuggestionIdx !== null &&
                          suggestedPrompts[selectedSuggestionIdx]?.prompt !== e.target.value
                        ) {
                          // Keep title/caption metadata, just let user freely edit prompt text
                        }
                      }}
                      placeholder="Describe the photograph you want the AI to create (setting, lighting, subjects, mood, era)..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-800 leading-relaxed focus:outline-none focus:bg-white focus:ring-2 focus:ring-purple-500/30 focus:border-purple-400 resize-y disabled:opacity-60"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="ai-photo-title-input"
                          className="block text-[10px] font-mono uppercase tracking-wider font-bold text-slate-500 mb-1"
                        >
                          Photo Title (optional)
                        </label>
                        <input
                          id="ai-photo-title-input"
                          type="text"
                          value={photoTitle}
                          disabled={isBusy || saving}
                          onChange={(e) => setPhotoTitle(e.target.value)}
                          placeholder={storyTitle || 'Story Photograph'}
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-400"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="ai-photo-caption-input"
                          className="block text-[10px] font-mono uppercase tracking-wider font-bold text-slate-500 mb-1"
                        >
                          Caption (saved with photo)
                        </label>
                        <input
                          id="ai-photo-caption-input"
                          type="text"
                          value={photoCaption}
                          disabled={isBusy || saving}
                          onChange={(e) => setPhotoCaption(e.target.value)}
                          placeholder="Short caption for your story gallery..."
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-400"
                        />
                      </div>
                    </div>

                    <div className="pt-1 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={isBusy || saving || !promptText.trim()}
                        onClick={() => void handleGenerateSinglePhoto(selectedStyle)}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-amber-500 hover:from-purple-700 hover:via-indigo-700 hover:to-amber-600 text-white text-xs font-bold shadow-md shadow-purple-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>{photo ? 'Generate New Photo' : 'Generate Photo'}</span>
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                /* SINGLE GENERATED PHOTO HERO WORKSPACE */
                <div className="space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider font-bold text-slate-500">
                      Generated Story Photograph
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy || saving}
                        onClick={() => setShowPromptPicker(true)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-purple-300 hover:bg-purple-50 text-slate-700 hover:text-purple-700 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        <span>Change Prompt</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || saving}
                        onClick={() => void handleGenerateSinglePhoto(selectedStyle)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 hover:bg-amber-50 text-amber-800 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        title="Regenerate this photograph with the current prompt and style"
                      >
                        <RefreshCw className={`w-3 h-3 ${photo.status === 'generating' ? 'animate-spin' : ''}`} />
                        <span>Regenerate</span>
                      </button>
                    </div>
                  </div>

                  {/* Single Photo Card */}
                  <div className="rounded-2xl border border-[#E6DFD3] bg-white overflow-hidden shadow-sm">
                    <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden group/img">
                      {displaySrc ? (
                        <>
                          <img
                            key={`${photo.id}-v${photo.version}-${photo.isAnimated ? 'anim' : 'still'}`}
                            src={displaySrc}
                            alt={photo.title}
                            onClick={() => setIsImageExpanded(true)}
                            title="Click to view larger"
                            className="w-full h-full object-cover cursor-zoom-in transition-transform duration-300 group-hover/img:scale-[1.01]"
                          />
                          <button
                            type="button"
                            onClick={() => setIsImageExpanded(true)}
                            title="View larger"
                            aria-label="View photo in larger view"
                            className="absolute top-3 right-3 p-2 rounded-xl bg-black/55 hover:bg-black/75 text-white backdrop-blur-xs shadow-sm transition-all cursor-pointer opacity-85 sm:opacity-0 sm:group-hover/img:opacity-100"
                          >
                            <Maximize2 className="w-4 h-4" />
                          </button>
                        </>
                      ) : photo.status === 'error' ? (
                        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-rose-50 text-rose-700 gap-2">
                          <AlertCircle className="w-7 h-7" />
                          <span className="text-sm font-bold">Photo generation failed</span>
                          <p className="text-xs text-rose-600 max-w-md">{photo.errorMsg}</p>
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => void handleGenerateSinglePhoto(selectedStyle)}
                              className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                            >
                              Try Again
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowPromptPicker(true)}
                              className="px-3.5 py-1.5 rounded-xl bg-white border border-rose-200 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
                            >
                              Edit Prompt
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center bg-gradient-to-br from-amber-50 via-white to-purple-50">
                          <Loader2 className="w-9 h-9 text-purple-600 animate-spin" />
                          <div>
                            <p className="text-sm font-bold text-purple-900">Creating your photograph...</p>
                            <p className="text-xs text-slate-500 mt-1 max-w-md line-clamp-2">
                              {photo.prompt}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Refining / Animating Overlay */}
                      {(photo.status === 'refining' || photo.isAnimating) && (
                        <div className="absolute inset-0 bg-slate-900/55 backdrop-blur-[1px] flex flex-col items-center justify-center text-white gap-2">
                          <Loader2 className="w-7 h-7 animate-spin text-amber-300" />
                          <span className="text-xs font-mono font-bold uppercase tracking-wider">
                            {photo.isAnimating ? 'Animating...' : 'Refining your photograph...'}
                          </span>
                        </div>
                      )}

                      {/* Badges */}
                      <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
                        {photo.isAnimated && (
                          <span className="px-2 py-0.5 rounded-md bg-purple-600/90 text-white text-[10px] font-mono font-bold uppercase flex items-center gap-1">
                            <Film className="w-3 h-3" />
                            Animated GIF
                          </span>
                        )}
                        {photo.version > 1 && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-600/90 text-white text-[10px] font-mono font-bold">
                            v{photo.version}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Photo Details & Motion Controls */}
                    <div className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-bold text-slate-900">{photo.title}</h4>
                          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{photo.caption}</p>
                        </div>

                        {photo.status === 'ready' && (
                          <div className="flex items-center gap-2 flex-wrap">
                            {photo.isAnimated && (
                              <select
                                value={photo.motionStyle}
                                disabled={photo.isAnimating}
                                onChange={(e) =>
                                  void handleToggleAnimate(e.target.value as PhotoMotionStyle)
                                }
                                className="px-2 py-1 rounded-lg border border-indigo-200 bg-indigo-50/60 text-indigo-800 text-[11px] font-semibold cursor-pointer"
                                title="Animation motion style"
                              >
                                {MOTION_OPTIONS.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.label}
                                  </option>
                                ))}
                              </select>
                            )}
                            <button
                              type="button"
                              disabled={photo.isAnimating}
                              onClick={() => void handleToggleAnimate()}
                              title={photo.motionReason}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                                photo.isAnimated
                                  ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                                  : 'bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700'
                              }`}
                            >
                              {photo.isAnimated ? (
                                <>
                                  <Pause className="w-3.5 h-3.5" />
                                  <span>Animated</span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-3.5 h-3.5" />
                                  <span>Animate</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                        <p className="text-[11px] text-slate-400 line-clamp-2 flex-1 min-w-0">
                          <span className="font-semibold text-slate-500">Prompt:</span> {photo.prompt}
                        </p>
                        {photo.status === 'ready' && (
                          <button
                            type="button"
                            onClick={() => setMobilePane('refine')}
                            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs cursor-pointer shrink-0"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Refine in Chat</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Chat Refinement Studio */}
            <div
              className={`${
                mobilePane === 'refine' ? 'flex-1 min-h-0 flex flex-col' : 'hidden lg:flex lg:flex-col'
              } lg:col-span-5 xl:col-span-4 bg-white overflow-hidden`}
            >
              {photo ? (
                <>
                  {/* Mini-Header */}
                  <div className="p-3 border-b border-[#EFECE7] bg-slate-50/70">
                    <div className="flex items-center gap-2.5">
                      {displaySrc && (
                        <button
                          type="button"
                          onClick={() => setIsImageExpanded(true)}
                          title="Tap to view larger"
                          aria-label="View photo in larger view"
                          className="relative w-20 h-12 rounded-lg overflow-hidden border border-purple-200/80 bg-slate-100 shadow-2xs shrink-0 cursor-zoom-in group/thumb"
                        >
                          <img
                            key={`inspector-${photo.id}-v${photo.version}-${photo.isAnimated ? 'anim' : 'still'}`}
                            src={displaySrc}
                            alt={photo.title}
                            className="w-full h-full object-cover group-hover/thumb:scale-105 transition-transform"
                          />
                          {(photo.status === 'refining' || photo.isAnimating) && (
                            <div className="absolute inset-0 bg-slate-900/55 flex items-center justify-center text-white">
                              <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                            </div>
                          )}
                          <span className="absolute bottom-0.5 right-0.5 px-1 py-px rounded bg-black/70 text-white text-[8px] font-mono font-bold leading-none">
                            v{photo.version}
                          </span>
                        </button>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <MessageSquare className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                          <h3 className="text-xs font-bold text-slate-800 truncate">
                            Refine: {photo.title}
                          </h3>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400 block mt-0.5">
                          {photo.status === 'generating'
                            ? 'Generating...'
                            : `Version ${photo.version}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Chat Transcript */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                    {photo.chatHistory.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[90%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                            msg.role === 'user'
                              ? 'bg-purple-600 text-white rounded-br-sm'
                              : 'bg-slate-100 text-slate-700 rounded-bl-sm'
                          }`}
                        >
                          {msg.text}
                        </div>
                        <span className="text-[9px] text-slate-400 mt-0.5 px-1">{msg.timestamp}</span>
                      </div>
                    ))}
                    {photo.status === 'refining' && (
                      <div className="flex items-center gap-2 text-xs text-purple-600 font-medium">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Refining your photograph...</span>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  {/* Quick Suggestion Chips */}
                  <div className="px-3 pt-2 pb-2 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-slate-100 [&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-400">
                    {QUICK_REFINEMENT_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        disabled={photo.status !== 'ready'}
                        onClick={() => void handleRefinePhoto(chip)}
                        className="shrink-0 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-purple-50 hover:text-purple-700 text-slate-600 text-[10px] font-medium transition-colors cursor-pointer disabled:opacity-40"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>

                  {/* Chat Input */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleRefinePhoto();
                    }}
                    className="p-3 border-t border-[#EFECE7] flex items-center gap-2 bg-white"
                  >
                    <input
                      type="text"
                      value={chatInput}
                      disabled={photo.status !== 'ready'}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder={`Describe changes for "${photo.title}"...`}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-400 disabled:bg-slate-50"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim() || photo.status !== 'ready'}
                      className="p-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white transition-colors cursor-pointer disabled:opacity-40"
                      title="Send refinement request"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-slate-400 gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-500 flex items-center justify-center">
                    <Wand2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-2 max-w-xs">
                    <p className="text-xs font-bold text-slate-700">Refinement Studio</p>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Pick one of the suggested prompts{' '}
                      <span className="hidden lg:inline">on the left</span>
                      <span className="lg:hidden">in the Prompt &amp; Generate tab</span> (or customize it) and click{' '}
                      <span className="font-semibold text-purple-700">Generate Photo</span>. Once your image is ready, you can refine it here in chat.
                    </p>
                    <button
                      type="button"
                      onClick={() => setMobilePane('studio')}
                      className="lg:hidden mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Go to Prompt &amp; Generate</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer Action Bar */}
          <div className="px-4 sm:px-6 py-3 sm:py-3.5 bg-white border-t border-[#EFECE7] flex items-center justify-between gap-2.5 sm:gap-3 shrink-0">
            <div className="hidden sm:flex text-xs text-slate-600 items-center gap-2 flex-wrap">
              {canSave ? (
                <>
                  <span className="font-bold text-slate-800">1 photo ready to save</span>
                  {photo?.isAnimated && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                      Animated GIF
                    </span>
                  )}
                </>
              ) : (
                <span className="text-slate-500">
                  Select or customize a prompt and generate your photo before saving.
                </span>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving || !canSave}
                onClick={() => void handleSavePhoto()}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold shadow-md shadow-amber-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving to Cloud Storage...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Photo to Story</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <AdminComponentTag name="AiPhotoGeneratorModal" />
        </motion.div>

        {/* Full-Screen Enlarged Photo Lightbox */}
        {isImageExpanded && displaySrc && photo && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Enlarged view of ${photo.title}`}
            onClick={() => setIsImageExpanded(false)}
            className="fixed inset-0 z-[70] bg-slate-950/92 backdrop-blur-sm flex flex-col items-center justify-center p-3 sm:p-6"
          >
            <button
              type="button"
              onClick={() => setIsImageExpanded(false)}
              aria-label="Close enlarged photo"
              className="absolute top-4 right-4 z-10 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-5xl w-full max-h-[88vh] flex flex-col items-center gap-3"
            >
              <img
                src={displaySrc}
                alt={photo.title}
                className="max-w-full max-h-[76vh] w-auto h-auto object-contain rounded-2xl shadow-2xl border border-white/10"
              />
              <div className="text-center max-w-2xl px-2 space-y-1">
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <h3 className="text-sm sm:text-base font-serif font-bold text-white">{photo.title}</h3>
                  <span className="px-2 py-0.5 rounded-full bg-white/15 text-amber-200 text-[10px] font-mono font-bold">
                    v{photo.version}
                  </span>
                  {photo.isAnimated && (
                    <span className="px-2 py-0.5 rounded-full bg-purple-600/80 text-white text-[10px] font-mono font-bold uppercase">
                      Animated GIF
                    </span>
                  )}
                </div>
                {photo.caption && (
                  <p className="text-xs text-slate-300 leading-relaxed">{photo.caption}</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AnimatePresence>
  );
}
