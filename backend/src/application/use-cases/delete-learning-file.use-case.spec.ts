import { UserRole } from '../../domain/enums/user-role.enum.js';
import { ForbiddenDomainException } from '../../domain/exceptions/domain.exception.js';
import { DeleteLearningFileUseCase } from './delete-learning-file.use-case.js';

describe('DeleteLearningFileUseCase', () => {
  const file = { id: 7, courseId: 3, storageKey: 'file.pdf' };
  const course = { isOwnedBy: (userId: number) => userId === 11 };

  function setup() {
    const files = { findById: vi.fn().mockResolvedValue(file), delete: vi.fn().mockResolvedValue(undefined) };
    const storage = { remove: vi.fn().mockResolvedValue(undefined) };
    const courses = { findById: vi.fn().mockResolvedValue(course) };
    return { useCase: new DeleteLearningFileUseCase(files as never, storage as never, courses as never), files, storage, courses };
  }

  it('removes only the authorized file from storage and the repository', async () => {
    const { useCase, files, storage } = setup();
    await useCase.execute(file.id, 11, UserRole.INSTRUCTOR);
    expect(storage.remove).toHaveBeenCalledWith(file.storageKey);
    expect(files.delete).toHaveBeenCalledWith(file.id);
  });

  it('rejects an instructor who does not own the file course', async () => {
    const { useCase, files, storage } = setup();
    await expect(useCase.execute(file.id, 99, UserRole.INSTRUCTOR)).rejects.toBeInstanceOf(ForbiddenDomainException);
    expect(storage.remove).not.toHaveBeenCalled();
    expect(files.delete).not.toHaveBeenCalled();
  });

  it('does not delete the database record when storage deletion fails', async () => {
    const { useCase, files, storage } = setup();
    storage.remove.mockRejectedValue(new Error('storage unavailable'));
    await expect(useCase.execute(file.id, 11, UserRole.INSTRUCTOR)).rejects.toThrow('storage unavailable');
    expect(files.delete).not.toHaveBeenCalled();
  });
});
