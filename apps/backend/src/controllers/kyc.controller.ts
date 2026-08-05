import { Request, Response } from 'express';
import { KycService } from '../services/kyc.service';
import { AuthRequest } from '../middlewares/auth.middleware';
import { DocumentType, KycStatus } from '@rda/database';

export class KycController {
  static async uploadDocument(req: AuthRequest, res: Response) {
    try {
      if (!req.user || !req.file) throw new Error('File and user context required');
      const docType = req.body.type as DocumentType;
      
      if (!Object.values(DocumentType).includes(docType)) {
        throw new Error('Invalid document type');
      }

      const filePath = `/uploads/${req.file.filename}`;
      const document = await KycService.uploadKycDocument(
        req.user,
        docType,
        filePath,
        req.file.mimetype,
        req.file.size
      );

      res.json({ success: true, document });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  static async reviewKyc(req: AuthRequest, res: Response) {
    try {
      if (!req.user) throw new Error('Unauthorized');
      const { kycId } = req.params;
      const { status, rejectionReason } = req.body;

      if (!Object.values(KycStatus).includes(status)) {
        throw new Error('Invalid KYC status');
      }

      const kyc = await KycService.reviewKyc(req.user, kycId, status, rejectionReason);
      res.json({ success: true, kyc });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }
}
