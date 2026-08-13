import { PrismaService } from '../prisma/prisma.service';
import { RequestUser } from '../auth/types/request-user.interface';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
export declare class TodosService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    findAll(user: RequestUser, includeAll?: boolean): Promise<({
        user: {
            email: string;
            id: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        completed: boolean;
        userId: string;
    })[]>;
    create(user: RequestUser, dto: CreateTodoDto): import(".prisma/client").Prisma.Prisma__TodoClient<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        completed: boolean;
        userId: string;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    update(user: RequestUser, todoId: string, dto: UpdateTodoDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        completed: boolean;
        userId: string;
    }>;
    remove(user: RequestUser, todoId: string): Promise<{
        success: boolean;
    }>;
    removeAny(todoId: string): Promise<{
        success: boolean;
    }>;
}
