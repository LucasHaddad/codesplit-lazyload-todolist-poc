import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import Redis from 'ioredis';
import { PrismaService } from '../../prisma/prisma.service';
export declare class RolesGuard implements CanActivate {
    private readonly reflector;
    private readonly prisma;
    private readonly redis;
    constructor(reflector: Reflector, prisma: PrismaService, redis: Redis);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
