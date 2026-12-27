export class PaidOrderLockedError extends Error {
  constructor() {
    super("This order is paid");
  }
}
