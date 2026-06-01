'use client';
import { useEffect, useRef, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { toast } from 'sonner';
import api from '../../../lib/api';
import { useAuthStore } from '../../../store/auth.store';
import { Button } from '../../../components/ui/button';
import { Card, CardContent } from '../../../components/ui/card';
import { Badge } from '../../../components/ui/badge';

interface Message {
  id: string;
  senderId: string;
  body: string;
  sentAt: string;
  isRead: boolean;
}

interface Room {
  id: string;
  estateId: string;
  residentId: string;
  securityId: string | null;
  lastMessageAt: string;
  messages: Message[];
}

function ChatPageInner() {
  const searchParams = useSearchParams();
  const estateId = searchParams.get('estateId') || '';
  const { user, token } = useAuthStore();
  const [room, setRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const socketRef = useRef<Socket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!estateId || !token) return;

    api.post(`/chat/rooms?estateId=${estateId}`)
      .then(async (res) => {
        const r: Room = res.data;
        setRoom(r);
        const msgRes = await api.get(`/chat/rooms/${r.id}/messages?page=1`);
        setMessages(msgRes.data.messages.reverse());
        await api.post(`/chat/rooms/${r.id}/read`);
      })
      .catch(() => toast.error('Failed to load chat'))
      .finally(() => setLoading(false));
  }, [estateId, token]);

  useEffect(() => {
    if (!room || !token) return;

    const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:2222';
    const socket = io(apiUrl, { auth: { token } });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join_room', { roomId: room.id });
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('message_received', (msg: Message) => {
      setMessages((prev) => [...prev, msg]);
      if (msg.senderId !== user?.id) {
        api.post(`/chat/rooms/${room.id}/read`).catch(() => {});
      }
    });

    socket.on('message_blocked', ({ reason }: { reason: string }) => {
      toast.error(reason);
    });

    return () => { socket.disconnect(); };
  }, [room, token, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    const body = input.trim();
    if (!body || !socketRef.current || !room) return;
    socketRef.current.emit('send_message', { roomId: room.id, body });
    setInput('');
  }

  if (loading) return <p className="text-gray-400">Loading chat...</p>;

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Estate Chat</h1>
        <Badge variant={connected ? 'default' : 'secondary'}>
          {connected ? 'Connected' : 'Connecting...'}
        </Badge>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden">
        <CardContent className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 && (
            <p className="text-center text-gray-400 text-sm py-8">
              No messages yet. Start the conversation!
            </p>
          )}
          {messages.map((msg) => {
            const isMine = msg.senderId === user?.id;
            return (
              <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl text-sm ${
                    isMine
                      ? 'bg-blue-600 text-white rounded-br-sm'
                      : 'bg-gray-100 text-gray-900 rounded-bl-sm'
                  }`}
                >
                  <p>{msg.body}</p>
                  <p className={`text-xs mt-1 ${isMine ? 'text-blue-200' : 'text-gray-400'}`}>
                    {new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </CardContent>

        <div className="p-4 border-t bg-white">
          <form onSubmit={sendMessage} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message..."
              maxLength={2000}
              className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Button type="submit" size="sm" disabled={!input.trim() || !connected}>
              Send
            </Button>
          </form>
          <p className="text-xs text-gray-400 mt-1">Links are not permitted in chat.</p>
        </div>
      </Card>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<p className="text-gray-400 p-6">Loading...</p>}>
      <ChatPageInner />
    </Suspense>
  );
}
