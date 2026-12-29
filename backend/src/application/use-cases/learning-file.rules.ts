import { BadRequestDomainException } from '../../domain/exceptions/domain.exception.js';
import type { LearningFileUpload } from '../interfaces/learning-file-storage.interface.js';

export const MAX_LEARNING_FILE_SIZE_BYTES = 10 * 1024 * 1024;

const ALLOWED_FILES = new Map([
  ['.pdf', 'application/pdf'],
  ['.doc', 'application/msword'],
  ['.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ['.ppt', 'application/vnd.ms-powerpoint'],
  ['.pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
]);

export function validateLearningFile(file: LearningFileUpload): { extension: string; mimeType: string } {
  if (!file?.buffer || !file.originalname) {
    throw new BadRequestDomainException('A learning file is required');
  }
  if (file.size > MAX_LEARNING_FILE_SIZE_BYTES) {
    throw new BadRequestDomainException('Learning file cannot exceed 10 MB');
  }
  const extension = file.originalname.slice(file.originalname.lastIndexOf('.')).toLowerCase();
  const expectedMime = ALLOWED_FILES.get(extension);
  if (!expectedMime || file.mimetype !== expectedMime) {
    throw new BadRequestDomainException('Only PDF, Word, and PowerPoint files are supported');
  }
  const header = file.buffer.subarray(0, 8);
  const isPdf = extension === '.pdf' && header.toString('ascii', 0, 5) === '%PDF-';
  const isOffice = ['.doc', '.ppt'].includes(extension)
    ? header[0] === 0xd0 && header[1] === 0xcf && header[2] === 0x11 && header[3] === 0xe0
    : header[0] === 0x50 && header[1] === 0x4b && header[2] === 0x03 && header[3] === 0x04;
  if (!isPdf && !isOffice) {
    throw new BadRequestDomainException('The file content does not match its declared type');
  }
  return { extension, mimeType: expectedMime };
}
