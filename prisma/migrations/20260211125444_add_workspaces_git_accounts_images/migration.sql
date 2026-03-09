-- AlterTable
ALTER TABLE "Agent" ADD COLUMN     "imageTag" TEXT,
ADD COLUMN     "workspaceId" TEXT;

-- CreateTable
CREATE TABLE "AgentWorkspace" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT,
    "color" TEXT NOT NULL DEFAULT '#3B82F6',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "settings" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "AgentWorkspace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GitAccount" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT,
    "provider" TEXT NOT NULL DEFAULT 'github',
    "providerUserId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "displayName" TEXT,
    "avatarUrl" TEXT,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "scopes" TEXT[],
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GitAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgentImage" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "tag" TEXT NOT NULL,
    "dockerfile" TEXT,
    "isBuiltIn" BOOLEAN NOT NULL DEFAULT false,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "features" TEXT[],
    "size" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgentImage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AgentWorkspace_name_idx" ON "AgentWorkspace"("name");

-- CreateIndex
CREATE INDEX "GitAccount_workspaceId_idx" ON "GitAccount"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "GitAccount_provider_providerUserId_key" ON "GitAccount"("provider", "providerUserId");

-- CreateIndex
CREATE UNIQUE INDEX "AgentImage_tag_key" ON "AgentImage"("tag");

-- CreateIndex
CREATE INDEX "Agent_workspaceId_idx" ON "Agent"("workspaceId");

-- AddForeignKey
ALTER TABLE "GitAccount" ADD CONSTRAINT "GitAccount_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "AgentWorkspace"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Agent" ADD CONSTRAINT "Agent_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "AgentWorkspace"("id") ON DELETE SET NULL ON UPDATE CASCADE;
