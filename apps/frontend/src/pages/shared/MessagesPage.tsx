import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Send } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { EmptyState, PageLoader } from '../../components/ui/States';

interface ConversationItem {
  id: string;
  booking?: { id: string; bookingReference: string; status: string } | null;
  otherUser?: {
    id: string;
    fullName: string;
    role: string;
    online: boolean;
    providerProfile?: { businessName: string } | null;
  } | null;
  lastMessage?: { content: string; createdAt: string } | null;
  unreadCount: number;
}

interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: string;
  sender: { id: string; fullName: string };
}

export function MessagesPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [text, setText] = useState('');

  const { data: convsRes, isLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => apiRequest<{ success: true; data: ConversationItem[] }>('/messages/conversations'),
  });

  const activeConvId = selectedId ?? convsRes?.data[0]?.id ?? null;

  const { data: msgsRes } = useQuery({
    queryKey: ['messages', activeConvId],
    queryFn: () =>
      apiRequest<{ success: true; data: ChatMessage[] }>(`/messages/conversations/${activeConvId}`),
    enabled: Boolean(activeConvId),
  });

  useEffect(() => {
    if (!socket || !activeConvId) return;
    socket.emit('conversation:join', activeConvId);

    const onNewMessage = (msg: ChatMessage) => {
      if (msg.conversationId === activeConvId) {
        void queryClient.invalidateQueries({ queryKey: ['messages', activeConvId] });
      }
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
    };

    socket.on('message:new', onNewMessage);
    return () => {
      socket.emit('conversation:leave', activeConvId);
      socket.off('message:new', onNewMessage);
    };
  }, [socket, activeConvId, queryClient]);

  const sendMutation = useMutation({
    mutationFn: (content: string) =>
      apiRequest('/messages', {
        method: 'POST',
        body: JSON.stringify({ conversationId: activeConvId, content }),
      }),
    onSuccess: () => {
      setText('');
      void queryClient.invalidateQueries({ queryKey: ['messages', activeConvId] });
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
    onError: (err: Error) => showToast(err.message, 'error'),
  });

  if (isLoading) return <PageLoader label="Loading conversations..." />;

  const conversations = convsRes?.data ?? [];
  if (conversations.length === 0) {
    return (
      <EmptyState
        icon={<MessageSquare className="w-6 h-6" />}
        title="No conversations yet"
        description="Start a conversation from a provider's profile or an active booking."
      />
    );
  }

  const activeConv = conversations.find((c) => c.id === activeConvId);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 rounded-2xl border border-[var(--ll-border)] bg-white overflow-hidden min-h-[540px] shadow-sm">
      {/* Conversations List */}
      <div className="border-b md:border-b-0 md:border-r border-[var(--ll-border)] overflow-y-auto max-h-[540px]">
        <div className="px-4 py-3 border-b border-[var(--ll-border)] font-semibold text-sm text-[var(--ll-primary)]">
          Conversations
        </div>
        {conversations.map((conv) => (
          <button
            key={conv.id}
            type="button"
            onClick={() => setSelectedId(conv.id)}
            className={`w-full text-left px-4 py-3.5 border-b border-slate-100 hover:bg-slate-50 transition-colors ${
              conv.id === activeConvId ? 'bg-blue-50/70' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[var(--ll-text)] truncate">
                {conv.otherUser?.providerProfile?.businessName || conv.otherUser?.fullName || 'User'}
              </span>
              {conv.unreadCount > 0 && (
                <span className="rounded-full bg-[var(--ll-secondary)] px-2 py-0.5 text-[10px] font-bold text-white">
                  {conv.unreadCount}
                </span>
              )}
            </div>
            {conv.booking && (
              <p className="text-[11px] text-[var(--ll-secondary)] font-medium mt-0.5">
                Ref: {conv.booking.bookingReference}
              </p>
            )}
            {conv.lastMessage && (
              <p className="text-xs text-[var(--ll-text-muted)] truncate mt-1">
                {conv.lastMessage.content}
              </p>
            )}
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div className="md:col-span-2 flex flex-col h-[540px]">
        <div className="px-5 py-3 border-b border-[var(--ll-border)] flex items-center justify-between bg-slate-50/50">
          <div>
            <p className="text-sm font-semibold text-[var(--ll-primary)]">
              {activeConv?.otherUser?.providerProfile?.businessName ||
                activeConv?.otherUser?.fullName}
            </p>
            <p className="text-xs text-[var(--ll-text-muted)]">
              {activeConv?.otherUser?.online ? 'Online' : 'Offline'}
            </p>
          </div>
          {activeConv?.booking && (
            <span className="text-xs font-medium text-slate-600">
              Booking {activeConv.booking.bookingReference}
            </span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[var(--ll-bg)]">
          {(msgsRes?.data ?? []).map((msg) => {
            const mine = msg.senderId === user?.id;
            return (
              <div key={msg.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                    mine
                      ? 'bg-[var(--ll-secondary)] text-white rounded-br-sm'
                      : 'bg-white text-[var(--ll-text)] border border-[var(--ll-border)] rounded-bl-sm'
                  }`}
                >
                  <p>{msg.content}</p>
                  <p
                    className={`mt-1 text-[10px] ${
                      mine ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {new Date(msg.createdAt).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim() || !activeConvId) return;
            sendMutation.mutate(text.trim());
          }}
          className="p-3 border-t border-[var(--ll-border)] bg-white flex items-center gap-2"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message..."
            className="flex-1 rounded-lg border border-[var(--ll-border)] px-3.5 py-2 text-sm focus:border-[var(--ll-secondary)] focus:outline-none"
          />
          <Button type="submit" size="sm" loading={sendMutation.isPending}>
            <Send className="w-4 h-4" />
            Send
          </Button>
        </form>
      </div>
    </div>
  );
}
