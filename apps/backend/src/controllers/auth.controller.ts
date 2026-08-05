import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';

export class AuthController {
  static async registerDriver(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AuthService.registerDriver(req.body);
      res.status(201).json({
        message: 'Driver registered successfully',
        data: result
      });
    } catch (error: any) {
      next(error);
    }
  }

  static async registerOwner(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AuthService.registerOwner(req.body);
      res.status(201).json({
        message: 'Owner registered successfully',
        data: result
      });
    } catch (error: any) {
      next(error);
    }
  }

  static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AuthService.login(req.body);
      res.status(200).json({
        message: 'Login successful',
        data: result
      });
    } catch (error: any) {
      if (error.message === 'Invalid credentials') {
        return res.status(401).json({ error: error.message });
      }
      next(error);
    }
  }

  static async me(req: Request, res: Response, next: NextFunction) {
    try {
      // req.user is populated by authenticate middleware
      res.status(200).json({ data: req.user });
    } catch (error: any) {
      next(error);
    }
  }
}
