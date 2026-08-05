import { Request, Response } from 'express';
import { VehicleService } from '../services/vehicle.service';
import { AuthRequest } from '../middlewares/auth.middleware';
import { DocumentType, VehicleStatus } from '@rda/database';

export class VehicleController {
  static async addVehicle(req: AuthRequest, res: Response) {
    try {
      if (!req.user) throw new Error('Unauthorized');
      const vehicle = await VehicleService.addVehicle(req.user, req.body);
      res.json({ success: true, vehicle });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  static async getMyVehicles(req: AuthRequest, res: Response) {
    try {
      if (!req.user) throw new Error('Unauthorized');
      const vehicles = await VehicleService.getMyVehicles(req.user);
      res.json({ success: true, vehicles });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  static async uploadDocument(req: AuthRequest, res: Response) {
    try {
      if (!req.user || !req.file) throw new Error('File required');
      const { id } = req.params;
      const docType = req.body.type as DocumentType;

      const filePath = `/uploads/${req.file.filename}`;
      const document = await VehicleService.uploadVehicleDocument(
        req.user,
        id,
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

  static async setPrimaryVehicle(req: AuthRequest, res: Response) {
    try {
      if (!req.user) throw new Error('Unauthorized');
      const { id } = req.params;
      const vehicle = await VehicleService.setPrimaryVehicle(req.user, id);
      res.json({ success: true, vehicle });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  static async adminReviewVehicle(req: AuthRequest, res: Response) {
    try {
      if (!req.user) throw new Error('Unauthorized');
      const { id } = req.params;
      const { status } = req.body;
      const vehicle = await VehicleService.adminReviewVehicle(req.user, id, status);
      res.json({ success: true, vehicle });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  static async listVehicleTypes(req: Request, res: Response) {
    try {
      const types = await VehicleService.listVehicleTypes();
      res.json({ success: true, types });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }
}
