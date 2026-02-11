"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Mail,
  MailOpen,
  CheckCheck,
  Reply,
  Send,
  Users,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn, formatRelativeTime } from "@/lib/utils";

interface AgentMessage {
  id: string;
  fromAgentId: string;
  toAgentId: string | null;
  teamId: string | null;
  content: string;
  metadata: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}

interface AgentInboxProps {
  agentId: string;
}

export function AgentInbox({ agentId }: AgentInboxProps) {
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [sending, setSending] = useState(false);
  const [agentNames, setAgentNames] = useState<Record<string, string>>({});

  const fetchMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/agents/${agentId}/inbox?limit=50`);
      if (!res.ok) return;
      const data = await res.json();
      setMessages(data.messages || []);
    } catch {
      // ignore
    }
  }, [agentId]);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await fetch(`/api/agents/${agentId}/inbox/unread-count`);
      if (!res.ok) return;
      const data = await res.json();
      setUnreadCount(data.count);
    } catch {
      // ignore
    }
  }, [agentId]);

  const fetchAgentNames = useCallback(async () => {
    try {
      const res = await fetch("/api/agents");
      if (!res.ok) return;
      const agents = await res.json();
      const names: Record<string, string> = {};
      for (const a of agents) {
        names[a.id] = a.name;
      }
      setAgentNames(names);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchMessages(), fetchUnreadCount(), fetchAgentNames()]).finally(
      () => setLoading(false)
    );
  }, [fetchMessages, fetchUnreadCount, fetchAgentNames]);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchMessages();
      fetchUnreadCount();
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchMessages, fetchUnreadCount]);

  const handleMarkAsRead = async (messageId: string) => {
    try {
      await fetch(`/api/agents/${agentId}/inbox/${messageId}/read`, {
        method: "POST",
      });
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, readAt: new Date().toISOString() } : m
        )
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      // Mark each unread message as read
      const unread = messages.filter((m) => !m.readAt && m.fromAgentId !== agentId);
      await Promise.all(
        unread.map((m) =>
          fetch(`/api/agents/${agentId}/inbox/${m.id}/read`, { method: "POST" })
        )
      );
      setMessages((prev) =>
        prev.map((m) => ({
          ...m,
          readAt: m.readAt || new Date().toISOString(),
        }))
      );
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleReply = async (toAgentId: string) => {
    if (!replyContent.trim() || sending) return;
    setSending(true);

    try {
      await fetch(`/api/agents/${agentId}/inbox`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toAgentId,
          content: replyContent.trim(),
        }),
      });
      setReplyContent("");
      setReplyToId(null);
      fetchMessages();
    } catch {
      // ignore
    } finally {
      setSending(false);
    }
  };

  const handleExpand = (msg: AgentMessage) => {
    const isExpanding = expandedId !== msg.id;
    setExpandedId(isExpanding ? msg.id : null);
    if (isExpanding && !msg.readAt && msg.fromAgentId !== agentId) {
      handleMarkAsRead(msg.id);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-zinc-500">
        Loading inbox...
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col rounded-lg border border-zinc-800 bg-zinc-950">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <Mail className="size-4 text-zinc-400" />
          <span className="text-sm font-medium text-zinc-200">Inbox</span>
          {unreadCount > 0 && (
            <Badge className="bg-blue-600 text-white text-[10px] px-1.5 py-0">
              {unreadCount}
            </Badge>
          )}
        </div>
        {unreadCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleMarkAllAsRead}
            className="text-xs text-zinc-400 hover:text-zinc-200"
          >
            <CheckCheck className="size-3.5 mr-1" />
            Mark all read
          </Button>
        )}
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1">
        {messages.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-sm text-zinc-600">
            No messages yet
          </div>
        ) : (
          <div className="divide-y divide-zinc-800/50">
            {messages.map((msg) => {
              const isExpanded = expandedId === msg.id;
              const isUnread = !msg.readAt && msg.fromAgentId !== agentId;
              const isTeamMessage = !!msg.teamId;
              const senderName =
                agentNames[msg.fromAgentId] || msg.fromAgentId;
              const isReplying = replyToId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={cn(
                    "px-4 py-3 transition-colors cursor-pointer",
                    isUnread
                      ? "bg-blue-500/5 hover:bg-blue-500/10"
                      : "hover:bg-zinc-900/50"
                  )}
                >
                  {/* Message header row */}
                  <div
                    className="flex items-start gap-2"
                    onClick={() => handleExpand(msg)}
                  >
                    <div className="mt-0.5">
                      {isUnread ? (
                        <Mail className="size-3.5 text-blue-400" />
                      ) : (
                        <MailOpen className="size-3.5 text-zinc-600" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "text-sm truncate",
                            isUnread
                              ? "font-medium text-zinc-100"
                              : "text-zinc-300"
                          )}
                        >
                          {senderName}
                        </span>
                        {isTeamMessage && (
                          <Badge
                            variant="outline"
                            className="text-[9px] px-1 py-0 border-purple-500/30 text-purple-400"
                          >
                            <Users className="size-2 mr-0.5" />
                            Team
                          </Badge>
                        )}
                        <span className="text-[10px] text-zinc-600 ml-auto shrink-0">
                          {formatRelativeTime(msg.createdAt)}
                        </span>
                      </div>

                      {/* Content preview or full content */}
                      <p
                        className={cn(
                          "mt-0.5 text-xs",
                          isUnread ? "text-zinc-300" : "text-zinc-500",
                          !isExpanded && "truncate"
                        )}
                      >
                        {isExpanded ? msg.content : msg.content.slice(0, 120)}
                        {!isExpanded && msg.content.length > 120 && "..."}
                      </p>
                    </div>

                    <div className="shrink-0 mt-0.5">
                      {isExpanded ? (
                        <ChevronUp className="size-3.5 text-zinc-600" />
                      ) : (
                        <ChevronDown className="size-3.5 text-zinc-600" />
                      )}
                    </div>
                  </div>

                  {/* Expanded actions */}
                  {isExpanded && (
                    <div className="mt-3 ml-5.5 flex flex-col gap-2">
                      <div className="whitespace-pre-wrap text-xs text-zinc-300 bg-zinc-900/50 rounded-md p-3 border border-zinc-800">
                        {msg.content}
                      </div>

                      <div className="flex items-center gap-2">
                        {msg.fromAgentId !== agentId && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setReplyToId(isReplying ? null : msg.id);
                            }}
                            className="text-xs text-zinc-400 hover:text-zinc-200"
                          >
                            <Reply className="size-3 mr-1" />
                            Reply
                          </Button>
                        )}
                      </div>

                      {/* Reply input */}
                      {isReplying && (
                        <div className="flex gap-2">
                          <Textarea
                            value={replyContent}
                            onChange={(e) => setReplyContent(e.target.value)}
                            placeholder={`Reply to ${senderName}...`}
                            rows={2}
                            className="min-h-16 resize-none border-zinc-700 bg-zinc-900 text-zinc-50 text-xs"
                            onClick={(e) => e.stopPropagation()}
                          />
                          <Button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleReply(msg.fromAgentId);
                            }}
                            disabled={!replyContent.trim() || sending}
                            className="shrink-0 bg-blue-600 hover:bg-blue-700"
                            size="icon"
                          >
                            <Send className="size-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
