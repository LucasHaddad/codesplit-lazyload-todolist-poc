import { Request } from 'express';
import { RequestUser } from '../auth/types/request-user.interface';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { TodosService } from './todos.service';
type RequestWithUser = Request & {
    user: RequestUser;
};
export declare class TodosController {
    private readonly todosService;
    constructor(todosService: TodosService);
    findAll(req: RequestWithUser, all?: string): Promise<({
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
    create(req: RequestWithUser, dto: CreateTodoDto): import(".prisma/client").Prisma.Prisma__TodoClient<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        completed: boolean;
        userId: string;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    update(req: RequestWithUser, id: string, dto: UpdateTodoDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        completed: boolean;
        userId: string;
    }>;
    remove(req: RequestWithUser, id: string): Promise<{
        success: boolean;
    }>;
    removeAny(id: string): Promise<{
        success: boolean;
    }>;
}
export {};
