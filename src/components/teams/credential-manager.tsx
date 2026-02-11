"use client";

import { useCallback, useEffect, useState } from "react";
import {
  KeyRound,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  Plus,
  X,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface CredentialManagerProps {
  teamId: string;
  teamName: string;
  open: boolean;
  onClose: () => void;
}

interface CredentialEntry {
  key: string;
  revealed: boolean;
  revealedValue: string;
  editing: boolean;
  editValue: string;
}

export function CredentialManager({
  teamId,
  teamName,
  open,
  onClose,
}: CredentialManagerProps) {
  const [credentials, setCredentials] = useState<CredentialEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingNew, setAddingNew] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const fetchCredentials = useCallback(async () => {
    try {
      const res = await fetch(`/api/teams/${teamId}/credentials`);
      if (!res.ok) return;
      const data = await res.json();
      setCredentials(
        (data.keys || []).map((key: string) => ({
          key,
          revealed: false,
          revealedValue: "",
          editing: false,
          editValue: "",
        }))
      );
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    if (open) {
      setLoading(true);
      fetchCredentials();
      setAddingNew(false);
      setConfirmDelete(null);
    }
  }, [open, fetchCredentials]);

  const handleReveal = async (key: string) => {
    const entry = credentials.find((c) => c.key === key);
    if (!entry) return;

    if (entry.revealed) {
      // Hide
      setCredentials((prev) =>
        prev.map((c) =>
          c.key === key ? { ...c, revealed: false, revealedValue: "" } : c
        )
      );
      return;
    }

    try {
      const res = await fetch(`/api/teams/${teamId}/credentials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, reveal: true }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setCredentials((prev) =>
        prev.map((c) =>
          c.key === key
            ? { ...c, revealed: true, revealedValue: data.value }
            : c
        )
      );
    } catch {
      // ignore
    }
  };

  const handleStartEdit = (key: string) => {
    setCredentials((prev) =>
      prev.map((c) =>
        c.key === key ? { ...c, editing: true, editValue: "" } : c
      )
    );
  };

  const handleSaveEdit = async (key: string) => {
    const entry = credentials.find((c) => c.key === key);
    if (!entry || !entry.editValue) return;

    try {
      await fetch(`/api/teams/${teamId}/credentials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value: entry.editValue }),
      });
      setCredentials((prev) =>
        prev.map((c) =>
          c.key === key
            ? { ...c, editing: false, editValue: "", revealed: false, revealedValue: "" }
            : c
        )
      );
    } catch {
      // ignore
    }
  };

  const handleCancelEdit = (key: string) => {
    setCredentials((prev) =>
      prev.map((c) =>
        c.key === key ? { ...c, editing: false, editValue: "" } : c
      )
    );
  };

  const handleDelete = async (key: string) => {
    try {
      await fetch(`/api/teams/${teamId}/credentials`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      setCredentials((prev) => prev.filter((c) => c.key !== key));
      setConfirmDelete(null);
    } catch {
      // ignore
    }
  };

  const handleAddCredential = async () => {
    if (!newKey.trim() || !newValue.trim() || saving) return;
    setSaving(true);

    try {
      await fetch(`/api/teams/${teamId}/credentials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: newKey.trim(), value: newValue.trim() }),
      });
      setCredentials((prev) => [
        ...prev,
        {
          key: newKey.trim(),
          revealed: false,
          revealedValue: "",
          editing: false,
          editValue: "",
        },
      ]);
      setNewKey("");
      setNewValue("");
      setAddingNew(false);
    } catch {
      // ignore
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-50 max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-4 text-zinc-400" />
            Credentials: {teamName}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-2">
          {loading ? (
            <div className="text-sm text-zinc-500 py-4 text-center">
              Loading credentials...
            </div>
          ) : credentials.length === 0 && !addingNew ? (
            <div className="text-sm text-zinc-600 py-6 text-center">
              No credentials stored for this team
            </div>
          ) : (
            <div className="divide-y divide-zinc-800 rounded-md border border-zinc-800">
              {credentials.map((cred) => (
                <div key={cred.key} className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-zinc-300 min-w-0 truncate flex-1">
                      {cred.key}
                    </span>

                    {/* Value display */}
                    {cred.editing ? (
                      <div className="flex items-center gap-1">
                        <Input
                          type="password"
                          value={cred.editValue}
                          onChange={(e) =>
                            setCredentials((prev) =>
                              prev.map((c) =>
                                c.key === cred.key
                                  ? { ...c, editValue: e.target.value }
                                  : c
                              )
                            )
                          }
                          placeholder="New value"
                          className="h-7 w-36 text-xs border-zinc-700 bg-zinc-800 text-zinc-50"
                        />
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleSaveEdit(cred.key)}
                          className="text-emerald-400 hover:text-emerald-300"
                        >
                          <Check className="size-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleCancelEdit(cred.key)}
                          className="text-zinc-400 hover:text-zinc-300"
                        >
                          <X className="size-3" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <span className="text-xs font-mono text-zinc-500 truncate max-w-32">
                          {cred.revealed ? cred.revealedValue : "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"}
                        </span>

                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleReveal(cred.key)}
                          className="text-zinc-500 hover:text-zinc-300"
                          title={cred.revealed ? "Hide" : "Show"}
                        >
                          {cred.revealed ? (
                            <EyeOff className="size-3" />
                          ) : (
                            <Eye className="size-3" />
                          )}
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleStartEdit(cred.key)}
                          className="text-zinc-500 hover:text-zinc-300"
                          title="Edit"
                        >
                          <Pencil className="size-3" />
                        </Button>

                        {confirmDelete === cred.key ? (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => handleDelete(cred.key)}
                              className="text-red-400 hover:text-red-300"
                              title="Confirm delete"
                            >
                              <Check className="size-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => setConfirmDelete(null)}
                              className="text-zinc-400 hover:text-zinc-300"
                              title="Cancel"
                            >
                              <X className="size-3" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => setConfirmDelete(cred.key)}
                            className="text-zinc-500 hover:text-red-400"
                            title="Delete"
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add new credential */}
          {addingNew ? (
            <div className="rounded-md border border-zinc-700 bg-zinc-800/50 p-3 space-y-2">
              <Input
                value={newKey}
                onChange={(e) => setNewKey(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, "_"))}
                placeholder="KEY_NAME"
                className="h-8 text-xs font-mono border-zinc-700 bg-zinc-800 text-zinc-50"
              />
              <Input
                type="password"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder="Secret value"
                className="h-8 text-xs border-zinc-700 bg-zinc-800 text-zinc-50"
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={handleAddCredential}
                  disabled={!newKey.trim() || !newValue.trim() || saving}
                  className="bg-blue-600 hover:bg-blue-700 text-xs"
                >
                  {saving ? "Saving..." : "Add"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAddingNew(false);
                    setNewKey("");
                    setNewValue("");
                  }}
                  className="text-zinc-400 text-xs"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAddingNew(true)}
              className="w-full border-zinc-700 text-zinc-400 hover:text-zinc-200 text-xs"
            >
              <Plus className="size-3 mr-1" />
              Add Credential
            </Button>
          )}
        </div>

        <DialogFooter>
          <p className="text-[10px] text-zinc-600 mr-auto">
            Values are encrypted at rest with AES-256-GCM
          </p>
          <Button
            variant="outline"
            onClick={onClose}
            className="border-zinc-700 text-zinc-300"
          >
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
