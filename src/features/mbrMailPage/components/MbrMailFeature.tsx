import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Inbox,
  Send,
  Star,
  Archive,
  Trash2,
  Plus,
  Check,
  AlertCircle,
} from 'lucide-react';
import {
  MailFolder,
  MbrMessageCreate,
  MbrMessageUpdate,
  MbrMessageView,
  mbrMessageApi,
  taskApi,
} from '@/src/services/api';
import { userManager } from '@/src/services/userManager';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { ComposeMessageModal } from './ComposeMessageModal';
import { MailPageHeaderPanel } from './MailPageHeaderPanel';
import { MailFoldersMenu, MailFolderMeta } from './MailFoldersMenu';
import MailMobileMenuBar from './MailMobileMenuBar';
import { MailFolderHeader } from './MailFolderHeader';
import { MailMessageList, SortDir, SortField } from './MailMessageList';
import { MailMessageReader } from './MailMessageReader';
import { MailRightColumn } from './MailRightColumn';
import {
  ConnectableMember,
  SANDBOX_CONNECTIONS,
  filterSandboxFolder,
  loadSandboxMail,
  sendSandboxMail,
  updateSandboxMailFlags,
} from '../utils/sandboxMail';

interface MbrMailFeatureProps {
  isSandbox: boolean;
  onClickBack?: () => void;
}

const FOLDERS: MailFolderMeta[] = [
  { id: 'inbox', label: 'Inbox', description: 'Private messages from your connected BackStory circle.', Icon: Inbox },
  { id: 'starred', label: 'Starred', description: 'Important conversations you pinned for quick access.', Icon: Star },
  { id: 'sent', label: 'Sent', description: 'Messages and replies you have sent to connections.', Icon: Send },
  { id: 'archive', label: 'Archive', description: 'Conversations saved out of your main inbox.', Icon: Archive },
  { id: 'trash', label: 'Trash', description: 'Deleted messages you can restore or remove permanently.', Icon: Trash2 },
];

export const MbrMailFeature: React.FC<MbrMailFeatureProps> = ({ isSandbox, onClickBack }) => {
  const storedMbr = userManager.getStoredMember();
  const selfMbrId = storedMbr?.mbrId || 'm-self';
  const selfName =
    [storedMbr?.mbrFirstName, storedMbr?.mbrLastName].filter(Boolean).join(' ').trim() ||
    'BackStory Member';

  const [activeFolder, setActiveFolder] = useState<MailFolder>('inbox');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [sortField, setSortField] = useState<SortField>('received');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const [messages, setMessages] = useState<MbrMessageView[]>([]);
  const [inboxUnreadBadge, setInboxUnreadBadge] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<MbrMessageView | null>(null);
  const [threadMessages, setThreadMessages] = useState<MbrMessageView[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);

  const folderAbortRef = useRef<AbortController | null>(null);
  const hasLoadedOnceRef = useRef<boolean>(false);
  const PAGE_SIZE = 50;

  // Debounce search input by 250ms so typing never fires an API call per keystroke
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const [connections, setConnections] = useState<ConnectableMember[]>([]);
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeInitialRecipients, setComposeInitialRecipients] = useState<ConnectableMember[]>([]);
  const [composeInitialSubject, setComposeInitialSubject] = useState('');
  const [sending, setSending] = useState(false);
  const composeReturnTabRef = useRef<string | null>(null);

  const [replyMode, setReplyMode] = useState<'reply' | 'replyAll' | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const notify = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 3200);
  };

  const broadcastMailUpdated = () => {
    window.dispatchEvent(new CustomEvent('mbr-mail-updated'));
  };

  const openCompose = () => {
    composeReturnTabRef.current = null;
    setComposeInitialRecipients([]);
    setComposeInitialSubject('');
    setComposeOpen(true);
  };

  const navigateBackIfLaunchedExternally = useCallback(() => {
    const returnTarget = composeReturnTabRef.current;
    composeReturnTabRef.current = null;
    if (!returnTarget) return;
    if (returnTarget === '__back__' && onClickBack) {
      onClickBack();
    } else {
      window.dispatchEvent(new CustomEvent('navigate-tab', { detail: { tab: returnTarget } }));
    }
  }, [onClickBack]);

  const handleComposeClose = useCallback(() => {
    setComposeOpen(false);
    navigateBackIfLaunchedExternally();
  }, [navigateBackIfLaunchedExternally]);

  // Auto-open Compose modal pre-filled with a recipient when navigated from a Connection Card's Message action
  useEffect(() => {
    type PendingComposePayload = ConnectableMember & { returnTab?: string };
    const consumePendingComposeRecipient = (recipient?: PendingComposePayload | null) => {
      let target: PendingComposePayload | null = recipient || null;
      if (!target) {
        try {
          const raw = sessionStorage.getItem('sb_mail_compose_recipient');
          if (raw) {
            target = JSON.parse(raw);
          }
        } catch {}
      }
      if (target && target.mbrId) {
        try {
          sessionStorage.removeItem('sb_mail_compose_recipient');
        } catch {}
        composeReturnTabRef.current = target.returnTab || '__back__';
        setActiveFolder('inbox');
        setSelectedMessage(null);
        setThreadMessages([]);
        setReplyMode(null);
        setComposeInitialRecipients([
          {
            mbrId: target.mbrId,
            displayName: target.displayName || 'BackStory Member',
            profilePic: target.profilePic || null,
          },
        ]);
        setComposeInitialSubject('');
        setComposeOpen(true);
      }
    };

    consumePendingComposeRecipient();

    const handleOpenMailCompose = (event: Event) => {
      const detail = (event as CustomEvent<PendingComposePayload>).detail;
      consumePendingComposeRecipient(detail);
    };
    window.addEventListener('open-mail-compose', handleOpenMailCompose);
    return () => window.removeEventListener('open-mail-compose', handleOpenMailCompose);
  }, []);

  const handleSelectFolder = (folder: MailFolder) => {
    setActiveFolder(folder);
    setSelectedMessage(null);
    setThreadMessages([]);
    setReplyMode(null);
  };

  // Load connected members once for the multi-recipient Compose picker
  useEffect(() => {
    let mounted = true;
    const loadConnections = async () => {
      if (isSandbox) {
        if (mounted) setConnections(SANDBOX_CONNECTIONS);
        return;
      }
      try {
        const connectedMembers = await taskApi.getMembers({
          viewer_mbr_id: selfMbrId,
          connected_only: true,
          limit: 200,
        });
        const mbrList = (connectedMembers || [])
          .filter((m) => m.mbrId && m.mbrId !== selfMbrId)
          .map((m) => ({
            mbrId: m.mbrId,
            displayName:
              [m.mbrFirstName, m.mbrLastName].filter(Boolean).join(' ').trim() ||
              'BackStory Member',
            profilePic: m.mbrProfilePic || null,
          }))
          .sort((a, b) => a.displayName.localeCompare(b.displayName));
        if (mounted) setConnections(mbrList);
      } catch (err) {
        console.warn('Could not load member connections for mail picker:', err);
        if (mounted) setConnections([]);
      }
    };
    void loadConnections();
    return () => {
      mounted = false;
    };
  }, [isSandbox, selfMbrId]);

  const loadFolder = useCallback(
    async (
      folder: MailFolder,
      query: string,
      options?: { silent?: boolean; append?: boolean; skip?: number; includeUnreadSummary?: boolean }
    ) => {
      const isAppend = Boolean(options?.append);
      const skip = options?.skip ?? 0;

      // Cancel any superseded in-flight folder fetch
      if (!isAppend && folderAbortRef.current) {
        folderAbortRef.current.abort();
      }
      const controller = new AbortController();
      if (!isAppend) {
        folderAbortRef.current = controller;
      }

      if (isAppend) {
        setLoadingMore(true);
      } else if (options?.silent && hasLoadedOnceRef.current) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        if (isSandbox) {
          const all = loadSandboxMail(selfMbrId, selfName);
          const inboxItems = filterSandboxFolder(all, 'inbox', '');
          setInboxUnreadBadge(inboxItems.filter((m) => !m.isReadFlag).length);
          setMessages(filterSandboxFolder(all, folder, query));
          setHasMore(false);
          hasLoadedOnceRef.current = true;
        } else {
          // Only call getUnreadSummary when needed (avoid extra 5-row backend query on every search/folder switch)
          const shouldFetchSummary =
            Boolean(options?.includeUnreadSummary) ||
            (!hasLoadedOnceRef.current && (folder !== 'inbox' || Boolean(query.trim())));

          const [list, summary] = await Promise.all([
            mbrMessageApi.getFolder(folder, query, skip, PAGE_SIZE, controller.signal),
            shouldFetchSummary
              ? mbrMessageApi.getUnreadSummary(controller.signal).catch(() => null)
              : Promise.resolve(null),
          ]);

          if (controller.signal.aborted) return;

          const safeList = Array.isArray(list) ? list : [];
          setHasMore(safeList.length === PAGE_SIZE);
          setMessages((prev) => (isAppend ? [...prev, ...safeList] : safeList));
          hasLoadedOnceRef.current = true;

          if (summary && typeof summary.unreadCount === 'number') {
            setInboxUnreadBadge(summary.unreadCount);
          } else if (folder === 'inbox' && !query.trim() && !isAppend && safeList.length < PAGE_SIZE) {
            setInboxUnreadBadge(safeList.filter((m) => !m.isReadFlag).length);
          }
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || controller.signal.aborted) {
          return;
        }
        console.warn('Could not load mail folder, using sandbox fallback:', err);
        const all = loadSandboxMail(selfMbrId, selfName);
        setInboxUnreadBadge(filterSandboxFolder(all, 'inbox', '').filter((m) => !m.isReadFlag).length);
        setMessages(filterSandboxFolder(all, folder, query));
        setHasMore(false);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [isSandbox, selfMbrId, selfName]
  );

  useEffect(() => {
    void loadFolder(activeFolder, debouncedSearchQuery, {
      silent: hasLoadedOnceRef.current && Boolean(debouncedSearchQuery.trim()),
    });
    return () => {
      folderAbortRef.current?.abort();
    };
  }, [activeFolder, debouncedSearchQuery, loadFolder]);

  const handleLoadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    void loadFolder(activeFolder, debouncedSearchQuery, {
      append: true,
      skip: messages.length,
    });
  }, [loadingMore, hasMore, loadFolder, activeFolder, debouncedSearchQuery, messages.length]);

  useEffect(() => {
    const onOpenCompose = (e: Event) => {
      const detail = (e as CustomEvent<{ recipients?: ConnectableMember[]; subject?: string }>).detail;
      setComposeInitialRecipients(detail?.recipients || []);
      setComposeInitialSubject(detail?.subject || '');
      setComposeOpen(true);
    };
    window.addEventListener('open-compose-mail', onOpenCompose);
    return () => window.removeEventListener('open-compose-mail', onOpenCompose);
  }, []);

  const handleSortClick = useCallback((field: SortField) => {
    setSortField((prevField) => {
      if (prevField === field) {
        setSortDir((prevDir) => (prevDir === 'asc' ? 'desc' : 'asc'));
        return prevField;
      }
      setSortDir(field === 'received' ? 'desc' : 'asc');
      return field;
    });
  }, []);

  const handleToggleUnreadOnly = useCallback(() => {
    setUnreadOnly((v) => !v);
  }, []);

  const getPrimaryParty = useCallback(
    (m: MbrMessageView) =>
      activeFolder === 'sent'
        ? m.recipients.map((r) => r.displayName).join(', ') || 'Recipients'
        : m.senderName,
    [activeFolder]
  );

  const displayedMessages = useMemo(() => {
    const base =
      unreadOnly && activeFolder !== 'sent'
        ? messages.filter((m) => !m.isReadFlag)
        : messages;

    if (sortField === 'received') {
      // Pre-parse timestamps once (O(N) instead of O(N log N) Date allocations inside comparator)
      const decorated = base.map((m) => ({
        msg: m,
        ts: Date.parse(m.messageCreatedAt) || 0,
      }));
      decorated.sort((a, b) => (sortDir === 'asc' ? a.ts - b.ts : b.ts - a.ts));
      return decorated.map((d) => d.msg);
    }

    return [...base].sort((a, b) => {
      const cmp =
        sortField === 'from'
          ? getPrimaryParty(a).localeCompare(getPrimaryParty(b), undefined, { sensitivity: 'base' })
          : (a.messageSubject || '').localeCompare(b.messageSubject || '', undefined, {
              sensitivity: 'base',
            });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [messages, unreadOnly, activeFolder, sortField, sortDir, getPrimaryParty]);

  const openThread = useCallback(async (msg: MbrMessageView) => {
    setSelectedMessage(msg);
    setReplyMode(null);
    setReplyBody('');
    setLoadingThread(true);
    try {
      const wasUnread = !msg.isReadFlag && activeFolder !== 'sent';
      if (isSandbox) {
        if (!msg.isReadFlag) {
          updateSandboxMailFlags(selfMbrId, selfName, msg.mbrMessageId, { isReadFlag: true });
        }
        const all = loadSandboxMail(selfMbrId, selfName);
        const thread = all
          .filter((m) => m.mbrMessageThreadId === msg.mbrMessageThreadId)
          .sort((a, b) => new Date(a.messageCreatedAt).getTime() - new Date(b.messageCreatedAt).getTime());
        setThreadMessages(thread);
        setMessages((prev) =>
          prev.map((m) => (m.mbrMessageId === msg.mbrMessageId ? { ...m, isReadFlag: true } : m))
        );
      } else {
        const thread = await mbrMessageApi.getThread(msg.mbrMessageThreadId);
        setThreadMessages(Array.isArray(thread) ? thread : [msg]);
        setMessages((prev) =>
          prev.map((m) =>
            m.mbrMessageThreadId === msg.mbrMessageThreadId ? { ...m, isReadFlag: true } : m
          )
        );
      }
      if (wasUnread) {
        setInboxUnreadBadge((c) => Math.max(0, c - 1));
      }
      broadcastMailUpdated();
    } catch {
      setThreadMessages([msg]);
    } finally {
      setLoadingThread(false);
    }
  }, [activeFolder, isSandbox, selfMbrId, selfName]);

  const handleComposeSend = async (payload: MbrMessageCreate) => {
    setSending(true);
    try {
      if (isSandbox) {
        sendSandboxMail(selfMbrId, selfName, payload, connections);
      } else {
        await mbrMessageApi.send(payload);
      }
      setComposeOpen(false);
      broadcastMailUpdated();
      if (composeReturnTabRef.current) {
        navigateBackIfLaunchedExternally();
        return;
      }
      notify(
        'success',
        `Message sent to ${payload.recipientMbrIds.length} member${payload.recipientMbrIds.length > 1 ? 's' : ''}`
      );
      if (activeFolder === 'sent') {
        void loadFolder('sent', searchQuery);
      }
    } finally {
      setSending(false);
    }
  };

  const handleQuickReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMessage || !replyBody.trim() || !replyMode) return;
    const latest = threadMessages[threadMessages.length - 1] || selectedMessage;

    const targetSet = new Set<string>();
    if (latest.senderMbrId && latest.senderMbrId !== selfMbrId) {
      targetSet.add(latest.senderMbrId);
    }
    if (replyMode === 'replyAll' || targetSet.size === 0) {
      for (const r of latest.recipients) {
        if (r.mbrId !== selfMbrId) targetSet.add(r.mbrId);
      }
    }
    const supportTicketId =
      latest.supportTicketId ||
      threadMessages.find((m) => m.supportTicketId)?.supportTicketId ||
      undefined;
    const recipientMbrIds = Array.from(targetSet);
    if (recipientMbrIds.length === 0 && !supportTicketId) {
      notify('error', 'No other participants to reply to on this thread.');
      return;
    }

    const subj = latest.messageSubject.toLowerCase().startsWith('re:')
      ? latest.messageSubject
      : `Re: ${latest.messageSubject}`;

    setSending(true);
    try {
      const payload: MbrMessageCreate = {
        recipientMbrIds,
        messageSubject: subj,
        messageBody: replyBody.trim(),
        mbrMessageThreadId: latest.mbrMessageThreadId,
        parentMessageId: latest.mbrMessageId,
        supportTicketId,
      };
      let created: MbrMessageView;
      if (isSandbox) {
        created = sendSandboxMail(selfMbrId, selfName, payload, connections);
      } else {
        created = await mbrMessageApi.send(payload);
      }
      setThreadMessages((prev) => [...prev, created]);
      setReplyBody('');
      setReplyMode(null);
      broadcastMailUpdated();
      notify('success', replyMode === 'replyAll' ? 'Reply All sent' : 'Reply sent');
    } catch (err: any) {
      notify('error', err?.message || 'Failed to send reply.');
    } finally {
      setSending(false);
    }
  };

  const handleUpdateFlag = useCallback(
    async (msg: MbrMessageView, patch: MbrMessageUpdate, toastText?: string) => {
      // Optimistically update the visible list and unread badge immediately (no full-list spinner)
      const prevMessages = messages;
      const prevBadge = inboxUnreadBadge;
      const removesFromCurrentFolder =
        Boolean(patch.isPurgedFlag) ||
        (Boolean(patch.isDeletedFlag) && activeFolder !== 'trash') ||
        (patch.isDeletedFlag === false && activeFolder === 'trash') ||
        (patch.isArchivedFlag === true && activeFolder === 'inbox') ||
        (patch.isArchivedFlag === false && activeFolder === 'archive') ||
        (patch.isStarredFlag === false && activeFolder === 'starred');

      setMessages((curr) =>
        removesFromCurrentFolder
          ? curr.filter((m) => m.mbrMessageId !== msg.mbrMessageId)
          : curr.map((m) => (m.mbrMessageId === msg.mbrMessageId ? { ...m, ...patch } : m))
      );

      if (activeFolder !== 'sent') {
        if (patch.isReadFlag === true && !msg.isReadFlag) {
          setInboxUnreadBadge((c) => Math.max(0, c - 1));
        } else if (patch.isReadFlag === false && msg.isReadFlag) {
          setInboxUnreadBadge((c) => c + 1);
        } else if (
          !msg.isReadFlag &&
          (patch.isDeletedFlag || patch.isArchivedFlag || patch.isPurgedFlag)
        ) {
          setInboxUnreadBadge((c) => Math.max(0, c - 1));
        }
      }

      if (patch.isDeletedFlag || patch.isArchivedFlag || patch.isPurgedFlag || patch.isReadFlag === false) {
        setSelectedMessage(null);
        setThreadMessages([]);
      } else if (selectedMessage?.mbrMessageId === msg.mbrMessageId) {
        setSelectedMessage((prev) => (prev ? { ...prev, ...patch } : null));
      }

      try {
        if (isSandbox) {
          updateSandboxMailFlags(selfMbrId, selfName, msg.mbrMessageId, patch);
        } else {
          await mbrMessageApi.updateFlags(msg.mbrMessageId, patch);
        }
        broadcastMailUpdated();
        if (toastText) notify('success', toastText);
      } catch (err: any) {
        // Roll back optimistic state if the server mutation failed
        setMessages(prevMessages);
        setInboxUnreadBadge(prevBadge);
        notify('error', err?.message || 'Could not update message.');
      }
    },
    [messages, inboxUnreadBadge, activeFolder, selectedMessage, isSandbox, selfMbrId, selfName]
  );

  const activeFolderMeta = FOLDERS.find((f) => f.id === activeFolder) || FOLDERS[0];
  const latestInThread = threadMessages[threadMessages.length - 1] || selectedMessage;
  const hasMultipleOtherParticipants = useMemo(() => {
    if (!latestInThread) return false;
    const others = new Set<string>();
    if (latestInThread.senderMbrId !== selfMbrId) others.add(latestInThread.senderMbrId);
    for (const r of latestInThread.recipients) {
      if (r.mbrId !== selfMbrId) others.add(r.mbrId);
    }
    return others.size > 1;
  }, [latestInThread, selfMbrId]);

  return (
    <div className="w-full relative space-y-4 lg:space-y-0">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-20 right-4 z-50 px-4 py-3 rounded-2xl shadow-lg font-serif text-xs font-bold flex items-center gap-2 ${
            notification.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
          }`}
        >
          {notification.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Mobile Sticky Menu Bar (< lg, pinned to bottom edge of top header) */}
      <MailMobileMenuBar
        activeFolder={activeFolder}
        inboxUnreadBadge={inboxUnreadBadge}
        onSelectFolder={handleSelectFolder}
        onCompose={openCompose}
      />

      {/* 3-Column Connections-Style Grid: Left (3) | Center (6) | Right (3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 max-w-7xl w-full mx-auto items-start">
        {/* LEFT COLUMN */}
        <aside className="hidden lg:block lg:col-span-3 space-y-6">
          <MailPageHeaderPanel onCompose={openCompose} />
          <MailFoldersMenu
            folders={FOLDERS}
            activeFolder={activeFolder}
            inboxUnreadBadge={inboxUnreadBadge}
            onSelectFolder={handleSelectFolder}
          />
        </aside>

        {/* CENTER COLUMN */}
        <main className="lg:col-span-6 min-w-0 space-y-5">
          <MailFolderHeader
            folder={activeFolderMeta}
            loading={loading || refreshing}
            onSync={() =>
              void loadFolder(activeFolder, debouncedSearchQuery, {
                silent: true,
                includeUnreadSummary: true,
              })
            }
          />

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xs overflow-hidden min-h-[540px] flex flex-col">
            {!selectedMessage ? (
              <MailMessageList
                activeFolder={activeFolder}
                folderLabel={activeFolderMeta.label}
                messages={displayedMessages}
                loading={loading}
                refreshing={refreshing}
                hasMore={hasMore}
                loadingMore={loadingMore}
                searchQuery={searchQuery}
                unreadOnly={unreadOnly}
                sortField={sortField}
                sortDir={sortDir}
                onSearchChange={setSearchQuery}
                onToggleUnreadOnly={handleToggleUnreadOnly}
                onSortClick={handleSortClick}
                onOpenMessage={openThread}
                onUpdateFlag={handleUpdateFlag}
                onLoadMore={handleLoadMore}
                getPrimaryParty={getPrimaryParty}
              />
            ) : (
              <MailMessageReader
                activeFolder={activeFolder}
                folderLabel={activeFolderMeta.label}
                selectedMessage={selectedMessage}
                threadMessages={threadMessages}
                loadingThread={loadingThread}
                replyMode={replyMode}
                replyBody={replyBody}
                sending={sending}
                hasMultipleOtherParticipants={hasMultipleOtherParticipants}
                onBack={() => {
                  setSelectedMessage(null);
                  setThreadMessages([]);
                  setReplyMode(null);
                }}
                onUpdateFlag={(m, patch, toastText) => void handleUpdateFlag(m, patch, toastText)}
                onSetReplyMode={setReplyMode}
                onReplyBodyChange={setReplyBody}
                onSubmitReply={(e) => void handleQuickReply(e)}
              />
            )}
          </div>
        </main>

        {/* RIGHT COLUMN */}
        <aside className="hidden lg:block lg:col-span-3">
          <MailRightColumn />
        </aside>
      </div>

      <ComposeMessageModal
        isOpen={composeOpen}
        connections={connections}
        initialRecipients={composeInitialRecipients}
        initialSubject={composeInitialSubject}
        sending={sending}
        onClose={handleComposeClose}
        onSend={handleComposeSend}
      />

      <AdminComponentTag name="MbrMailFeature" />
    </div>
  );
};
