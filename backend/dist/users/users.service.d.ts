import Redis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '../common/enums/role.enum';
export declare class UsersService {
    private readonly prisma;
    private readonly redis;
    constructor(prisma: PrismaService, redis: Redis);
    findAll(page?: number, limit?: number): Promise<{
        items: {
            email: string;
            id: string;
            role: import(".prisma/client").$Enums.Role;
            createdAt: Date;
        }[];
        total: number;
        page: number;
        limit: number;
    }>;
    updateRole(userId: string, role: Role): Promise<{
        email: string;
        id: string;
        role: import(".prisma/client").$Enums.Role;
    }>;
}
