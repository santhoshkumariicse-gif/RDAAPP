import { prisma, KycStatus, DocumentType, DocumentStatus, UserRole } from '@rda/database';
import { JwtPayload } from '../utils/jwt.utils';

export class KycService {
  /**
   * Upload a KYC document for the currently authenticated driver.
   * Ensures that the KYC verification record exists.
   */
  static async uploadKycDocument(user: JwtPayload, type: DocumentType, filePath: string, mimeType: string, size: number) {
    if (user.role !== UserRole.DRIVER) throw new Error('Only drivers can upload KYC documents');
    
    return await prisma.$transaction(async (tx) => {
      // Find or create pending KYC verification
      let kyc = await tx.kycVerification.findFirst({
        where: { driverId: user.userId, status: KycStatus.PENDING },
        orderBy: { attemptNumber: 'desc' }
      });

      if (!kyc) {
        const previousAttempts = await tx.kycVerification.count({ where: { driverId: user.userId } });
        kyc = await tx.kycVerification.create({
          data: {
            driverId: user.userId,
            attemptNumber: previousAttempts + 1,
            status: KycStatus.PENDING
          }
        });
      }

      // Upsert the document
      const existingDoc = await tx.document.findFirst({
        where: { ownerEntityId: user.userId, ownerEntityType: 'DRIVER', type, status: DocumentStatus.PENDING }
      });

      if (existingDoc) {
        return await tx.document.update({
          where: { id: existingDoc.id },
          data: { s3Key: filePath, mimeType, fileSizeBytes: size, updatedAt: new Date() }
        });
      }

      return await tx.document.create({
        data: {
          ownerEntityType: 'DRIVER',
          ownerEntityId: user.userId,
          type,
          s3Key: filePath,
          mimeType,
          fileSizeBytes: size,
          status: DocumentStatus.PENDING
        }
      });
    });
  }

  /**
   * Admin reviews a KYC submission.
   */
  static async reviewKyc(admin: JwtPayload, kycId: string, status: KycStatus, rejectionReason?: string) {
    return await prisma.$transaction(async (tx) => {
      const kyc = await tx.kycVerification.update({
        where: { id: kycId },
        data: {
          status,
          rejectionReason: status === KycStatus.REJECTED ? rejectionReason : null,
          reviewedById: admin.userId,
          reviewedAt: new Date()
        }
      });

      // Update driver verification status if approved
      if (status === KycStatus.APPROVED) {
        await tx.driver.update({
          where: { userId: kyc.driverId },
          data: { isVerified: true }
        });
      }

      return kyc;
    });
  }
}
