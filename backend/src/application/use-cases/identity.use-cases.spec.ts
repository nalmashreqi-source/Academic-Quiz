import { User } from '../../domain/entities/user.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  BadRequestDomainException,
  ConflictDomainException,
  NotFoundDomainException,
  UnauthorizedDomainException,
} from '../../domain/exceptions/domain.exception.js';
import type { UserRepository } from '../../domain/interfaces/user.repository.js';
import type { PasswordHasher } from '../interfaces/password-hasher.interface.js';
import { ChangePasswordUseCase } from './change-password.use-case.js';
import { GetUserByIdUseCase } from './get-user-by-id.use-case.js';
import { ListUsersUseCase } from './list-users.use-case.js';
import { UpdateProfileUseCase } from './update-profile.use-case.js';
import { UpdateUserRoleUseCase } from './update-user-role.use-case.js';
import { UpdateUserStatusUseCase } from './update-user-status.use-case.js';

function makeUser(overrides: Partial<ConstructorParameters<typeof User>[0]> = {}) {
  return new User({
    id: 1,
    email: 'user@university.edu',
    fullName: 'Ahmad Ali',
    passwordHash: 'salt:hashed',
    role: UserRole.STUDENT,
    isActive: true,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
    ...overrides,
  });
}

function makeDeps() {
  const users: UserRepository = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    findAll: vi.fn(),
    create: vi.fn(),
    updateProfile: vi.fn(),
    updatePassword: vi.fn(),
    updateRole: vi.fn(),
    updateStatus: vi.fn(),
  };
  const passwordHasher: PasswordHasher = {
    hash: vi.fn().mockResolvedValue('salt:new-hashed'),
    verify: vi.fn(),
  };
  return { users, passwordHasher };
}

describe('Extended Identity use cases (profile, password, admin users)', () => {
  it('updates user profile and rejects duplicate email', async () => {
    const { users } = makeDeps();
    vi.mocked(users.findById).mockResolvedValue(makeUser());
    vi.mocked(users.findByEmail).mockResolvedValue(null);
    vi.mocked(users.updateProfile).mockResolvedValue(
      makeUser({ fullName: 'Updated Name', email: 'new@university.edu' }),
    );

    const useCase = new UpdateProfileUseCase(users);
    const updated = await useCase.execute({
      userId: 1,
      fullName: ' Updated Name ',
      email: ' New@University.edu ',
    });
    expect(updated.email).toBe('new@university.edu');
    expect('passwordHash' in updated).toBe(false);

    vi.mocked(users.findByEmail).mockResolvedValue(makeUser({ id: 2, email: 'taken@university.edu' }));
    await expect(
      useCase.execute({ userId: 1, email: 'taken@university.edu' }),
    ).rejects.toBeInstanceOf(ConflictDomainException);
  });

  it('changes password only when current password is valid and new differs', async () => {
    const { users, passwordHasher } = makeDeps();
    vi.mocked(users.findById).mockResolvedValue(makeUser());
    const useCase = new ChangePasswordUseCase(users, passwordHasher);

    vi.mocked(passwordHasher.verify).mockResolvedValue(false);
    await expect(
      useCase.execute({ userId: 1, currentPassword: 'wrong', newPassword: 'NewPassword123' }),
    ).rejects.toBeInstanceOf(UnauthorizedDomainException);

    vi.mocked(passwordHasher.verify).mockResolvedValue(true);
    await expect(
      useCase.execute({ userId: 1, currentPassword: 'SamePassword1', newPassword: 'SamePassword1' }),
    ).rejects.toBeInstanceOf(BadRequestDomainException);

    await useCase.execute({
      userId: 1,
      currentPassword: 'OldPassword123',
      newPassword: 'NewPassword123',
    });
    expect(users.updatePassword).toHaveBeenCalledWith(1, 'salt:new-hashed');
  });

  it('lists users as PublicUser[] without passwordHash', async () => {
    const { users } = makeDeps();
    vi.mocked(users.findAll).mockResolvedValue([makeUser(), makeUser({ id: 2, role: UserRole.INSTRUCTOR })]);

    const useCase = new ListUsersUseCase(users);
    const result = await useCase.execute();
    expect(result).toHaveLength(2);
    expect(result.every((item) => !('passwordHash' in item))).toBe(true);
  });

  it('prevents admin from changing own role or deactivating self', async () => {
    const { users } = makeDeps();
    const roleUseCase = new UpdateUserRoleUseCase(users);
    const statusUseCase = new UpdateUserStatusUseCase(users);

    await expect(
      roleUseCase.execute({ targetUserId: 1, actorId: 1, role: UserRole.STUDENT }),
    ).rejects.toBeInstanceOf(BadRequestDomainException);

    await expect(
      statusUseCase.execute({ targetUserId: 1, actorId: 1, isActive: false }),
    ).rejects.toBeInstanceOf(BadRequestDomainException);
  });

  it('allows admin to update another user role and status', async () => {
    const { users } = makeDeps();
    vi.mocked(users.findById).mockResolvedValue(makeUser({ id: 2 }));
    vi.mocked(users.updateRole).mockResolvedValue(makeUser({ id: 2, role: UserRole.INSTRUCTOR }));
    vi.mocked(users.updateStatus).mockResolvedValue(makeUser({ id: 2, isActive: false }));

    const roleUseCase = new UpdateUserRoleUseCase(users);
    const updatedRole = await roleUseCase.execute({
      targetUserId: 2,
      actorId: 1,
      role: UserRole.INSTRUCTOR,
    });
    expect(updatedRole.role).toBe(UserRole.INSTRUCTOR);

    const statusUseCase = new UpdateUserStatusUseCase(users);
    const updatedStatus = await statusUseCase.execute({
      targetUserId: 2,
      actorId: 1,
      isActive: false,
    });
    expect(updatedStatus.isActive).toBe(false);
  });

  it('rejects profile updates and password changes for inactive users or blank names', async () => {
    const { users, passwordHasher } = makeDeps();
    vi.mocked(users.findById).mockResolvedValue(makeUser({ isActive: false }));

    const profileUseCase = new UpdateProfileUseCase(users);
    await expect(
      profileUseCase.execute({ userId: 1, fullName: 'Valid Name' }),
    ).rejects.toBeInstanceOf(UnauthorizedDomainException);

    const passwordUseCase = new ChangePasswordUseCase(users, passwordHasher);
    await expect(
      passwordUseCase.execute({
        userId: 1,
        currentPassword: 'OldPassword123',
        newPassword: 'NewPassword123',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedDomainException);

    vi.mocked(users.findById).mockResolvedValue(makeUser({ isActive: true }));
    await expect(
      profileUseCase.execute({ userId: 1, fullName: '   ' }),
    ).rejects.toBeInstanceOf(BadRequestDomainException);
  });

  it('returns inactive users in GetUserByIdUseCase and throws 404 when missing', async () => {
    const { users } = makeDeps();
    const useCase = new GetUserByIdUseCase(users);

    vi.mocked(users.findById).mockResolvedValue(makeUser({ id: 7, isActive: false }));
    const user = await useCase.execute(7);
    expect(user.id).toBe(7);
    expect(user.isActive).toBe(false);
    expect('passwordHash' in user).toBe(false);

    vi.mocked(users.findById).mockResolvedValue(null);
    await expect(useCase.execute(999)).rejects.toBeInstanceOf(NotFoundDomainException);
  });
});
