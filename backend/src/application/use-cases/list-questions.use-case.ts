import { Inject, Injectable } from '@nestjs/common';
import type { QuestionSummary } from '../../domain/entities/question.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { ForbiddenDomainException } from '../../domain/exceptions/domain.exception.js';
import { QUESTION_REPOSITORY, type QuestionRepository } from '../../domain/interfaces/question.repository.js';
import { COURSE_REPOSITORY, type CourseRepository } from '../../domain/interfaces/course.repository.js';

@Injectable()
export class ListQuestionsUseCase {
  constructor(
    @Inject(QUESTION_REPOSITORY) private readonly questions: QuestionRepository,
    @Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository,
  ) {}

  async execute(actorId: number, role: UserRole, courseId?: number, search?: string): Promise<QuestionSummary[]> {
    if (role === UserRole.ADMIN) return this.questions.list({ courseId, search });
    if (courseId) {
      const course = await this.courses.findById(courseId);
      if (!course || !course.isOwnedBy(actorId)) throw new ForbiddenDomainException('You do not have access to this course');
      return this.questions.list({ courseId, search });
    }
    return this.questions.list({ instructorId: actorId, search });
  }
}
