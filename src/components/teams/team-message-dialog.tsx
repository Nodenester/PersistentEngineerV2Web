"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

interface TeamMessageDialogProps {
  teamId: string;
  teamName: string;
  open: boolean;
  onClose: () => void;
}

export function TeamMessageDialog({
  teamId,
  teamName,
  open,
  onClose,
}: TeamMessageDialogProps) {
  const [content, setContent] = useState("");
  const [fromAgentId, setFromAgentId] = useState("");
  const [agents, setAgents] = useState<{ id: string; name: string }[]>([]);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  // Load agents for "from" selector
  useState(() => {
    fetch("/api/agents")
      .then((r) => r.json())
      .then((data) => {
        setAgents(data);
        if (data.length > 0 && !fromAgentId) {
          setFromAgentId(data[0].id);
        }
      })
      .catch(() => {});
  });

  const handleSend = async () => {
    if (!content.trim() || !fromAgentId || sending) return;
    setSending(true);

    try {
      const res = await fetch(`/api/teams/${teamId}/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromAgentId,
          content: content.trim(),
        }),
      });

      if (res.ok) {
        setSent(true);
        setTimeout(() => {
          setContent("");
          setSent(false);
          onClose();
        }, 1000);
      }
    } catch {
      // ignore
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          setContent("");
          setSent(false);
          onClose();
        }
      }}
    >
      <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-50 max-w-md">
        <DialogHeader>
          <DialogTitle>Send Message to {teamName}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <label className="text-xs text-zinc-400 mb-1.5 block">From Agent</label>
            <select
              value={fromAgentId}
              onChange={(e) => setFromAgentId(e.target.value)}
              className="w-full rounded-md border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-200"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-zinc-400 mb-1.5 block">Message</label>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Message to all team members..."
              rows={4}
              className="resize-none border-zinc-700 bg-zinc-800 text-zinc-50"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            className="border-zinc-700 text-zinc-300"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={!content.trim() || !fromAgentId || sending || sent}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {sent ? (
              "Sent!"
            ) : sending ? (
              "Sending..."
            ) : (
              <>
                <Send className="size-3.5 mr-1" />
                Send to Team
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
