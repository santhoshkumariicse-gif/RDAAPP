import { prisma, UserRole, UserStatus } from '@rda/database';
import { hashPassword, comparePassword } from '../utils/hash.utils';
import { generateAccessToken } from '../utils/jwt.utils';

export class AuthService {
  static async registerDriver(data: any) {
    const existing = await prisma.user.findUnique({ where: { phone: data.phone } });
    if (existing) throw new Error('Phone number already registered');

    // MOCK OTP VERIFICATION
    if (data.otp !== '123456') {
      throw new Error('Invalid OTP');
    }

    const passwordHash = await hashPassword(data.password);

    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          phone: data.phone,
          email: data.email,
          name: data.name,
          passwordHash,
          role: UserRole.DRIVER,
          status: UserStatus.PENDING_VERIFICATION
        },
      });

      await tx.driver.create({
        data: { userId: newUser.id },
      });

      return newUser;
    });

    const token = generateAccessToken({ userId: user.id, role: user.role });
    return { user, token };
  }

  static async registerOwner(data: any) {
    const existing = await prisma.user.findUnique({ where: { phone: data.phone } });
    if (existing) throw new Error('Phone number already registered');

    if (data.otp !== '123456') throw new Error('Invalid OTP');

    const passwordHash = await hashPassword(data.password);

    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          phone: data.phone,
          email: data.email,
          name: data.name,
          passwordHash,
          role: UserRole.LOAD_OWNER,
          status: UserStatus.PENDING_VERIFICATION
        },
      });

      await tx.owner.create({
        data: { 
          userId: newUser.id,
          businessName: data.businessName || data.name
        },
      });

      return newUser;
    });

    const token = generateAccessToken({ userId: user.id, role: user.role });
    return { user, token };
  }

  static async login(data: any) {
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: data.identifier },
          { email: data.identifier }
        ]
      }
    });

    if (!user) throw new Error('Invalid credentials');

    const isMatch = await comparePassword(data.password, user.passwordHash);
    if (!isMatch) throw new Error('Invalid credentials');

    if (user.status === UserStatus.SUSPENDED) {
      throw new Error('Account suspended');
    }

    const token = generateAccessToken({ userId: user.id, role: user.role });
    return { user, token };
  }
}
