export class ScoreRefusedError extends Error {
  constructor() {
    super("This score is refused");
  }
}
