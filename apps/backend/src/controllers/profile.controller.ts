import { Request, Response } from 'express';
import { ProfileService } from '../services/profile.service';
import { AuthRequest } from '../middlewares/auth.middleware';

export class ProfileController {
  static async getProfile(req: AuthRequest, res: Response) {
    try {
      if (!req.user) throw new Error("Unauthorized");
      const profile = await ProfileService.getProfile(req.user);
      res.json({ success: true, profile });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  static async updateProfile(req: AuthRequest, res: Response) {
    try {
      if (!req.user) throw new Error("Unauthorized");
      const profile = await ProfileService.updateProfile(req.user, req.body);
      res.json({ success: true, profile });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  static async uploadPhoto(req: AuthRequest, res: Response) {
    try {
      if (!req.user || !req.file) throw new Error("Invalid request");
      // Use relative path for storage URL
      const path = `/uploads/${req.file.filename}`;
      const user = await ProfileService.uploadPhoto(req.user, path);
      res.json({ success: true, user });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  static async deletePhoto(req: AuthRequest, res: Response) {
    try {
      if (!req.user) throw new Error("Unauthorized");
      const user = await ProfileService.deletePhoto(req.user);
      res.json({ success: true, user });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  static async deleteAccount(req: AuthRequest, res: Response) {
    try {
      if (!req.user) throw new Error("Unauthorized");
      await ProfileService.softDeleteAccount(req.user);
      res.json({ success: true, message: "Account deleted successfully" });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }
}
