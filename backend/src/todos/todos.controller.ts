import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { RequestUser } from '../auth/types/request-user.interface';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { TodosService } from './todos.service';

type RequestWithUser = Request & { user: RequestUser };

@Controller('todos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TodosController {
  constructor(private readonly todosService: TodosService) {}

  @Get()
  @Roles(Role.READER, Role.EDITOR, Role.ADMIN)
  findAll(@Req() req: RequestWithUser, @Query('all') all?: string) {
    return this.todosService.findAll(req.user, all === '1' || all === 'true');
  }

  @Post()
  @Roles(Role.EDITOR, Role.ADMIN)
  create(@Req() req: RequestWithUser, @Body() dto: CreateTodoDto) {
    return this.todosService.create(req.user, dto);
  }

  @Patch(':id')
  @Roles(Role.EDITOR, Role.ADMIN)
  update(
    @Req() req: RequestWithUser,
    @Param('id') id: string,
    @Body() dto: UpdateTodoDto,
  ) {
    return this.todosService.update(req.user, id, dto);
  }

  @Delete(':id')
  @Roles(Role.EDITOR, Role.ADMIN)
  remove(@Req() req: RequestWithUser, @Param('id') id: string) {
    return this.todosService.remove(req.user, id);
  }

  @Delete('any/:id')
  @Roles(Role.ADMIN)
  removeAny(@Param('id') id: string) {
    return this.todosService.removeAny(id);
  }
}
