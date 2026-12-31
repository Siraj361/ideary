import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Send, Plus, Trash2, ArrowLeft, Check, CheckCheck, X } from 'lucide-react';
import { AuthState, User } from '../types/index';
import { UserStatusDot } from '../components/UserStatusDot';
import { apiService } from '../services/api';
import { socket, useIsOnline } from '../services/socket';
import { getImageUrl } from '../utils/imageUrl';

interface Conversation {
  userId: string; // har user ke sath ek hi conversation, is liye yehi key hai
  username: string;
  avatar: string;
  isOnline: boolean;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  content: string;
  timestamp: string;
  isOwn: boolean;
  isRead: boolean;
  failed?: boolean;
}

interface MessagesProps {
  auth: AuthState;
  onLogout: () => void;
}

const TYPING_REPEAT_MS = 2000; // typing:start itni der mein ek baar
const TYPING_IDLE_MS   = 1500; // likhna rukne par typing:stop
const TYPING_HIDE_MS   = 4000; // typing:stop na pohanche to khud chhupao

// ─── Helpers ──────────────────────────────────────────────
const formatTime = (dateStr: any): string => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const fallbackAvatar = (id: string) => `https://api.dicebear.com/7.x/avataaars/svg?seed=${id}`;
const avatarUrl = (avatar: string, id: string) => getImageUrl(avatar) || fallbackAvatar(id);

const isTemp = (id: string) => id.startsWith('temp_');

const mapToConversation = (msg: any, myId: string): Conversation => {
  const isMe = String(msg.sender_id) === myId;
  const other = isMe ? msg.receiver : msg.sender;
  return {
    userId: String(isMe ? msg.receiver_id : msg.sender_id),
    username: other?.username || 'Unknown',
    avatar: other?.avatar || '',
    isOnline: other?.is_online || false,
    lastMessage: msg.message || '📎 Media',
    lastMessageTime: formatTime(msg.createdAt),
    unreadCount: msg.unread_count || 0,
  };
};

const userToConversation = (user: any): Conversation => ({
  userId: String(user.id),
  username: user.username || 'Unknown',
  avatar: user.avatar || '',
  isOnline: user.is_online || false,
  lastMessage: '',
  lastMessageTime: '',
  unreadCount: 0,
});

const mapToMessage = (msg: any, myId: string): Message => ({
  id: String(msg.id),
  senderId: String(msg.sender_id),
  senderName: msg.sender?.username || 'Unknown',
  senderAvatar: msg.sender?.avatar || '',
  content: msg.message || (msg.media_url ? '📎 Media' : ''),
  timestamp: formatTime(msg.createdAt),
  isOwn: String(msg.sender_id) === myId,
  isRead: Boolean(msg.is_read),
});

// Naya message add karo. Same id ya us ka temp (optimistic) version ho to replace karo.
const upsertMessage = (list: Message[], msg: Message, clientId?: string): Message[] => {
  const index = list.findIndex(m => m.id === msg.id || m.id === clientId);
  if (index === -1) return [...list, msg];
  return list
    .map((m, i) => (i === index ? { ...msg, isRead: msg.isRead || m.isRead } : m))
    .filter((m, i) => i === index || (m.id !== msg.id && m.id !== clientId));
};

// Conversation ko taaza message ke sath list ke upar lao
const bumpConversation = (list: Conversation[], conv: Conversation, addUnread: boolean): Conversation[] => {
  const existing = list.find(c => c.userId === conv.userId);
  const unreadCount = (existing?.unreadCount ?? 0) + (addUnread ? 1 : 0);
  return [{ ...conv, unreadCount }, ...list.filter(c => c.userId !== conv.userId)];
};

export const Messages: React.FC<MessagesProps> = ({ auth, onLogout }) => {
  const myId = String(auth.user?.id || '');
  const [searchParams, setSearchParams] = useSearchParams();
  const userParam = searchParams.get('user'); // /messages?user=5 se seedha chat khulti hai

  const [conversations, setConversations]               = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages]                         = useState<Message[]>([]);
  const [hasOlder, setHasOlder]                         = useState(false);
  const [loadingOlder, setLoadingOlder]                 = useState(false);
  const [messageInput, setMessageInput]                 = useState('');
  const [searchQuery, setSearchQuery]                   = useState('');
  const [isTyping, setIsTyping]                         = useState(false);
  const [loadingInbox, setLoadingInbox]                 = useState(true);
  const [loadingMessages, setLoadingMessages]           = useState(false);
  const [mobileView, setMobileView]                     = useState<'inbox' | 'chat'>('inbox');
  const [sessionError, setSessionError]                 = useState(false);
  const [isNewChat, setIsNewChat]                       = useState(false);
  const [userResults, setUserResults]                   = useState<User[]>([]);

  const selectedUserId = selectedConversation?.userId ?? null;
  const selectedOnline = useIsOnline(selectedConversation?.userId, selectedConversation?.isOnline);

  const messagesEndRef  = useRef<HTMLDivElement>(null);
  const selectedIdRef   = useRef<string | null>(null);
  const hideTypingTimer = useRef<ReturnType<typeof setTimeout>>();
  const idleTimer       = useRef<ReturnType<typeof setTimeout>>();
  const lastTypingSent  = useRef(0);

  selectedIdRef.current = selectedUserId;

  // ─── Session expire ───────────────────────────────────
  const handleError = (err: any, label: string) => {
    const msg = String(err?.response?.data?.message || err?.message || '').toLowerCase();
    if (msg.includes('jwt') || msg.includes('session expired')) {
      setSessionError(true);
      setTimeout(onLogout, 2000);
      return;
    }
    console.error(`${label}:`, err);
  };

  // ─── Load ─────────────────────────────────────────────
  const loadInbox = useCallback(async () => {
    try {
      const data = await apiService.getInbox();
      setConversations(data.map((msg: any) => mapToConversation(msg, myId)));
    } catch (err) {
      handleError(err, 'Inbox load error');
    } finally {
      setLoadingInbox(false);
    }
  }, [myId]);

  const loadMessages = useCallback(async (userId: string) => {
    try {
      const { data, total } = await apiService.getConversation(userId);
      if (selectedIdRef.current !== userId) return; // is dauran doosri chat khul gayi
      const fetched = data.map((msg: any) => mapToMessage(msg, myId));
      const lastId = Number(fetched[fetched.length - 1]?.id ?? 0);
      // Jo messages load ke dauran aaye ya abhi bheje ja rahe hain unko mat khona
      setMessages(prev => [
        ...fetched,
        ...prev.filter(m => isTemp(m.id) || Number(m.id) > lastId),
      ]);
      setHasOlder(total > data.length);
    } catch (err) {
      handleError(err, 'Messages load error');
    } finally {
      if (selectedIdRef.current === userId) setLoadingMessages(false);
    }
  }, [myId]);

  const loadOlder = async () => {
    const oldest = messages.find(m => !isTemp(m.id));
    if (!selectedUserId || !oldest || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const { data, total } = await apiService.getConversation(selectedUserId, oldest.id);
      if (selectedIdRef.current !== selectedUserId) return;
      setMessages(prev => [...data.map((msg: any) => mapToMessage(msg, myId)), ...prev]);
      setHasOlder(total > data.length);
    } catch (err) {
      handleError(err, 'Older messages error');
    } finally {
      setLoadingOlder(false);
    }
  };

  useEffect(() => {
    if (myId) loadInbox();
  }, [myId, loadInbox]);

  useEffect(() => {
    setMessages([]);
    setHasOlder(false);
    setIsTyping(false);
    setMessageInput('');
    if (!selectedUserId) return;

    setLoadingMessages(true);
    loadMessages(selectedUserId);

    // Chat badalne ya page chhorne par "typing" band karo
    return () => {
      clearTimeout(idleTimer.current);
      if (lastTypingSent.current) stopTyping(selectedUserId);
    };
  }, [selectedUserId, loadMessages]);

  // ─── Socket events ────────────────────────────────────
  useEffect(() => {
    if (!myId) return;

    const markRead = (userId: string) => {
      apiService.markConversationRead(userId).catch(err => handleError(err, 'Mark read error'));
    };
    const isViewing = (userId: string) =>
      selectedIdRef.current === userId && document.visibilityState === 'visible';

    const onReceive = (data: any) => {
      const senderId = String(data.sender_id);
      setConversations(prev => bumpConversation(prev, mapToConversation(data, myId), !isViewing(senderId)));

      if (selectedIdRef.current === senderId) {
        setIsTyping(false);
        setMessages(prev => upsertMessage(prev, mapToMessage(data, myId)));
        if (isViewing(senderId)) markRead(senderId);
      }
    };

    // Mera apna message, kisi bhi tab se
    const onSent = (data: any) => {
      setConversations(prev => bumpConversation(prev, mapToConversation(data, myId), false));
      if (selectedIdRef.current === String(data.receiver_id)) {
        setMessages(prev => upsertMessage(prev, mapToMessage(data, myId), data.client_id));
      }
    };

    // Doosre ne mere messages parh liye
    const onRead = ({ readerId, lastReadId }: { readerId: string; lastReadId: number }) => {
      if (selectedIdRef.current !== String(readerId)) return;
      setMessages(prev => prev.map(m =>
        m.isOwn && Number(m.id) <= lastReadId ? { ...m, isRead: true } : m
      ));
    };

    // Maine ye chat parh li, is ya doosre tab mein
    const onConversationRead = ({ userId }: { userId: string }) => {
      setConversations(prev => prev.map(c =>
        c.userId === String(userId) ? { ...c, unreadCount: 0 } : c
      ));
    };

    const onDeleted = ({ messageId }: { messageId: number }) => {
      setMessages(prev => prev.filter(m => m.id !== String(messageId)));
      loadInbox(); // aakhri message badal sakta hai
    };

    const onTypingShow = ({ senderId }: { senderId: string }) => {
      if (selectedIdRef.current !== String(senderId)) return;
      setIsTyping(true);
      clearTimeout(hideTypingTimer.current);
      hideTypingTimer.current = setTimeout(() => setIsTyping(false), TYPING_HIDE_MS);
    };
    const onTypingHide = ({ senderId }: { senderId: string }) => {
      if (selectedIdRef.current === String(senderId)) setIsTyping(false);
    };

    // Internet wapas aane par jo messages miss hue wo le aao
    const onConnect = () => {
      loadInbox();
      if (selectedIdRef.current) loadMessages(selectedIdRef.current);
    };

    const onVisible = () => {
      if (selectedIdRef.current && isViewing(selectedIdRef.current)) markRead(selectedIdRef.current);
    };

    const events: [string, (data: any) => void][] = [
      ['connect', onConnect],
      ['message:receive', onReceive],
      ['message:sent', onSent],
      ['messages:read', onRead],
      ['conversation:read', onConversationRead],
      ['message:deleted', onDeleted],
      ['typing:show', onTypingShow],
      ['typing:hide', onTypingHide],
    ];
    events.forEach(([event, handler]) => socket.on(event, handler));
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      events.forEach(([event, handler]) => socket.off(event, handler));
      document.removeEventListener('visibilitychange', onVisible);
      clearTimeout(hideTypingTimer.current);
    };
  }, [myId, loadInbox, loadMessages]);

  // ─── Auto scroll (purane messages load hone par nahi) ──
  const lastMessageId = messages[messages.length - 1]?.id;
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [lastMessageId, isTyping]);

  // ─── Chat kholna ──────────────────────────────────────
  const openConversation = (conv: Conversation) => {
    setSelectedConversation(conv);
    setMobileView('chat');
    setIsNewChat(false);
    setSearchQuery('');
  };

  const handleBack = () => {
    setMobileView('inbox');
    setSelectedConversation(null);
  };

  useEffect(() => {
    if (!userParam || !myId) return;
    let cancelled = false;
    if (userParam !== myId) {
      apiService.getUser(userParam)
        .then(user => {
          if (cancelled || !user) return;
          openConversation(userToConversation(user));
          setSearchParams({}, { replace: true });
        })
        .catch(err => handleError(err, 'User load error'));
    }
    return () => { cancelled = true; };
  }, [userParam, myId]);

  // ─── Nayi chat ke liye user search ────────────────────
  useEffect(() => {
    const query = searchQuery.trim();
    if (!isNewChat || !query) {
      setUserResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      apiService.searchUsers(query)
        .then(users => { if (!cancelled) setUserResults(users); })
        .catch(err => handleError(err, 'User search error'));
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isNewChat, searchQuery]);

  // ─── Typing ───────────────────────────────────────────
  const stopTyping = (receiverId: string) => {
    clearTimeout(idleTimer.current);
    lastTypingSent.current = 0;
    if (socket.connected) socket.emit('typing:stop', { receiverId });
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessageInput(e.target.value);
    if (!selectedUserId) return;
    if (!e.target.value) {
      stopTyping(selectedUserId);
      return;
    }

    const now = Date.now();
    if (socket.connected && now - lastTypingSent.current > TYPING_REPEAT_MS) {
      lastTypingSent.current = now;
      socket.emit('typing:start', { receiverId: selectedUserId });
    }
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => stopTyping(selectedUserId), TYPING_IDLE_MS);
  };

  // ─── Send ─────────────────────────────────────────────
  const sendText = async (text: string, tempId: string) => {
    if (!selectedUserId) return;
    const receiverId = selectedUserId;

    // Retry par message list ke aakhir mein aata hai
    setMessages(prev => [...prev.filter(m => m.id !== tempId), {
      id: tempId,
      senderId: myId,
      senderName: auth.user?.username || 'You',
      senderAvatar: auth.user?.avatar || '',
      content: text,
      timestamp: formatTime(new Date()),
      isOwn: true,
      isRead: false,
    }]);

    try {
      const { data } = await apiService.sendMessage(receiverId, text, tempId);
      setConversations(prev => bumpConversation(prev, mapToConversation(data, myId), false));
      if (selectedIdRef.current === receiverId) {
        setMessages(prev => upsertMessage(prev, mapToMessage(data, myId), tempId));
      }
    } catch (err) {
      setMessages(prev => prev.map(m => (m.id === tempId ? { ...m, failed: true } : m)));
      handleError(err, 'Send failed');
    }
  };

  const handleSendMessage = () => {
    const text = messageInput.trim();
    if (!text || !selectedUserId) return;
    setMessageInput('');
    stopTyping(selectedUserId);
    sendText(text, `temp_${Date.now()}_${Math.random().toString(36).slice(2)}`);
  };

  // ─── Delete ───────────────────────────────────────────
  const handleDeleteMessage = async (messageId: string) => {
    if (!isTemp(messageId)) {
      try {
        await apiService.deleteMessage(messageId);
      } catch (err) {
        handleError(err, 'Delete failed');
        return;
      }
    }
    setMessages(prev => prev.filter(m => m.id !== messageId));
  };

  const filteredConversations = conversations.filter(c =>
    c.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!auth.isAuthenticated) {
    return <p className="text-center text-gray-400 py-12">Messages dekhne ke liye login karein</p>;
  }

  // ✅ Session expired banner
  if (sessionError) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-64px)]">
        <div className="text-center bg-gray-800 border border-red-500 rounded-xl p-8 max-w-sm">
          <p className="text-2xl mb-2">⚠️</p>
          <h2 className="text-white font-bold text-lg mb-2">Session Expire Ho Gayi</h2>
          <p className="text-gray-400 text-sm">Dobara login kar rahe hain...</p>
          <div className="mt-4 w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      </div>
    );
  }

  // ─── Inbox Panel ──────────────────────────────────────
  const InboxPanel = (
    <div className={`
      w-full lg:w-80 bg-gray-900 border-gray-800 flex flex-col overflow-hidden
      ${mobileView === 'inbox' ? 'flex' : 'hidden'}
      lg:flex lg:rounded-lg lg:border
    `}>
      <div className="p-4 border-b border-gray-800">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">Messages</h2>
          <button
            onClick={() => { setIsNewChat(prev => !prev); setSearchQuery(''); }}
            className="p-2 rounded-lg hover:bg-gray-800 transition-colors"
            title={isNewChat ? 'Close' : 'New chat'}
            aria-label={isNewChat ? 'Close' : 'New chat'}
          >
            {isNewChat ? <X className="w-5 h-5 text-gray-400" /> : <Plus className="w-5 h-5 text-gray-400" />}
          </button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder={isNewChat ? 'Search users...' : 'Search conversations...'}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg
                       text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {isNewChat ? (
          userResults.length === 0 ? (
            <p className="text-center text-gray-500 mt-8 text-sm">
              {searchQuery.trim() ? 'Koi user nahi mila' : 'Kis se baat karni hai? Naam likhein'}
            </p>
          ) : (
            userResults.map(user => (
              <button
                key={user.id}
                onClick={() => openConversation(userToConversation(user))}
                className="w-full p-4 border-b border-gray-800 hover:bg-gray-800/50 transition-colors text-left flex items-center gap-3"
              >
                <img
                  src={avatarUrl(user.avatar, user.id)}
                  alt={user.username}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <span className="font-semibold text-white truncate">{user.username}</span>
              </button>
            ))
          )
        ) : loadingInbox ? (
          <div className="flex justify-center items-center h-20">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredConversations.length === 0 ? (
          <p className="text-center text-gray-500 mt-8 text-sm">Koi conversation nahi</p>
        ) : (
          filteredConversations.map(conv => (
            <button
              key={conv.userId}
              onClick={() => openConversation(conv)}
              className={`w-full p-4 border-b border-gray-800 hover:bg-gray-800/50 transition-colors text-left ${
                selectedUserId === conv.userId ? 'bg-gray-800' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="relative flex-shrink-0">
                  <img
                    src={avatarUrl(conv.avatar, conv.userId)}
                    alt={conv.username}
                    className="w-12 h-12 rounded-full"
                  />
                  <UserStatusDot
                    userId={conv.userId}
                    isOnline={conv.isOnline}
                    className="absolute bottom-0 right-0 ring-2 ring-gray-900"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-semibold text-white truncate">{conv.username}</h3>
                    <span className="text-xs text-gray-500 flex-shrink-0">{conv.lastMessageTime}</span>
                  </div>
                  <p className="text-sm text-gray-400 truncate">{conv.lastMessage}</p>
                </div>
                {conv.unreadCount > 0 && (
                  <div className="flex-shrink-0 min-w-[1.25rem] h-5 px-1 rounded-full bg-blue-600 flex items-center justify-center">
                    <span className="text-xs font-bold text-white">{conv.unreadCount}</span>
                  </div>
                )}
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );

  // ─── Chat Panel ───────────────────────────────────────
  const ChatPanel = (
    <div className={`
      flex-1 bg-gray-900 flex flex-col overflow-hidden
      ${mobileView === 'chat' ? 'flex' : 'hidden'}
      lg:flex lg:rounded-lg lg:border lg:border-gray-800
    `}>
      {selectedConversation ? (
        <>
          {/* Header */}
          <div className="p-4 border-b border-gray-800 flex items-center gap-3">
            <button
              onClick={handleBack}
              className="lg:hidden p-1 rounded-lg hover:bg-gray-800 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-400" />
            </button>
            <div className="relative">
              <img
                src={avatarUrl(selectedConversation.avatar, selectedConversation.userId)}
                alt={selectedConversation.username}
                className="w-10 h-10 rounded-full"
              />
              <UserStatusDot
                userId={selectedConversation.userId}
                isOnline={selectedConversation.isOnline}
                className="absolute bottom-0 right-0 ring-2 ring-gray-900"
              />
            </div>
            <div>
              <h3 className="font-semibold text-white">{selectedConversation.username}</h3>
              <p className="text-xs text-gray-500">
                {isTyping
                  ? '✍️ typing...'
                  : selectedOnline
                    ? 'Active now'
                    : 'Offline'}
              </p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {loadingMessages ? (
              <div className="flex justify-center items-center h-full">
                <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <>
              {hasOlder && (
                <button
                  onClick={loadOlder}
                  disabled={loadingOlder}
                  className="block mx-auto text-xs text-blue-400 hover:text-blue-300 disabled:opacity-50"
                >
                  {loadingOlder ? 'Loading...' : 'Purane messages dekhein'}
                </button>
              )}
              {messages.map(msg => (
                <div
                  key={msg.id}
                  className={`flex group ${msg.isOwn ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex gap-2 max-w-[75%] ${msg.isOwn ? 'flex-row-reverse' : ''}`}>
                    <img
                      src={avatarUrl(msg.senderAvatar, msg.senderId)}
                      alt={msg.senderName}
                      className="w-8 h-8 rounded-full flex-shrink-0 self-end"
                    />
                    <div className={`flex flex-col ${msg.isOwn ? 'items-end' : 'items-start'}`}>
                      <p className={`px-4 py-2 rounded-2xl text-sm break-words ${
                        msg.isOwn
                          ? 'bg-blue-600 text-white rounded-br-none'
                          : 'bg-gray-800 text-gray-200 rounded-bl-none'
                      }`}>
                        {msg.content}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-500">{msg.timestamp}</span>
                        {msg.isOwn && msg.failed && (
                          <button
                            onClick={() => sendText(msg.content, msg.id)}
                            className="text-xs text-red-400 hover:text-red-300"
                          >
                            Nahi gaya, dobara bhejein
                          </button>
                        )}
                        {msg.isOwn && !msg.failed && !isTemp(msg.id) && (
                          <span title={msg.isRead ? 'Read' : 'Sent'}>
                            {msg.isRead
                              ? <CheckCheck className="w-3.5 h-3.5 text-blue-400" />
                              : <Check className="w-3.5 h-3.5 text-gray-500" />}
                          </span>
                        )}
                        {msg.isOwn && (
                          <button
                            onClick={() => handleDeleteMessage(msg.id)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 className="w-3 h-3 text-gray-500 hover:text-red-400" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              </>
            )}

            {/* Typing indicator */}
            {isTyping && (
              <div className="flex justify-start">
                <div className="flex gap-2">
                  <img
                    src={avatarUrl(selectedConversation.avatar, selectedConversation.userId)}
                    className="w-8 h-8 rounded-full flex-shrink-0"
                    alt=""
                  />
                  <div className="px-4 py-3 bg-gray-800 rounded-2xl rounded-bl-none flex items-center gap-1">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-gray-800">
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Type a message..."
                value={messageInput}
                onChange={handleTyping}
                onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                className="flex-1 px-4 py-2 bg-gray-800 border border-gray-700 rounded-full
                           text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 text-sm"
              />
              <button
                onClick={handleSendMessage}
                disabled={!messageInput.trim()}
                className="p-2 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50
                           disabled:cursor-not-allowed transition-colors flex-shrink-0"
              >
                <Send className="w-5 h-5 text-white" />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-gray-500 text-sm">Select a conversation to start messaging</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto h-[calc(100vh-128px)] flex gap-4">
      {InboxPanel}
      {ChatPanel}
    </div>
  );
};
