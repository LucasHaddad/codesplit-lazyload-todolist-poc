import { UpdateRoleDto } from './dto/update-role.dto';
import { UsersService } from './users.service';
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
    findAll(page: number, limit: number): Promise<{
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
    updateRole(id: string, dto: UpdateRoleDto): Promise<{
        email: string;
        id: string;
        role: import(".prisma/client").$Enums.Role;
    }>;
}
