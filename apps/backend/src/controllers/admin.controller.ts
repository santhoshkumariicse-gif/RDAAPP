import { Request, Response } from 'express';
import { AdminService } from '../services/admin.service';

export class AdminController {
  static async listUsers(req: Request, res: Response) {
    try {
      const filters = {
        search: req.query.search as string,
        role: req.query.role as any,
        status: req.query.status as any,
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20
      };
      
      const result = await AdminService.listUsers(filters);
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  static async updateUserStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      if (!status) throw new Error("Status is required");
      
      const user = await AdminService.updateUserStatus(id, status);
      res.json({ success: true, user });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }
}
