import {
  BadRequestDomainException,
  ConflictDomainException,
  NotFoundDomainException,
} from '../../domain/exceptions/domain.exception.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaService } from '../database/prisma.service.js';
import { PrismaCourseRepository } from './prisma-course.repository.js';
import { PrismaEnrollmentRepository } from './prisma-enrollment.repository.js';
import { PrismaGroupRepository } from './prisma-group.repository.js';

function prismaKnownError(code: 'P2002' | 'P2003' | 'P2025') {
  return new Prisma.PrismaClientKnownRequestError(`Prisma ${code}`, {
    code,
    clientVersion: '7.0.0',
  });
}

describe('Prisma course & enrollment repository error mapping', () => {
  it('maps P2002 on course create and update to ConflictDomainException', async () => {
    const prisma = {
      course: {
        create: vi.fn().mockRejectedValue(prismaKnownError('P2002')),
        update: vi.fn().mockRejectedValue(prismaKnownError('P2002')),
        delete: vi.fn(),
      },
    } as unknown as PrismaService;
    const repo = new PrismaCourseRepository(prisma);

    await expect(
      repo.create({ code: 'CS301', title: 'SE II', description: null, instructorId: 1 }),
    ).rejects.toBeInstanceOf(ConflictDomainException);

    await expect(repo.update(10, { code: 'SE202' })).rejects.toBeInstanceOf(
      ConflictDomainException,
    );
  });

  it('maps P2025 and P2003 on course update and delete', async () => {
    const prisma = {
      course: {
        create: vi.fn(),
        update: vi.fn().mockRejectedValue(prismaKnownError('P2025')),
        delete: vi
          .fn()
          .mockRejectedValueOnce(prismaKnownError('P2025'))
          .mockRejectedValueOnce(prismaKnownError('P2003')),
      },
    } as unknown as PrismaService;
    const repo = new PrismaCourseRepository(prisma);

    await expect(repo.update(999, { title: 'Missing' })).rejects.toBeInstanceOf(
      NotFoundDomainException,
    );
    await expect(repo.delete(999)).rejects.toBeInstanceOf(NotFoundDomainException);
    await expect(repo.delete(10)).rejects.toBeInstanceOf(ConflictDomainException);
  });

  it('maps P2002 on enroll, P2025 on unenroll/assignGroup, and P2003 on assignGroup', async () => {
    const prisma = {
      enrollment: {
        create: vi.fn().mockRejectedValue(prismaKnownError('P2002')),
        update: vi
          .fn()
          .mockRejectedValueOnce(prismaKnownError('P2025'))
          .mockRejectedValueOnce(prismaKnownError('P2003')),
        delete: vi.fn().mockRejectedValue(prismaKnownError('P2025')),
      },
    } as unknown as PrismaService;
    const repo = new PrismaEnrollmentRepository(prisma);

    await expect(repo.enroll(10, 2)).rejects.toBeInstanceOf(ConflictDomainException);
    await expect(repo.unenroll(10, 2)).rejects.toBeInstanceOf(NotFoundDomainException);
    await expect(repo.assignGroup(10, 2, 100)).rejects.toBeInstanceOf(NotFoundDomainException);
    await expect(repo.assignGroup(10, 2, 200)).rejects.toBeInstanceOf(BadRequestDomainException);
  });

  it('maps P2002, P2003, and P2025 in PrismaGroupRepository', async () => {
    const prisma = {
      group: {
        create: vi.fn().mockRejectedValue(prismaKnownError('P2002')),
        update: vi
          .fn()
          .mockRejectedValueOnce(prismaKnownError('P2002'))
          .mockRejectedValueOnce(prismaKnownError('P2025')),
        delete: vi
          .fn()
          .mockRejectedValueOnce(prismaKnownError('P2003'))
          .mockRejectedValueOnce(prismaKnownError('P2025')),
      },
    } as unknown as PrismaService;
    const repo = new PrismaGroupRepository(prisma);

    await expect(
      repo.create({ courseId: 10, name: 'Group A', description: null }),
    ).rejects.toBeInstanceOf(ConflictDomainException);
    await expect(repo.update(10, 100, { name: 'Group B' })).rejects.toBeInstanceOf(
      ConflictDomainException,
    );
    await expect(repo.update(10, 999, { name: 'Group B' })).rejects.toBeInstanceOf(
      NotFoundDomainException,
    );
    await expect(repo.delete(10, 100)).rejects.toBeInstanceOf(ConflictDomainException);
    await expect(repo.delete(10, 999)).rejects.toBeInstanceOf(NotFoundDomainException);
  });

  it('rethrows unrelated errors unchanged', async () => {
    const unexpected = new Error('connection lost');
    const prisma = {
      course: {
        create: vi.fn().mockRejectedValue(unexpected),
        update: vi.fn(),
        delete: vi.fn(),
      },
    } as unknown as PrismaService;
    const repo = new PrismaCourseRepository(prisma);

    await expect(
      repo.create({ code: 'CS301', title: 'SE II', description: null, instructorId: 1 }),
    ).rejects.toBe(unexpected);
  });

  it('deleteIfNoAssessments locks the course row and blocks deletion when assessments exist', async () => {
    const tx = {
      $queryRaw: vi.fn().mockResolvedValueOnce([]).mockResolvedValue([{ id: 10 }]),
      exam: { count: vi.fn().mockResolvedValueOnce(1).mockResolvedValue(0) },
      question: { count: vi.fn().mockResolvedValue(0) },
      attempt: { count: vi.fn().mockResolvedValue(0) },
      course: { delete: vi.fn().mockResolvedValue(undefined) },
    };
    const prisma = {
      $transaction: vi.fn(async (callback: (client: typeof tx) => Promise<void>) => callback(tx)),
    } as unknown as PrismaService;
    const repo = new PrismaCourseRepository(prisma);

    await expect(repo.deleteIfNoAssessments(999)).rejects.toBeInstanceOf(NotFoundDomainException);
    await expect(repo.deleteIfNoAssessments(10)).rejects.toBeInstanceOf(ConflictDomainException);
    expect(tx.course.delete).not.toHaveBeenCalled();

    await expect(repo.deleteIfNoAssessments(10)).resolves.toBeUndefined();
    expect(tx.course.delete).toHaveBeenCalledWith({ where: { id: 10 } });
  });
});
