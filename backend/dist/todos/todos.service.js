"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TodosService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const role_enum_1 = require("../common/enums/role.enum");
let TodosService = class TodosService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async findAll(user, includeAll = false) {
        const where = includeAll && user.role === role_enum_1.Role.ADMIN
            ? undefined
            : {
                userId: user.id,
            };
        return this.prisma.todo.findMany({
            where,
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
    }
    create(user, dto) {
        return this.prisma.todo.create({
            data: {
                title: dto.title,
                userId: user.id,
            },
        });
    }
    async update(user, todoId, dto) {
        const todo = await this.prisma.todo.findUnique({
            where: { id: todoId },
        });
        if (!todo) {
            throw new common_1.NotFoundException('Todo not found');
        }
        if (todo.userId !== user.id && user.role !== role_enum_1.Role.ADMIN) {
            throw new common_1.ForbiddenException('Cannot update another user\'s todo');
        }
        return this.prisma.todo.update({
            where: { id: todoId },
            data: dto,
        });
    }
    async remove(user, todoId) {
        const todo = await this.prisma.todo.findUnique({
            where: { id: todoId },
        });
        if (!todo) {
            throw new common_1.NotFoundException('Todo not found');
        }
        if (todo.userId !== user.id && user.role !== role_enum_1.Role.ADMIN) {
            throw new common_1.ForbiddenException('Cannot delete another user\'s todo');
        }
        await this.prisma.todo.delete({ where: { id: todoId } });
        return { success: true };
    }
    async removeAny(todoId) {
        const todo = await this.prisma.todo.findUnique({ where: { id: todoId } });
        if (!todo) {
            throw new common_1.NotFoundException('Todo not found');
        }
        await this.prisma.todo.delete({ where: { id: todoId } });
        return { success: true };
    }
};
exports.TodosService = TodosService;
exports.TodosService = TodosService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], TodosService);
//# sourceMappingURL=todos.service.js.map