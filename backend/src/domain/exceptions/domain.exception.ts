export type DomainErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT';

export class DomainException extends Error {
  constructor(
    message: string,
    readonly code: DomainErrorCode,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class BadRequestDomainException extends DomainException {
  constructor(message: string) {
    super(message, 'BAD_REQUEST');
  }
}

export class UnauthorizedDomainException extends DomainException {
  constructor(message = 'Invalid credentials') {
    super(message, 'UNAUTHORIZED');
  }
}

export class ForbiddenDomainException extends DomainException {
  constructor(message = 'You do not have permission to perform this action') {
    super(message, 'FORBIDDEN');
  }
}

export class NotFoundDomainException extends DomainException {
  constructor(message = 'Resource not found') {
    super(message, 'NOT_FOUND');
  }
}

export class ConflictDomainException extends DomainException {
  constructor(message: string) {
    super(message, 'CONFLICT');
  }
}
