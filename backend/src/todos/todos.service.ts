import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '../common/enums/role.enum';
import { RequestUser } from '../auth/types/request-user.interface';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';

@Injectable()
export class TodosService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(user: RequestUser, includeAll = false) {
    const where =
      includeAll && user.role === Role.ADMIN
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

  create(user: RequestUser, dto: CreateTodoDto) {
    return this.prisma.todo.create({
      data: {
        title: dto.title,
        userId: user.id,
      },
    });
  }

  async update(user: RequestUser, todoId: string, dto: UpdateTodoDto) {
    const todo = await this.prisma.todo.findUnique({
      where: { id: todoId },
    });

    if (!todo) {
      throw new NotFoundException('Todo not found');
    }

    if (todo.userId !== user.id && user.role !== Role.ADMIN) {
      throw new ForbiddenException('Cannot update another user\'s todo');
    }

    return this.prisma.todo.update({
      where: { id: todoId },
      data: dto,
    });
  }

  async remove(user: RequestUser, todoId: string) {
    const todo = await this.prisma.todo.findUnique({
      where: { id: todoId },
    });

    if (!todo) {
      throw new NotFoundException('Todo not found');
    }

    if (todo.userId !== user.id && user.role !== Role.ADMIN) {
      throw new ForbiddenException('Cannot delete another user\'s todo');
    }

    await this.prisma.todo.delete({ where: { id: todoId } });

    return { success: true };
  }

  async removeAny(todoId: string) {
    const todo = await this.prisma.todo.findUnique({ where: { id: todoId } });
    if (!todo) {
      throw new NotFoundException('Todo not found');
    }

    await this.prisma.todo.delete({ where: { id: todoId } });
    return { success: true };
  }
}
