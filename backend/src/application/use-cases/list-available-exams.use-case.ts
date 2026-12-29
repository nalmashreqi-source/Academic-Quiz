import { Inject, Injectable } from '@nestjs/common';
import type { ExamSummaryForStudent } from '../../domain/entities/attempt.entity.js';
import {
  ATTEMPT_REPOSITORY,
  type AttemptRepository,
} from '../../domain/interfaces/attempt.repository.js';

@Injectable()
export class ListAvailableExamsUseCase {
  constructor(
    @Inject(ATTEMPT_REPOSITORY)
    private readonly attemptRepository: AttemptRepository,
  ) {}

  async execute(studentId: number): Promise<ExamSummaryForStudent[]> {
    return this.attemptRepository.findAvailableExamsForStudent(studentId);
  }
}
