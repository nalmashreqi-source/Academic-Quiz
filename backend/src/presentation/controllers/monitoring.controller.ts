import { Controller, Get, Param, ParseIntPipe, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { TokenPayload } from '../../application/interfaces/token-service.interface.js';
import { MonitorExamUseCase } from '../../application/use-cases/monitor-exam.use-case.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { CurrentUser } from '../decorators/current-user.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';

@ApiTags('monitoring')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('monitoring')
export class MonitoringController {
  constructor(private readonly monitorExamUseCase: MonitorExamUseCase) {}

  @Get('exams/:examId')
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Monitor live exam attempts and auto-close expired ones (FR-14, FR-18)' })
  monitorExam(
    @Param('examId', ParseIntPipe) examId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.monitorExamUseCase.execute(examId, user.sub, user.role);
  }
}
