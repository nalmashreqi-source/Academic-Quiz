import { User } from '../../domain/entities/user.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  BadRequestDomainException,
  ConflictDomainException,
  UnauthorizedDomainException,
} from '../../domain/exceptions/domain.exception.js';
import type { UserRepository } from '../../domain/interfaces/user.repository.js';
import type { PasswordHasher } from '../interfaces/password-hasher.interface.js';
import type { TokenService } from '../interfaces/token-service.interface.js';
import { GetCurrentUserUseCase } from './get-current-user.use-case.js';
import { LoginUseCase } from './login.use-case.js';
import { RegisterUseCase } from './register.use-case.js';

function makeUser(overrides: Partial<ConstructorParameters<typeof User>[0]> = {}) {
  return new User({
    id: 1,
    email: 'student@university.edu',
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
    hash: vi.fn().mockResolvedValue('salt:hashed'),
    verify: vi.fn(),
  };
  const tokenService: TokenService = {
    signAccessToken: vi.fn().mockResolvedValue('signed-jwt-token'),
    verifyAccessToken: vi.fn(),
  };
  return { users, passwordHasher, tokenService };
}

describe('Auth use cases (FR-01, NFR-03, TC-01, TC-02)', () => {
  it('registers a new student and returns a JWT without passwordHash', async () => {
    const { users, passwordHasher, tokenService } = makeDeps();
    vi.mocked(users.findByEmail).mockResolvedValue(null);
    vi.mocked(users.create).mockResolvedValue(makeUser());

    const useCase = new RegisterUseCase(users, passwordHasher, tokenService);
    const result = await useCase.execute({
      email: 'Student@University.edu ',
      fullName: ' Ahmad Ali ',
      password: 'StrongPassword123',
    });

    expect(users.create).toHaveBeenCalledWith({
      email: 'student@university.edu',
      fullName: 'Ahmad Ali',
      passwordHash: 'salt:hashed',
      role: UserRole.STUDENT,
    });
    expect(result.accessToken).toBe('signed-jwt-token');
    expect('passwordHash' in result.user).toBe(false);
  });

  it('rejects duplicate email registration', async () => {
    const { users, passwordHasher, tokenService } = makeDeps();
    vi.mocked(users.findByEmail).mockResolvedValue(makeUser());

    const useCase = new RegisterUseCase(users, passwordHasher, tokenService);
    await expect(
      useCase.execute({
        email: 'student@university.edu',
        fullName: 'Ahmad Ali',
        password: 'StrongPassword123',
      }),
    ).rejects.toBeInstanceOf(ConflictDomainException);
  });

  it('rejects self-registration as ADMIN', async () => {
    const { users, passwordHasher, tokenService } = makeDeps();
    const useCase = new RegisterUseCase(users, passwordHasher, tokenService);

    await expect(
      useCase.execute({
        email: 'admin@university.edu',
        fullName: 'Fake Admin',
        password: 'StrongPassword123',
        role: UserRole.ADMIN,
      }),
    ).rejects.toBeInstanceOf(BadRequestDomainException);
  });

  it('rejects whitespace-only fullName on registration', async () => {
    const { users, passwordHasher, tokenService } = makeDeps();
    const useCase = new RegisterUseCase(users, passwordHasher, tokenService);

    await expect(
      useCase.execute({
        email: 'student@university.edu',
        fullName: '   ',
        password: 'StrongPassword123',
      }),
    ).rejects.toBeInstanceOf(BadRequestDomainException);
  });

  it('logs in with valid credentials (TC-01)', async () => {
    const { users, passwordHasher, tokenService } = makeDeps();
    vi.mocked(users.findByEmail).mockResolvedValue(makeUser());
    vi.mocked(passwordHasher.verify).mockResolvedValue(true);

    const useCase = new LoginUseCase(users, passwordHasher, tokenService);
    const result = await useCase.execute({
      email: 'student@university.edu',
      password: 'StrongPassword123',
    });

    expect(result.accessToken).toBe('signed-jwt-token');
    expect(result.user.email).toBe('student@university.edu');
  });

  it('verifies against a dummy hash when email does not exist (timing-safe login)', async () => {
    const { users, passwordHasher, tokenService } = makeDeps();
    vi.mocked(users.findByEmail).mockResolvedValue(null);
    vi.mocked(passwordHasher.verify).mockResolvedValue(false);

    const useCase = new LoginUseCase(users, passwordHasher, tokenService);
    await expect(
      useCase.execute({
        email: 'unknown@university.edu',
        password: 'AnyPassword123',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedDomainException);

    expect(passwordHasher.verify).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid password on login (TC-02)', async () => {
    const { users, passwordHasher, tokenService } = makeDeps();
    vi.mocked(users.findByEmail).mockResolvedValue(makeUser());
    vi.mocked(passwordHasher.verify).mockResolvedValue(false);

    const useCase = new LoginUseCase(users, passwordHasher, tokenService);
    await expect(
      useCase.execute({
        email: 'student@university.edu',
        password: 'WrongPassword',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedDomainException);
  });

  it('rejects inactive user on login', async () => {
    const { users, passwordHasher, tokenService } = makeDeps();
    vi.mocked(users.findByEmail).mockResolvedValue(makeUser({ isActive: false }));
    vi.mocked(passwordHasher.verify).mockResolvedValue(true);

    const useCase = new LoginUseCase(users, passwordHasher, tokenService);
    await expect(
      useCase.execute({
        email: 'student@university.edu',
        password: 'StrongPassword123',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedDomainException);
  });

  it('returns public profile for active user in GetCurrentUserUseCase', async () => {
    const { users } = makeDeps();
    vi.mocked(users.findById).mockResolvedValue(makeUser());

    const useCase = new GetCurrentUserUseCase(users);
    const profile = await useCase.execute(1);

    expect(profile.id).toBe(1);
    expect('passwordHash' in profile).toBe(false);
  });
});
