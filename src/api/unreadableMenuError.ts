export class UnreadableMenuError extends Error {
  constructor() {
    super("This menu cannot be read");
  }
}
