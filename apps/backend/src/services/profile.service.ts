import { prisma, UserRole, UserStatus } from '@rda/database';
import { JwtPayload } from '../utils/jwt.utils';

export class ProfileService {
  static async getProfile(user: JwtPayload) {
    const profile = await prisma.user.findUnique({
      where: { id: user.userId },
      include: {
        driver: user.role === UserRole.DRIVER,
        owner: user.role === UserRole.LOAD_OWNER,
        wallet: true
      }
    });
    
    if (!profile) throw new Error('User not found');
    
    // Hide password hash
    const { passwordHash, ...safeProfile } = profile;
    return safeProfile;
  }

  static async updateProfile(user: JwtPayload, data: any) {
    const { driverData, ownerData, ...userData } = data;

    return await prisma.$transaction(async (tx) => {
      if (Object.keys(userData).length > 0) {
        await tx.user.update({
          where: { id: user.userId },
          data: userData
        });
      }

      if (user.role === UserRole.DRIVER && driverData) {
        await tx.driver.update({
          where: { userId: user.userId },
          data: driverData
        });
      } else if (user.role === UserRole.LOAD_OWNER && ownerData) {
        await tx.owner.update({
          where: { userId: user.userId },
          data: ownerData
        });
      }

      const updatedProfile = await tx.user.findUnique({
        where: { id: user.userId },
        include: {
          driver: user.role === UserRole.DRIVER,
          owner: user.role === UserRole.LOAD_OWNER
        }
      });
      
      const { passwordHash, ...safeProfile } = updatedProfile!;
      return safeProfile;
    });
  }

  static async uploadPhoto(user: JwtPayload, filePath: string) {
    return await prisma.user.update({
      where: { id: user.userId },
      data: { profilePhotoKey: filePath },
      select: { id: true, profilePhotoKey: true }
    });
  }

  static async deletePhoto(user: JwtPayload) {
    return await prisma.user.update({
      where: { id: user.userId },
      data: { profilePhotoKey: null },
      select: { id: true, profilePhotoKey: true }
    });
  }

  static async softDeleteAccount(user: JwtPayload) {
    return await prisma.user.update({
      where: { id: user.userId },
      data: { 
        status: UserStatus.DELETED,
        deletedAt: new Date()
      }
    });
  }
}
