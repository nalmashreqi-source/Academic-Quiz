import { BadRequestDomainException } from '../../domain/exceptions/domain.exception.js';
import type { QuestionChoiceProps } from '../../domain/entities/question.entity.js';

export function validateQuestionInput(text: string, points: number, choices: QuestionChoiceProps[]) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new BadRequestDomainException('Question text cannot be empty');
  }
  if (text.trim().length > 5000) {
    throw new BadRequestDomainException('Question text cannot exceed 5000 characters');
  }
  if (!Number.isInteger(points) || points <= 0) {
    throw new BadRequestDomainException('Question points must be a positive integer');
  }
  if (!Array.isArray(choices) || choices.length < 2) {
    throw new BadRequestDomainException('A question must have at least two choices');
  }

  const positions = new Set<number>();
  let correctCount = 0;
  for (const choice of choices) {
    if (typeof choice.text !== 'string' || !choice.text.trim()) {
      throw new BadRequestDomainException('Choice text cannot be empty');
    }
    if (!Number.isInteger(choice.position) || choice.position < 1 || positions.has(choice.position)) {
      throw new BadRequestDomainException('Choice positions must be unique positive integers');
    }
    positions.add(choice.position);
    if (choice.isCorrect) correctCount += 1;
  }
  if (correctCount !== 1) {
    throw new BadRequestDomainException('A question must have exactly one correct choice');
  }
}
