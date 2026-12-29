import { Inject, Injectable } from '@nestjs/common';
import type { Question } from '../../domain/entities/question.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { ForbiddenDomainException, NotFoundDomainException } from '../../domain/exceptions/domain.exception.js';
import { COURSE_REPOSITORY, type CourseRepository } from '../../domain/interfaces/course.repository.js';
import { QUESTION_REPOSITORY, type QuestionRepository } from '../../domain/interfaces/question.repository.js';

@Injectable()
export class GetQuestionUseCase {
  constructor(
    @Inject(QUESTION_REPOSITORY) private readonly questions: QuestionRepository,
    @Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository,
  ) {}

  async execute(id: number, actorId: number, role: UserRole): Promise<Question> {
    const question = await this.questions.findById(id);
    if (!question) throw new NotFoundDomainException('Question not found');
    const course = await this.courses.findById(question.courseId);
    if (!course || (role !== UserRole.ADMIN && !course.isOwnedBy(actorId))) {
      throw new ForbiddenDomainException('You do not have access to this question');
    }
    return question;
  }
}
