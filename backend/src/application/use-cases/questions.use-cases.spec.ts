import { Course } from '../../domain/entities/course.entity.js';
import { Question } from '../../domain/entities/question.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { ConflictDomainException, ForbiddenDomainException, BadRequestDomainException } from '../../domain/exceptions/domain.exception.js';
import type { CourseRepository } from '../../domain/interfaces/course.repository.js';
import type { QuestionRepository } from '../../domain/interfaces/question.repository.js';
import { CreateQuestionUseCase } from './create-question.use-case.js';
import { DeleteQuestionUseCase } from './delete-question.use-case.js';
import { UpdateQuestionUseCase } from './update-question.use-case.js';

const course = new Course({ id: 10, code: 'CS301', title: 'Software Engineering II', description: null, instructorId: 1, createdAt: new Date(), updatedAt: new Date() });
const choices = [{ text: 'صحيح', isCorrect: true, position: 1 }, { text: 'خطأ', isCorrect: false, position: 2 }];
const question = new Question({ id: 5, courseId: 10, createdById: 1, text: 'سؤال تجريبي', points: 2, choices, createdAt: new Date(), updatedAt: new Date() });

function makeCourses(): CourseRepository { return { findById: vi.fn().mockResolvedValue(course), findByCode: vi.fn(), findAll: vi.fn(), findByInstructor: vi.fn(), findByStudent: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() }; }
function makeQuestions(): QuestionRepository { return { findById: vi.fn().mockResolvedValue(question), list: vi.fn(), create: vi.fn().mockResolvedValue(question), update: vi.fn().mockResolvedValue(question), delete: vi.fn(), getProtection: vi.fn().mockResolvedValue({ publishedExamCount: 0, answerCount: 0 }) }; }

describe('QuestionBank use cases', () => {
  it('creates a valid question for the course owner', async () => {
    const repository = makeQuestions();
    await new CreateQuestionUseCase(repository, makeCourses()).execute({ courseId: 10, createdById: 1, actorRole: UserRole.INSTRUCTOR, text: '  ما هو المفتاح؟ ', points: 2, choices });
    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ text: 'ما هو المفتاح؟', points: 2 }));
  });

  it('rejects invalid choices and unauthorized course access', async () => {
    const repository = makeQuestions();
    await expect(new CreateQuestionUseCase(repository, makeCourses()).execute({ courseId: 10, createdById: 2, actorRole: UserRole.INSTRUCTOR, text: 'سؤال', points: 1, choices })).rejects.toBeInstanceOf(ForbiddenDomainException);
    await expect(new CreateQuestionUseCase(repository, makeCourses()).execute({ courseId: 10, createdById: 1, actorRole: UserRole.INSTRUCTOR, text: 'سؤال', points: 1, choices: [{ ...choices[0], isCorrect: false }, choices[1]] })).rejects.toBeInstanceOf(BadRequestDomainException);
  });

  it('protects questions used by published exams or previous answers', async () => {
    const repository = makeQuestions();
    vi.mocked(repository.getProtection).mockResolvedValue({ publishedExamCount: 1, answerCount: 0 });
    await expect(new UpdateQuestionUseCase(repository, makeCourses()).execute({ id: 5, actorId: 1, actorRole: UserRole.INSTRUCTOR, text: 'تعديل' })).rejects.toBeInstanceOf(ConflictDomainException);
    vi.mocked(repository.getProtection).mockResolvedValue({ publishedExamCount: 0, answerCount: 1 });
    await expect(new DeleteQuestionUseCase(repository, makeCourses()).execute(5, 1, UserRole.INSTRUCTOR)).rejects.toBeInstanceOf(ConflictDomainException);
  });
});
