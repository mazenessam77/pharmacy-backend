'use client';

import { useEffect, useRef, useState } from 'react';
import { useChatStore } from '@/store/chatStore';
import { useAuthStore } from '@/store/authStore';
import { getSocket } from '@/lib/socket';
import { Message } from '@/types';
import { formatTime } from '@/lib/helpers';
import { Send } from 'lucide-react';
import type { Socket } from 'socket.io-client';

interface ChatWindowProps {
  orderId: string;
  recipientId: string;
}

export default function ChatWindow({ orderId, recipientId }: ChatWindowProps) {
  const { user } = useAuthStore();
  const { messages, fetchMessages, addMessage, markAllRead, setTyping, typingUsers, clearMessages } = useChatStore();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    fetchMessages(orderId, recipientId);
    markAllRead(orderId);

    let cleanup = false;

    const setup = async () => {
      const socket = await getSocket();
      if (cleanup) return;
      socketRef.current = socket;
      socket.emit('order:join', { orderId });

      socket.on('chat:new-message', (data: { message: Message }) => {
        addMessage(data.message);
      });

      socket.on('chat:typing', (data: { userId: string; isTyping: boolean }) => {
        if (data.userId !== user?._id) {
          setTyping(data.userId, data.isTyping);
        }
      });
    };
    setup();

    return () => {
      cleanup = true;
      if (socketRef.current) {
        socketRef.current.emit('order:leave', { orderId });
        socketRef.current.off('chat:new-message');
        socketRef.current.off('chat:typing');
      }
      clearMessages();
    };
  }, [orderId, recipientId, fetchMessages, addMessage, markAllRead, setTyping, clearMessages, user?._id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!text.trim() || sending) return;
    setSending(true);

    const socket = await getSocket();
    socket.emit('chat:send-message', {
      orderId,
      receiverId: recipientId,
      content: text.trim(),
    });
    socket.emit('chat:stop-typing', { orderId, userId: user?._id });

    setText('');
    setSending(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTypingInput = async () => {
    const socket = await getSocket();
    socket.emit('chat:start-typing', { orderId, userId: user?._id });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(async () => {
      const s = await getSocket();
      s.emit('chat:stop-typing', { orderId, userId: user?._id });
    }, 2000);
  };

  return (
    // Fills the phone screen below the page header (dvh follows the on-screen
    // keyboard); a fixed comfortable height on larger screens.
    <div className="card flex flex-col h-[calc(100dvh-12rem)] min-h-[320px] sm:h-[560px] overflow-hidden">
      <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:p-4 space-y-2" role="log" aria-live="polite" aria-label="Messages">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <p className="text-sm text-neutral-500">No messages yet</p>
          </div>
        )}
        {messages.map((msg) => {
          const isMine = (typeof msg.senderId === 'string' ? msg.senderId : msg.senderId._id) === user?._id;
          return (
            <div key={msg._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] sm:max-w-[70%] px-3.5 py-2 rounded-2xl break-words ${
                  isMine ? 'bg-neutral-900 text-white rounded-ee-md' : 'bg-neutral-100 text-neutral-900 rounded-es-md'
                }`}
              >
                {msg.messageType === 'alternative' && msg.alternativeData ? (
                  <div className="text-sm">
                    <p className={`text-xs mb-1 ${isMine ? 'text-neutral-300' : 'text-neutral-500'}`}>Suggested alternative</p>
                    <p>
                      {msg.alternativeData.originalMedicine} <span aria-hidden>→</span>
                      <span className="sr-only">replaced by</span> {msg.alternativeData.suggestedMedicine}
                    </p>
                    <p className="mt-1 figure">{msg.alternativeData.suggestedPrice} EGP</p>
                  </div>
                ) : (
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                )}
                <p className={`text-[11px] mt-1 tabular-nums ${isMine ? 'text-neutral-400 text-end' : 'text-neutral-500'}`}>
                  {formatTime(msg.createdAt)}
                </p>
              </div>
            </div>
          );
        })}
        {typingUsers.size > 0 && (
          <div className="flex justify-start">
            <div className="bg-neutral-100 rounded-2xl rounded-es-md px-3.5 py-2 text-sm text-neutral-500">Typing…</div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t border-neutral-200 p-2 flex items-center gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => { setText(e.target.value); handleTypingInput(); }}
          onKeyDown={handleKeyDown}
          placeholder="Message"
          aria-label="Message"
          enterKeyHint="send"
          className="flex-1 min-w-0 h-10 px-3 rounded-lg text-sm bg-neutral-50 border border-transparent focus:bg-white focus:border-neutral-300 focus:outline-none transition-colors placeholder:text-neutral-400"
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={!text.trim() || sending}
          aria-label="Send message"
          className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-lg bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <Send className="w-4 h-4 icon-directional" />
        </button>
      </div>
    </div>
  );
}
