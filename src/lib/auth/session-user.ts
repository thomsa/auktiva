export class SessionUserMissingError extends Error {
  constructor() {
    super("SESSION_USER_MISSING");
    this.name = "SessionUserMissingError";
  }
}

export async function assertSessionUserExists(
  userId: unknown,
  userExists: (id: string) => Promise<boolean>,
): Promise<void> {
  if (typeof userId === "string" && !(await userExists(userId))) {
    throw new SessionUserMissingError();
  }
}
