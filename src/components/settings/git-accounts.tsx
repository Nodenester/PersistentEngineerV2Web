"use client";

import { useEffect, useState, useCallback } from "react";
import { Github, Trash2, Plus, Loader2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface GitAccountInfo {
  id: string;
  provider: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  scopes: string[];
  expiresAt: string | null;
  workspaceId: string | null;
  createdAt: string;
}

export function GitAccounts() {
  const [accounts, setAccounts] = useState<GitAccountInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchAccounts = useCallback(async () => {
    try {
      const res = await fetch("/api/git-accounts");
      if (res.ok) {
        setAccounts(await res.json());
      }
    } catch (err) {
      console.error("Failed to fetch git accounts:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const handleDisconnect = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/git-accounts?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setAccounts((prev) => prev.filter((a) => a.id !== id));
      }
    } catch (err) {
      console.error("Failed to disconnect account:", err);
    } finally {
      setDeletingId(null);
    }
  };

  const handleConnect = (provider: string) => {
    // Redirect to OAuth flow
    window.location.href = `/api/auth/${provider}`;
  };

  const providerIcon = (provider: string) => {
    switch (provider) {
      case "github":
        return <Github className="size-4" />;
      default:
        return <ExternalLink className="size-4" />;
    }
  };

  return (
    <div className="space-y-4">
      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="size-6 animate-spin text-zinc-500" />
        </div>
      ) : (
        <>
          {accounts.length > 0 && (
            <div className="space-y-2">
              {accounts.map((account) => (
                <div
                  key={account.id}
                  className="flex items-center justify-between p-3 bg-zinc-900/50 border border-zinc-800 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    {account.avatarUrl ? (
                      <img
                        src={account.avatarUrl}
                        alt={account.username}
                        className="size-8 rounded-full"
                      />
                    ) : (
                      <div className="flex size-8 items-center justify-center rounded-full bg-zinc-800">
                        {providerIcon(account.provider)}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-zinc-100">
                          @{account.username}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {account.provider}
                        </Badge>
                        {account.displayName && (
                          <span className="text-xs text-zinc-500">
                            ({account.displayName})
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-500">
                        {account.scopes.length > 0
                          ? `Scopes: ${account.scopes.join(", ")}`
                          : "Connected"}
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-400 hover:text-red-300"
                    onClick={() => handleDisconnect(account.id)}
                    disabled={deletingId === account.id}
                  >
                    {deletingId === account.id ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="size-3.5" />
                    )}
                    Disconnect
                  </Button>
                </div>
              ))}
            </div>
          )}

          {accounts.length === 0 && (
            <div className="text-center py-6 text-zinc-500">
              <p>No Git accounts connected</p>
              <p className="text-xs mt-1">
                Connect a GitHub account to clone private repos
              </p>
            </div>
          )}

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleConnect("github")}
            >
              <Github className="size-3.5" />
              Connect GitHub
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
