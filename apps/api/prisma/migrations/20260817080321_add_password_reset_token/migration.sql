-- AlterTable
ALTER TABLE "PasswordResetOtp" ADD COLUMN     "resetTokenExpiresAt" TIMESTAMP(3),
ADD COLUMN     "resetTokenHash" TEXT;

-- CreateIndex
CREATE INDEX "PasswordResetOtp_resetTokenHash_idx" ON "PasswordResetOtp"("resetTokenHash");
