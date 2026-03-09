"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Send, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatRelativeTime } from "@/lib/utils";

interface ChatMessage {
  id?: string;
  role: "user" | "assistant" | "system" | "error" | "screenshot";
  content: string;
  timestamp: string;
}

interface ChatViewProps {
  agentId: string;
  agentState?: string;
  sessionId?: string | null;
}

export function ChatView({ agentId, agentState, sessionId }: ChatViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const shouldAutoScroll = useRef(true);

  // Track thinking state: agent is WORKING and last message is from user
  useEffect(() => {
    if (agentState === "WORKING" && messages.length > 0) {
      const last = messages[messages.length - 1];
      setIsThinking(last.role === "user");
    } else {
      setIsThinking(false);
    }
  }, [agentState, messages]);

  // Load messages
  const loadMessages = useCallback(
    async (pageNum: number, prepend = false) => {
      try {
        if (prepend) setLoadingMore(true);
        const params = new URLSearchParams({ page: String(pageNum), limit: "50" });
        if (sessionId) params.set("sessionId", sessionId);
        const res = await fetch(
          `/api/agents/${agentId}/messages?${params}`
        );
        if (!res.ok) return;
        const data = await res.json();
        const msgs: ChatMessage[] = data.messages ?? data;
        if (msgs.length < 50) setHasMore(false);
        setMessages((prev) => (prepend ? [...msgs, ...prev] : msgs));
      } catch {
        // ignore
      } finally {
        setLoadingMore(false);
      }
    },
    [agentId, sessionId]
  );

  // Reset messages when sessionId changes
  useEffect(() => {
    setMessages([]);
    setPage(0);
    setHasMore(true);
    loadMessages(0);
  }, [loadMessages]);

  // WebSocket for real-time messages
  useEffect(() => {
    if (typeof window === "undefined") return;
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.hostname}:${process.env.NEXT_PUBLIC_WS_PORT || 3001}`;

    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
      ws.onopen = () => {
        ws.send(JSON.stringify({
          type: "subscribe",
          channels: [`agent:${agentId}:events`],
        }));
      };
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "message" && msg.channel === `agent:${agentId}:events`) {
            const eventData = msg.data;
            if (eventData?.type === "claude_output" || eventData?.type === "assistant_message") {
              setMessages((prev) => [
                ...prev,
                {
                  role: "assistant",
                  content: typeof eventData.data === "string" ? eventData.data : eventData.content ?? JSON.stringify(eventData.data),
                  timestamp: eventData.timestamp ?? new Date().toISOString(),
                },
              ]);
            } else if (eventData?.type === "error") {
              setMessages((prev) => [
                ...prev,
                {
                  role: "error",
                  content: typeof eventData.data === "string" ? eventData.data : JSON.stringify(eventData.data),
                  timestamp: eventData.timestamp ?? new Date().toISOString(),
                },
              ]);
            } else if (eventData?.type === "screenshot") {
              const imgData = eventData.data?.base64 || eventData.data?.url || eventData.data;
              if (imgData) {
                setMessages((prev) => [
                  ...prev,
                  {
                    role: "screenshot",
                    content: typeof imgData === "string" ? imgData : JSON.stringify(imgData),
                    timestamp: eventData.timestamp ?? new Date().toISOString(),
                  },
                ]);
              }
            }
          }
        } catch {
          // ignore
        }
      };
    } catch {
      // ignore
    }

    return () => {
      ws?.close();
    };
  }, [agentId]);

  // Auto-scroll
  useEffect(() => {
    if (shouldAutoScroll.current) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isThinking]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const isAtBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight < 100;
    shouldAutoScroll.current = isAtBottom;

    if (el.scrollTop < 50 && hasMore && !loadingMore) {
      setPage((p) => {
        const next = p + 1;
        loadMessages(next, true);
        return next;
      });
    }
  };

  const handleSend = async () => {
    const content = input.trim();
    if (!content || sending) return;

    const userMsg: ChatMessage = {
      role: "user",
      content,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);
    shouldAutoScroll.current = true;

    try {
      await fetch(`/api/agents/${agentId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "user", content, sessionId: sessionId || undefined }),
      });

      await fetch(`/api/agents/${agentId}/command`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "task", parameters: { task: content } }),
      });
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "error",
          content: "Failed to send message",
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleScreenshot = async () => {
    try {
      await fetch(`/api/agents/${agentId}/command`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "screenshot" }),
      });
    } catch {
      // ignore
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex h-full flex-col rounded-lg border border-zinc-800 bg-zinc-950">
      {/* Messages */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4"
      >
        {loadingMore && (
          <div className="mb-4 text-center text-xs text-zinc-600">
            Loading older messages...
          </div>
        )}

        {messages.length === 0 && !isThinking && (
          <div className="flex h-full items-center justify-center text-sm text-zinc-600">
            No messages yet. Send a task to get started.
          </div>
        )}

        <div className="space-y-3">
          {messages.map((msg, i) => (
            <MessageBubble key={msg.id ?? i} message={msg} />
          ))}

          {/* Thinking indicator */}
          {isThinking && <ThinkingIndicator />}
        </div>
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-zinc-800 p-3">
        <div className="flex gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Send a task..."
            rows={1}
            className="min-h-9 resize-none border-zinc-700 bg-zinc-900 text-zinc-50"
          />
          <Button
            onClick={handleScreenshot}
            variant="outline"
            className="shrink-0 border-zinc-700 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
            size="icon"
            title="Request Screenshot"
          >
            <Camera className="size-4" />
          </Button>
          <Button
            onClick={handleSend}
            disabled={!input.trim() || sending}
            className="shrink-0 bg-blue-600 hover:bg-blue-700"
            size="icon"
          >
            <Send className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function ThinkingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-2 rounded-lg bg-zinc-800 px-3 py-2">
        <div className="flex gap-1">
          <span className="size-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:0ms]" />
          <span className="size-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:150ms]" />
          <span className="size-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:300ms]" />
        </div>
        <span className="text-xs text-zinc-500">Agent is thinking...</span>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  const isError = message.role === "error";
  const isSystem = message.role === "system";
  const isScreenshot = message.role === "screenshot";

  if (isScreenshot) {
    const isBase64 = message.content.startsWith("/") === false
      && message.content.startsWith("http") === false;
    const src = isBase64
      ? `data:image/png;base64,${message.content}`
      : message.content;

    return (
      <div className="flex justify-start">
        <div className="max-w-[80%] rounded-lg bg-zinc-800 p-2">
          <img
            src={src}
            alt="Agent screenshot"
            className="max-h-80 rounded border border-zinc-700"
          />
          <div className="mt-1 text-[10px] text-zinc-600">
            {formatRelativeTime(message.timestamp)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn("flex", isUser ? "justify-end" : "justify-start")}
    >
      <div
        className={cn(
          "max-w-[80%] rounded-lg px-3 py-2 text-sm",
          isUser && "bg-blue-600 text-white",
          message.role === "assistant" &&
            "bg-zinc-800 text-zinc-100",
          isError &&
            "border border-red-500/30 bg-red-500/10 text-red-400",
          isSystem &&
            "bg-zinc-800/50 text-zinc-500 italic"
        )}
      >
        <div className="whitespace-pre-wrap break-words">
          <FormattedContent content={message.content} isAssistant={message.role === "assistant"} />
        </div>
        <div
          className={cn(
            "mt-1 text-[10px]",
            isUser ? "text-blue-300" : "text-zinc-600"
          )}
        >
          {formatRelativeTime(message.timestamp)}
        </div>
      </div>
    </div>
  );
}

function FormattedContent({ content, isAssistant }: { content: string; isAssistant: boolean }) {
  if (!isAssistant) return <>{content}</>;

  // Simple code block rendering for assistant messages
  const parts = content.split(/(```[\s\S]*?```)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("```") && part.endsWith("```")) {
          const inner = part.slice(3, -3);
          const newlineIdx = inner.indexOf("\n");
          const code = newlineIdx >= 0 ? inner.slice(newlineIdx + 1) : inner;
          return (
            <pre
              key={i}
              className="my-2 overflow-x-auto rounded bg-zinc-900 p-2 text-xs font-mono"
            >
              <code>{code}</code>
            </pre>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}
