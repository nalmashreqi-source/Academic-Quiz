import { Inject, Injectable } from '@nestjs/common';
import type { Question, QuestionChoiceProps } from '../../domain/entities/question.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { ForbiddenDomainException, NotFoundDomainException } from '../../domain/exceptions/domain.exception.js';
import { COURSE_REPOSITORY, type CourseRepository } from '../../domain/interfaces/course.repository.js';
import { QUESTION_REPOSITORY, type QuestionRepository } from '../../domain/interfaces/question.repository.js';
import { validateQuestionInput } from './question.rules.js';

export interface CreateQuestionCommand {
  courseId: number;
  createdById: number;
  actorRole: UserRole;
  text: string;
  points: number;
  choices: QuestionChoiceProps[];
}

@Injectable()
export class CreateQuestionUseCase {
  constructor(
    @Inject(QUESTION_REPOSITORY) private readonly questions: QuestionRepository,
    @Inject(COURSE_REPOSITORY) private readonly courses: CourseRepository,
  ) {}

  async execute(command: CreateQuestionCommand): Promise<Question> {
    const course = await this.courses.findById(command.courseId);
    if (!course) throw new NotFoundDomainException('Course not found');
    if (command.actorRole !== UserRole.ADMIN && !course.isOwnedBy(command.createdById)) {
      throw new ForbiddenDomainException('You do not have permission to manage questions in this course');
    }
    validateQuestionInput(command.text, command.points, command.choices);
    return this.questions.create({
      courseId: course.id,
      createdById: command.createdById,
      text: command.text.trim(),
      points: command.points,
      choices: command.choices.map((choice) => ({ ...choice, text: choice.text.trim() })),
    });
  }
}
