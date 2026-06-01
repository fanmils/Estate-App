-- Phase 8: Performance indexes

CREATE INDEX CONCURRENTLY IF NOT EXISTS "ResidentProfile_estateId_status_idx"
  ON "ResidentProfile"("estateId", "status");

CREATE INDEX CONCURRENTLY IF NOT EXISTS "MaintenanceRequest_estateId_status_idx"
  ON "MaintenanceRequest"("estateId", "status");

CREATE INDEX CONCURRENTLY IF NOT EXISTS "Visitor_estateId_createdAt_idx"
  ON "Visitor"("estateId", "createdAt" DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS "Notification_userId_isRead_createdAt_idx"
  ON "Notification"("userId", "isRead", "createdAt" DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS "Order_estateId_status_idx"
  ON "Order"("estateId", "status");

CREATE INDEX CONCURRENTLY IF NOT EXISTS "Invoice_residentId_status_idx"
  ON "Invoice"("residentId", "status");

CREATE INDEX CONCURRENTLY IF NOT EXISTS "Invoice_estateId_status_idx"
  ON "Invoice"("estateId", "status");
