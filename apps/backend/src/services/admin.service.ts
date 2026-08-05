import { prisma, UserRole, UserStatus } from '@rda/database';

export class AdminService {
  static async listUsers(filters: { search?: string, role?: UserRole, status?: UserStatus, page?: number, limit?: number }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    
    const where: any = {};
    if (filters.role) where.role = filters.role;
    if (filters.status) where.status = filters.status;
    if (filters.search) {
      where.OR = [
        { email: { contains: filters.search, mode: 'insensitive' } },
        { phone: { contains: filters.search } }
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          phone: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
          driver: { select: { id: true, isVerified: true, totalTrips: true } },
          owner: { select: { id: true, businessName: true } }
        }
      }),
      prisma.user.count({ where })
    ]);

    return { users, total, page, totalPages: Math.ceil(total / limit) };
  }

  static async updateUserStatus(userId: string, status: UserStatus) {
    return await prisma.user.update({
      where: { id: userId },
      data: { status },
      select: { id: true, phone: true, role: true, status: true }
    });
  }
}
