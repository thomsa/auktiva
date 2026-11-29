/**
 * Files the setup wizard writes that hold secrets (.env and its backups).
 */

import * as fs from "node:fs";

/** Owner read and write only. */
export const PRIVATE_FILE_MODE = 0o600;

/**
 * Write a file that only its owner can read.
 *
 * The `mode` option only applies when the file is created, so an existing
 * file is tightened before the new content is written. Windows ignores
 * POSIX modes apart from the read-only flag.
 */
export function writePrivateFile(
  filePath: string,
  content: string | Buffer,
): void {
  if (fs.existsSync(filePath)) fs.chmodSync(filePath, PRIVATE_FILE_MODE);
  fs.writeFileSync(filePath, content, { mode: PRIVATE_FILE_MODE });
  // Also covers a file created between the check and the write.
  fs.chmodSync(filePath, PRIVATE_FILE_MODE);
}

/** Copy a file into a new private file, whatever the source's mode. */
export function copyToPrivateFile(source: string, destination: string): void {
  writePrivateFile(destination, fs.readFileSync(source));
}
