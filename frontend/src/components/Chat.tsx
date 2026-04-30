import { useState, useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { useStore } from "@/lib/store";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

let socket: Socket;

export function Chat({ tripId }: { tripId: string }) {
  const { db } = useStore();
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Fetch old messages
    const token = localStorage.getItem("tripbuddy_token");
    fetch(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/trips/${tripId}/messages`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(r => r.json())
    .then(data => setMessages(data || []));

    socket = io(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}`);
    socket.emit("join_trip", tripId);

    socket.on("receive_message", (msg) => {
      setMessages(prev => [...prev, msg]);
    });

    return () => {
      socket.disconnect();
    };
  }, [tripId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    
    // We send user details too so UI can render name immediately (or rely on dbUser)
    socket.emit("send_message", {
      tripId,
      senderId: db.user?.id,
      senderName: db.user?.name,
      text
    });
    setText("");
  };

  return (
    <div className="flex h-[400px] flex-col rounded-xl border bg-card shadow-sm">
      <div className="p-4 border-b">
        <h3 className="font-semibold">Crew Chat</h3>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m, i) => {
          const isMe = m.senderId === db.user?.id;
          return (
            <div key={i} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
              <span className="text-xs text-muted-foreground mb-1">{m.senderName || 'Crew Member'}</span>
              <div className={`px-4 py-2 rounded-2xl max-w-[80%] ${isMe ? 'bg-primary text-primary-foreground rounded-tr-sm' : 'bg-muted rounded-tl-sm'}`}>
                {m.text}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="p-3 border-t flex gap-2">
        <Input value={text} onChange={e => setText(e.target.value)} placeholder="Say something..." className="flex-1" />
        <Button type="submit">Send</Button>
      </form>
    </div>
  );
}
