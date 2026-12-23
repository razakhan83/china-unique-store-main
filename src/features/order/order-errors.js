/** An error whose message is written for the person using the screen, so an action may return it. */
export class ExpectedError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ExpectedError';
  }
}
