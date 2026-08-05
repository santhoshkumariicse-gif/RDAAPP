import { prisma, VehicleStatus, DocumentType, DocumentStatus, UserRole } from '@rda/database';
import { JwtPayload } from '../utils/jwt.utils';

export class VehicleService {
  static async addVehicle(user: JwtPayload, data: any) {
    if (user.role !== UserRole.DRIVER) throw new Error('Only drivers can add vehicles');
    
    return await prisma.vehicle.create({
      data: {
        ...data,
        driverId: user.userId,
        status: VehicleStatus.PENDING_APPROVAL
      }
    });
  }

  static async getMyVehicles(user: JwtPayload) {
    return await prisma.vehicle.findMany({
      where: { driverId: user.userId },
      include: { type: true }
    });
  }

  static async uploadVehicleDocument(user: JwtPayload, vehicleId: string, type: DocumentType, filePath: string, mimeType: string, size: number) {
    // Ensure vehicle belongs to driver
    const vehicle = await prisma.vehicle.findFirst({
      where: { id: vehicleId, driverId: user.userId }
    });

    if (!vehicle) throw new Error('Vehicle not found');

    const existingDoc = await prisma.document.findFirst({
      where: { ownerEntityId: vehicle.id, ownerEntityType: 'VEHICLE', type, status: DocumentStatus.PENDING }
    });

    if (existingDoc) {
      return await prisma.document.update({
        where: { id: existingDoc.id },
        data: { s3Key: filePath, mimeType, fileSizeBytes: size, updatedAt: new Date() }
      });
    }

    return await prisma.document.create({
      data: {
        ownerEntityType: 'VEHICLE',
        ownerEntityId: vehicle.id,
        type,
        s3Key: filePath,
        mimeType,
        fileSizeBytes: size,
        status: DocumentStatus.PENDING
      }
    });
  }

  static async setPrimaryVehicle(user: JwtPayload, vehicleId: string) {
    return await prisma.$transaction(async (tx) => {
      // Unset old primary
      await tx.vehicle.updateMany({
        where: { driverId: user.userId, isPrimary: true },
        data: { isPrimary: false }
      });

      // Set new primary (must be active)
      return await tx.vehicle.update({
        where: { id: vehicleId, driverId: user.userId },
        data: { isPrimary: true }
      });
    });
  }

  static async adminReviewVehicle(admin: JwtPayload, vehicleId: string, status: VehicleStatus) {
    return await prisma.vehicle.update({
      where: { id: vehicleId },
      data: { status }
    });
  }

  static async listVehicleTypes() {
    return await prisma.vehicleType.findMany({
      where: { isActive: true }
    });
  }
}
