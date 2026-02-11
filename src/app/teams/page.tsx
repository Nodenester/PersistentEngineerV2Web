"use client";

import { useState } from "react";
import { Plus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TeamList } from "@/components/teams/team-list";
import { TeamForm } from "@/components/teams/team-form";
import { CredentialManager } from "@/components/teams/credential-manager";
import { TeamMessageDialog } from "@/components/teams/team-message-dialog";

interface Team {
  id: string;
  name: string;
  description: string | null;
  color: string;
  agents: { id: string; name: string; state: string }[];
  agentCount: number;
  onlineCount: number;
  createdAt: string;
}

export default function TeamsPage() {
  const [showForm, setShowForm] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [credTeam, setCredTeam] = useState<Team | null>(null);
  const [msgTeam, setMsgTeam] = useState<Team | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleCreateTeam = async (data: {
    name: string;
    description: string;
    color: string;
    agentIds: string[];
  }) => {
    const res = await fetch("/api/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to create team");
    setRefreshKey((k) => k + 1);
  };

  const handleEditTeam = async (data: {
    id?: string;
    name: string;
    description: string;
    color: string;
    agentIds: string[];
  }) => {
    if (!data.id) return;
    const res = await fetch(`/api/teams/${data.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to update team");
    setRefreshKey((k) => k + 1);
  };

  const handleManageTeam = (team: Team) => {
    setEditingTeam(team);
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Users className="size-5 text-zinc-400" />
          <h1 className="text-xl font-bold text-zinc-50">Teams</h1>
        </div>
        <Button
          onClick={() => {
            setEditingTeam(null);
            setShowForm(true);
          }}
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Plus className="size-3.5 mr-1.5" />
          Create Team
        </Button>
      </div>

      {/* Team list */}
      <TeamList
        key={refreshKey}
        onCreateTeam={() => {
          setEditingTeam(null);
          setShowForm(true);
        }}
        onManageTeam={handleManageTeam}
        onSendMessage={(team) => setMsgTeam(team)}
        onCredentials={(team) => setCredTeam(team)}
      />

      {/* Create/Edit form */}
      <TeamForm
        open={showForm}
        onClose={() => {
          setShowForm(false);
          setEditingTeam(null);
        }}
        onSubmit={editingTeam ? handleEditTeam : handleCreateTeam}
        initialData={
          editingTeam
            ? {
                id: editingTeam.id,
                name: editingTeam.name,
                description: editingTeam.description || "",
                color: editingTeam.color,
                agentIds: editingTeam.agents.map((a) => a.id),
              }
            : undefined
        }
      />

      {/* Credential manager */}
      {credTeam && (
        <CredentialManager
          teamId={credTeam.id}
          teamName={credTeam.name}
          open={!!credTeam}
          onClose={() => setCredTeam(null)}
        />
      )}

      {/* Team message dialog */}
      {msgTeam && (
        <TeamMessageDialog
          teamId={msgTeam.id}
          teamName={msgTeam.name}
          open={!!msgTeam}
          onClose={() => setMsgTeam(null)}
        />
      )}
    </div>
  );
}
