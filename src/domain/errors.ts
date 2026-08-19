export class BookingConflictError extends Error { constructor() { super('This cluster was just booked for part of that time. Please choose another slot.'); this.name = 'BookingConflictError' } }
export class UnauthorizedError extends Error { constructor(message = 'You can only cancel your own bookings.') { super(message); this.name = 'UnauthorizedError' } }
export class BackendUnavailableError extends Error { constructor(message = "BENCH couldn't reach the booking server. Please try again.") { super(message); this.name = 'BackendUnavailableError' } }
export class InvalidCredentialsError extends Error { constructor() { super('Name or BENCH PIN is incorrect.'); this.name = 'InvalidCredentialsError' } }
export class AccountNotConfiguredError extends Error { constructor() { super('Your BENCH account is not configured yet. Please contact the BENCH administrator.'); this.name = 'AccountNotConfiguredError' } }
export class InactiveUserError extends Error { constructor() { super('Your BENCH access is currently disabled.'); this.name = 'InactiveUserError' } }
export class ValidationError extends Error { constructor(message: string) { super(message); this.name = 'ValidationError' } }
