import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query, Res, UploadedFile, UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import type { TokenPayload } from '../../application/interfaces/token-service.interface.js';
import type { LearningFileUpload } from '../../application/interfaces/learning-file-storage.interface.js';
import { DownloadLearningFileUseCase } from '../../application/use-cases/download-learning-file.use-case.js';
import { DeleteLearningFileUseCase } from '../../application/use-cases/delete-learning-file.use-case.js';
import { ListLearningFilesUseCase } from '../../application/use-cases/list-learning-files.use-case.js';
import { UploadLearningFileUseCase } from '../../application/use-cases/upload-learning-file.use-case.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { CurrentUser } from '../decorators/current-user.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import { LearningFilesQueryDto, UploadLearningFileDto } from '../dto/learning-file.dto.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';
import { PositiveIntPipe } from '../pipes/positive-int.pipe.js';
import { LearningFileUploadFilter } from '../filters/learning-file-upload.filter.js';

@ApiTags('learning-files')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@UseFilters(LearningFileUploadFilter)
@Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
@Controller('learning-files')
export class LearningFilesController {
  constructor(
    private readonly uploadLearningFileUseCase: UploadLearningFileUseCase,
    private readonly listLearningFilesUseCase: ListLearningFilesUseCase,
    private readonly downloadLearningFileUseCase: DownloadLearningFileUseCase,
    private readonly deleteLearningFileUseCase: DeleteLearningFileUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List authorized learning-file metadata for a course' })
  async list(@Query() query: LearningFilesQueryDto, @CurrentUser() user: TokenPayload) {
    const files = await this.listLearningFilesUseCase.execute(query.courseId, user.sub, user.role);
    return files.map((file) => this.toPublicMetadata(file));
  }

  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Upload a private PDF, Word, or PowerPoint learning file' })
  async upload(
    @Body() body: UploadLearningFileDto,
    @UploadedFile() file: LearningFileUpload,
    @CurrentUser() user: TokenPayload,
  ) {
    const saved = await this.uploadLearningFileUseCase.execute(body.courseId, user.sub, user.role, file);
    return this.toPublicMetadata(saved);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Download an authorized learning file' })
  async download(@Param('id', PositiveIntPipe) id: number, @CurrentUser() user: TokenPayload, @Res() response: Response) {
    const { file, path } = await this.downloadLearningFileUseCase.execute(id, user.sub, user.role);
    response.download(path, file.displayName);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an authorized learning file' })
  remove(@Param('id', PositiveIntPipe) id: number, @CurrentUser() user: TokenPayload) {
    return this.deleteLearningFileUseCase.execute(id, user.sub, user.role);
  }

  private toPublicMetadata(file: { id: number; courseId: number; uploadedById: number; displayName: string; mimeType: string; sizeBytes: number; createdAt: Date }) {
    return {
      id: file.id,
      courseId: file.courseId,
      uploadedById: file.uploadedById,
      displayName: file.displayName,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
      createdAt: file.createdAt,
    };
  }
}
