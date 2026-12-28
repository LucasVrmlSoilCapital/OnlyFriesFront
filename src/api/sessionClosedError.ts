export class SessionClosedError extends Error {
  constructor() {
    super("This session is closed");
  }
}
