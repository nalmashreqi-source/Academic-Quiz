import { Catch, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';

@Catch()
export class LearningFileUploadFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const error = exception as { code?: string; message?: string };
    if (error.code === 'LIMIT_FILE_SIZE') {
      const response = host.switchToHttp().getResponse<Response>();
      response.status(413).json({
        statusCode: 413,
        error: 'PAYLOAD_TOO_LARGE',
        message: 'Learning file cannot exceed 10 MB',
      });
      return;
    }
    throw exception;
  }
}
