import { validateLearningFile } from './learning-file.rules.js';

function file(overrides: Partial<{ originalname: string; mimetype: string; size: number; buffer: Buffer }> = {}) {
  return { originalname: 'lesson.pdf', mimetype: 'application/pdf', size: 4, buffer: Buffer.from('%PDF-test'), ...overrides };
}

describe('Learning file validation', () => {
  it('accepts a valid PDF signature and supported MIME type', () => {
    expect(validateLearningFile(file())).toEqual({ extension: '.pdf', mimeType: 'application/pdf' });
  });

  it('rejects oversized, mismatched, and unsupported files', () => {
    expect(() => validateLearningFile(file({ size: 10 * 1024 * 1024 + 1 }))).toThrow();
    expect(() => validateLearningFile(file({ mimetype: 'text/plain' }))).toThrow();
    expect(() => validateLearningFile(file({ buffer: Buffer.from('not a pdf') }))).toThrow();
  });
});
