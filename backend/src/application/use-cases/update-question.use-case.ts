import { Inject, Injectable } from '@nestjs/common';
import type { Question, QuestionChoiceProps } from '../../domain/entities/question.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { ConflictDomainException, ForbiddenDomainException, NotFoundDomainException } from '../../domain/exceptions/domain.exception.js';
import { COURSE_REPOSITORY, type CourseRepository } from '../../domain/interfaces/course.repository.js';
import { QUESTION_REPOSITORY, type QuestionRepository } from '../../domain/interfaces/question.repository.js';
import { validateQuestionInput } from './question.rules.js';

export interface UpdateQuestionCommand {
  id: number;
  actorId: number;
  actorRole: UserRole;
  text?: string;
  points?: number;
  choices?: QuestionChoiceProps[];
}

@Injectable()
export class UpdateQuestionUseCase {
  constructor(
    @Inject(QUESTION_REPOSITORY) private readonly questions: QuestionRepository,
    @Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository,
  ) {}

  async execute(command: UpdateQuestionCommand): Promise<Question> {
    const question = await this.questions.findById(command.id);
    if (!question) throw new NotFoundDomainException('Question not found');
    const course = await this.courses.findById(question.courseId);
    if (!course || (command.actorRole !== UserRole.ADMIN && !course.isOwnedBy(command.actorId))) {
      throw new ForbiddenDomainException('You do not have permission to update this question');
    }
    const protection = await this.questions.getProtection(question.id);
    if (protection.publishedExamCount > 0 || protection.answerCount > 0) {
      throw new ConflictDomainException('This question is protected because it is used by published assessment data');
    }
    const nextText = command.text ?? question.text;
    const nextPoints = command.points ?? question.points;
    const nextChoices = command.choices ?? question.choices;
    validateQuestionInput(nextText, nextPoints, nextChoices);
    return this.questions.update(command.id, {
      text: nextText.trim(),
      points: nextPoints,
      choices: nextChoices.map((choice) => ({ ...choice, text: choice.text.trim(), id: undefined })),
    });
  }
}
