import { Inject, Injectable } from '@nestjs/common';
import type { StudentAttemptHistoryItem } from '../../domain/entities/result.entity.js';
import {
  RESULT_REPOSITORY,
  type ResultRepository,
} from '../../domain/interfaces/result.repository.js';

@Injectable()
export class ListStudentResultsHistoryUseCase {
  constructor(
    @Inject(RESULT_REPOSITORY)
    private readonly resultRepository: ResultRepository,
  ) {}

  async execute(studentId: number): Promise<StudentAttemptHistoryItem[]> {
    return this.resultRepository.listStudentAttemptsHistory(studentId);
  }
}
