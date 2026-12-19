-- IP pengunjung tidak lagi disimpan di audit log (privasi).
ALTER TABLE "AuditLog" DROP COLUMN "ip";
