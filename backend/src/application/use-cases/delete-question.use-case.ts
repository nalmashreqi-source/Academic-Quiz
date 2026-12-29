import { Inject, Injectable } from '@nestjs/common';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { ConflictDomainException, ForbiddenDomainException, NotFoundDomainException } from '../../domain/exceptions/domain.exception.js';
import { COURSE_REPOSITORY, type CourseRepository } from '../../domain/interfaces/course.repository.js';
import { QUESTION_REPOSITORY, type QuestionRepository } from '../../domain/interfaces/question.repository.js';

@Injectable()
export class DeleteQuestionUseCase {
  constructor(
    @Inject(QUESTION_REPOSITORY) private readonly questions: QuestionRepository,
    @Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository,
  ) {}

  async execute(id: number, actorId: number, role: UserRole): Promise<void> {
    const question = await this.questions.findById(id);
    if (!question) throw new NotFoundDomainException('Question not found');
    const course = await this.courses.findById(question.courseId);
    if (!course || (role !== UserRole.ADMIN && !course.isOwnedBy(actorId))) {
      throw new ForbiddenDomainException('You do not have permission to delete this question');
    }
    const protection = await this.questions.getProtection(id);
    if (protection.publishedExamCount > 0 || protection.answerCount > 0) {
      throw new ConflictDomainException('This question cannot be deleted because it has protected assessment data');
    }
    await this.questions.delete(id);
  }
}
