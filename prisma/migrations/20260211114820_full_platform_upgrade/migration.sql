-- CreateEnum
CREATE TYPE "AuthMode" AS ENUM ('SUBSCRIPTION', 'API_KEY');

-- CreateEnum
CREATE TYPE "SessionState" AS ENUM ('IDLE', 'WORKING', 'ERROR', 'STOPPED');

-- CreateEnum
CREATE TYPE "ScheduleType" AS ENUM ('INTERVAL', 'DAILY', 'WEEKLY', 'MONTHLY', 'CRON', 'ONE_TIME');

-- CreateEnum
CREATE TYPE "CronActionType" AS ENUM ('PROMPT_AGENT', 'SEND_MESSAGE', 'START_AGENT', 'STOP_AGENT', 'RESTART_AGENT');

-- CreateEnum
CREATE TYPE "WebhookActionType" AS ENUM ('PROMPT_AGENT', 'SEND_MESSAGE');

-- CreateEnum
CREATE TYPE "TriggerEventType" AS ENUM ('AGENT_ONLINE', 'AGENT_OFFLINE', 'AGENT_STARTED_WORKING', 'AGENT_FINISHED_WORKING', 'AGENT_ERROR', 'AGENT_STATE_CHANGED', 'TASK_COMPLETED', 'TASK_FAILED', 'MESSAGE_RECEIVED', 'SESSION_STARTED', 'SESSION_ENDED', 'CRON_JOB_COMPLETED', 'CRON_JOB_FAILED', 'WEBHOOK_RECEIVED', 'CREDENTIAL_EXPIRED', 'CONTAINER_HEALTH_FAILED');

-- CreateEnum
CREATE TYPE "TriggerActionType" AS ENUM ('PROMPT_AGENT', 'SEND_MESSAGE', 'START_AGENT', 'STOP_AGENT', 'RESTART_AGENT', 'RUN_CRON_JOB');

-- AlterTable
ALTER TABLE "Agent" ADD COLUMN     "authMode" "AuthMode" NOT NULL DEFAULT 'API_KEY',
ADD COLUMN     "teamId" TEXT;

-- AlterTable
ALTER TABLE "ChatMessage" ADD COLUMN     "sessionId" TEXT;

-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "currentTask" TEXT,
ADD COLUMN     "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "name" TEXT NOT NULL DEFAULT 'Main',
ADD COLUMN     "state" "SessionState" NOT NULL DEFAULT 'IDLE',
ADD COLUMN     "workspaceId" TEXT;

-- CreateTable
CREATE TABLE "CronJob" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "agentId" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "scheduleType" "ScheduleType" NOT NULL,
    "cronExpression" TEXT,
    "intervalMinutes" INTEGER,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "actionType" "CronActionType" NOT NULL,
    "actionPayload" JSONB NOT NULL,
    "retryOnFailure" BOOLEAN NOT NULL DEFAULT false,
    "maxRetries" INTEGER NOT NULL DEFAULT 3,
    "cooldownMinutes" INTEGER NOT NULL DEFAULT 0,
    "lastRunAt" TIMESTAMP(3),
    "nextRunAt" TIMESTAMP(3),
    "runCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CronJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CronJobLog" (
    "id" TEXT NOT NULL,
    "cronJobId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "output" TEXT,
    "error" TEXT,
    "duration" INTEGER,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CronJobLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GitHubWebhook" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "repoUrl" TEXT NOT NULL,
    "webhookSecret" TEXT NOT NULL,
    "events" TEXT[],
    "branchFilter" TEXT,
    "actionType" "WebhookActionType" NOT NULL,
    "messageTemplate" TEXT NOT NULL,
    "triggerCount" INTEGER NOT NULL DEFAULT 0,
    "lastTriggeredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GitHubWebhook_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebhookLog" (
    "id" TEXT NOT NULL,
    "webhookId" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" TEXT NOT NULL,
    "renderedMessage" TEXT,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebhookLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventTrigger" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "eventType" "TriggerEventType" NOT NULL,
    "sourceAgentId" TEXT,
    "condition" JSONB,
    "targetAgentId" TEXT NOT NULL,
    "actionType" "TriggerActionType" NOT NULL,
    "actionPayload" JSONB NOT NULL,
    "cooldownSeconds" INTEGER NOT NULL DEFAULT 0,
    "delaySeconds" INTEGER NOT NULL DEFAULT 0,
    "triggerCount" INTEGER NOT NULL DEFAULT 0,
    "lastTriggeredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventTrigger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TriggerLog" (
    "id" TEXT NOT NULL,
    "triggerId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "sourceAgent" TEXT,
    "status" TEXT NOT NULL,
    "renderedAction" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TriggerLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgentMessage" (
    "id" TEXT NOT NULL,
    "fromAgentId" TEXT NOT NULL,
    "toAgentId" TEXT,
    "teamId" TEXT,
    "content" TEXT NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgentMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Team" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "color" TEXT NOT NULL DEFAULT '#3B82F6',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Team_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "McpLibraryEntry" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "icon" TEXT,
    "npmPackage" TEXT,
    "command" TEXT NOT NULL,
    "args" JSONB NOT NULL,
    "configSchema" JSONB NOT NULL,
    "tools" JSONB NOT NULL,
    "tags" TEXT[],
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "McpLibraryEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "McpDefault" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "defaultServers" JSONB NOT NULL,
    "defaultPreset" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "McpDefault_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CronJob_agentId_idx" ON "CronJob"("agentId");

-- CreateIndex
CREATE INDEX "CronJob_enabled_nextRunAt_idx" ON "CronJob"("enabled", "nextRunAt");

-- CreateIndex
CREATE INDEX "CronJobLog_cronJobId_startedAt_idx" ON "CronJobLog"("cronJobId", "startedAt");

-- CreateIndex
CREATE INDEX "GitHubWebhook_agentId_idx" ON "GitHubWebhook"("agentId");

-- CreateIndex
CREATE INDEX "WebhookLog_webhookId_createdAt_idx" ON "WebhookLog"("webhookId", "createdAt");

-- CreateIndex
CREATE INDEX "EventTrigger_eventType_enabled_idx" ON "EventTrigger"("eventType", "enabled");

-- CreateIndex
CREATE INDEX "TriggerLog_triggerId_createdAt_idx" ON "TriggerLog"("triggerId", "createdAt");

-- CreateIndex
CREATE INDEX "AgentMessage_toAgentId_createdAt_idx" ON "AgentMessage"("toAgentId", "createdAt");

-- CreateIndex
CREATE INDEX "AgentMessage_teamId_createdAt_idx" ON "AgentMessage"("teamId", "createdAt");

-- CreateIndex
CREATE INDEX "AgentMessage_fromAgentId_createdAt_idx" ON "AgentMessage"("fromAgentId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "McpLibraryEntry_name_key" ON "McpLibraryEntry"("name");

-- CreateIndex
CREATE INDEX "Agent_teamId_idx" ON "Agent"("teamId");

-- CreateIndex
CREATE INDEX "ChatMessage_sessionId_idx" ON "ChatMessage"("sessionId");

-- CreateIndex
CREATE INDEX "Session_agentId_state_idx" ON "Session"("agentId", "state");

-- AddForeignKey
ALTER TABLE "Agent" ADD CONSTRAINT "Agent_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CronJob" ADD CONSTRAINT "CronJob_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CronJobLog" ADD CONSTRAINT "CronJobLog_cronJobId_fkey" FOREIGN KEY ("cronJobId") REFERENCES "CronJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GitHubWebhook" ADD CONSTRAINT "GitHubWebhook_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WebhookLog" ADD CONSTRAINT "WebhookLog_webhookId_fkey" FOREIGN KEY ("webhookId") REFERENCES "GitHubWebhook"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TriggerLog" ADD CONSTRAINT "TriggerLog_triggerId_fkey" FOREIGN KEY ("triggerId") REFERENCES "EventTrigger"("id") ON DELETE CASCADE ON UPDATE CASCADE;
