import { Role } from '../../common/enums/role.enum';
export interface RequestUser {
    id: string;
    email: string;
    role: Role;
}
