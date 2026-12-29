import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { TOKEN_SERVICE, type TokenService } from '../src/application/interfaces/token-service.interface.js';
import { PrismaService } from '../src/infrastructure/database/prisma.service.js';
import { UserRole } from '../src/domain/enums/user-role.enum.js';

const testUrl = process.env.TEST_EXAMS_DATABASE_URL;
function isDedicatedLocalDb(value: string | undefined) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname) &&
      url.pathname === '/academia_quiz_yasmin_test';
  } catch { return false; }
}
const describePg = isDedicatedLocalDb(testUrl) ? describe : describe.skip;

describePg('Exams API with dedicated local PostgreSQL', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let instructorId = 0;
  let otherId = 0;
  let studentId = 0;
  let courseId = 0;
  let foreignCourseId = 0;
  let questionId = 0;
  let foreignQuestionId = 0;
  let foreignGroupId = 0;
  let token = '';
  let otherToken = '';
  let studentToken = '';
  let previousDb: string | undefined;
  let previousSecret: string | undefined;

  beforeAll(async () => {
    previousDb = process.env.DATABASE_URL;
    previousSecret = process.env.JWT_SECRET;
    process.env.DATABASE_URL = testUrl;
    process.env.JWT_SECRET = 'local-exams-e2e-only-not-a-production-secret';
    const { AppModule } = await import('../src/app.module.js');
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);
    const suffix = randomUUID();
    const createUser = (role: UserRole, prefix: string) => prisma.user.create({ data: {
      role, email: `${prefix}-${suffix}@test.local`, fullName: prefix, passwordHash: 'test-only',
    } });
    const inst = await createUser(UserRole.INSTRUCTOR, 'exam-owner'); instructorId = inst.id;
    const other = await createUser(UserRole.INSTRUCTOR, 'exam-other'); otherId = other.id;
    const student = await createUser(UserRole.STUDENT, 'exam-student'); studentId = student.id;
    const a = await prisma.course.create({ data: { title: 'Exam course', code: `EA-${suffix.slice(0, 15)}`, instructorId } }); courseId = a.id;
    const b = await prisma.course.create({ data: { title: 'Other course', code: `EB-${suffix.slice(0, 15)}`, instructorId: otherId } }); foreignCourseId = b.id;
    const group = await prisma.group.create({ data: { courseId: foreignCourseId, name: 'Other group' } }); foreignGroupId = group.id;
    const createQuestion = (cid: number, owner: number, text: string) => prisma.question.create({ data: {
      courseId: cid, createdById: owner, text, points: 2,
      choices: { create: [{ text: 'A', position: 1, isCorrect: true }, { text: 'B', position: 2, isCorrect: false }] },
    } });
    questionId = (await createQuestion(courseId, instructorId, 'Question A')).id;
    foreignQuestionId = (await createQuestion(foreignCourseId, otherId, 'Question B')).id;
    const service = app.get<TokenService>(TOKEN_SERVICE);
    token = await service.signAccessToken({ sub: instructorId, email: inst.email, role: UserRole.INSTRUCTOR });
    otherToken = await service.signAccessToken({ sub: otherId, email: other.email, role: UserRole.INSTRUCTOR });
    studentToken = await service.signAccessToken({ sub: studentId, email: student.email, role: UserRole.STUDENT });
  }, 30000);

  afterAll(async () => {
    try {
      if (prisma) {
        const courseIds = [courseId, foreignCourseId].filter(Boolean);
        await prisma.exam.deleteMany({ where: { courseId: { in: courseIds } } });
        await prisma.question.deleteMany({ where: { courseId: { in: courseIds } } });
        await prisma.group.deleteMany({ where: { courseId: { in: courseIds } } });
        await prisma.course.deleteMany({ where: { id: { in: courseIds } } });
        await prisma.user.deleteMany({ where: { id: { in: [instructorId, otherId, studentId].filter(Boolean) } } });
      }
    } finally {
      if (app) await app.close();
      if (previousDb === undefined) delete process.env.DATABASE_URL; else process.env.DATABASE_URL = previousDb;
      if (previousSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previousSecret;
    }
  });

  it('guards HTTP and performs the real draft → questions → schedule → publish flow', async () => {
    const http = request(app.getHttpServer());
    const bearer = `Bearer ${token}`;
    await http.get('/api/exams').expect(401);
    await http.get('/api/exams').set('Authorization', `Bearer ${studentToken}`).expect(403);
    await http.post('/api/exams').set('Authorization', bearer).send({ courseId: foreignCourseId, title: 'x', durationMinutes: 30 }).expect(404);
    await http.post('/api/exams').set('Authorization', bearer).send({ courseId, title: ' ', durationMinutes: 0 }).expect(400);
    await http.post('/api/exams').set('Authorization', bearer).send({ courseId, title: 'x', durationMinutes: 30, groupId: foreignGroupId }).expect(400);
    const created = await http.post('/api/exams').set('Authorization', bearer).send({ courseId, title: 'اختبار', durationMinutes: 30 }).expect(201);
    const id = created.body.id as number;
    const path = `/api/exams/${id}`;
    expect(created.body).toMatchObject({ status: 'DRAFT', code: null, totalPoints: 0 });
    await http.get(path).set('Authorization', `Bearer ${otherToken}`).expect(404);
    await http.get('/api/exams/eligible-questions/' + foreignCourseId).set('Authorization', bearer).expect(404);
    const bank = await http.get('/api/exams/eligible-questions/' + courseId).set('Authorization', bearer).expect(200);
    expect(bank.body).toEqual([{ id: questionId, text: 'Question A', points: 2 }]);
    await http.post(path + '/publish').set('Authorization', bearer).expect(400);
    await http.put(path + '/questions').set('Authorization', bearer).send({ questions: [{ questionId, points: 3 }, { questionId, points: 3 }] }).expect(400);
    await http.put(path + '/questions').set('Authorization', bearer).send({ questions: [{ questionId: foreignQuestionId, points: 3 }] }).expect(400);
    const saved = await http.put(path + '/questions').set('Authorization', bearer).send({ questions: [{ questionId, points: 7 }] }).expect(200);
    expect(saved.body.totalPoints).toBe(7);
    expect(saved.body.questions).toEqual([{ questionId, position: 1, points: 7, text: 'Question A' }]);
    await http.patch(path).set('Authorization', bearer).send({ title: null }).expect(400);
    const start = new Date(Date.now() + 60 * 60000).toISOString();
    const end = new Date(Date.now() + 120 * 60000).toISOString();
    await http.patch(path).set('Authorization', bearer).send({ startsAt: end, endsAt: start }).expect(400);
    await http.patch(path).set('Authorization', bearer).send({ startsAt: start, endsAt: end, title: 'مجدول' }).expect(200);
    const published = await http.post(path + '/publish').set('Authorization', bearer).expect(200);
    expect(published.body).toMatchObject({ status: 'PUBLISHED', displayStatus: 'SCHEDULED', totalPoints: 7 });
    expect(published.body.code).toMatch(/^AQ[A-F0-9]{10}$/);
    const repeated = await http.post(path + '/publish').set('Authorization', bearer).expect(200);
    expect(repeated.body.code).toBe(published.body.code);
    await http.patch(path).set('Authorization', bearer).send({ title: 'تغيير ممنوع' }).expect(409);
    await http.put(path + '/questions').set('Authorization', bearer).send({ questions: [] }).expect(409);
    const list = await http.get('/api/exams').set('Authorization', bearer).expect(200);
    expect(list.body.some((e: { id: number }) => e.id === id)).toBe(true);
    const dbExam = await prisma.exam.findUniqueOrThrow({ where: { id } });
    expect(dbExam.totalPoints).toBe(7);
    expect(dbExam.code).toBe(published.body.code);
  }, 30000);
});
