export class SessionUserMissingError extends Error {
  constructor() {
    super("SESSION_USER_MISSING");
    this.name = "SessionUserMissingError";
  }
}

async function isConfirmedMissing(
  userId: string,
  userExists: (id: string) => Promise<boolean>,
): Promise<boolean> {
  try {
    return !(await userExists(userId));
  } catch {
    return false;
  }
}

export async function assertSessionUserExists(
  userId: unknown,
  userExists: (id: string) => Promise<boolean>,
): Promise<void> {
  if (
    typeof userId === "string" &&
    (await isConfirmedMissing(userId, userExists))
  ) {
    throw new SessionUserMissingError();
  }
}
