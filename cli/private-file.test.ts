import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import test, { type TestContext } from "node:test";
import {
  PRIVATE_FILE_MODE,
  copyToPrivateFile,
  writePrivateFile,
} from "./private-file";

// Windows has no POSIX permission bits beyond the read-only flag.
const posix = process.platform !== "win32";

function tempDir(t: TestContext) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "auktiva-env-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function mode(file: string) {
  return fs.statSync(file).mode & 0o777;
}

test("a new .env is created owner-only", (t) => {
  const file = path.join(tempDir(t), ".env");
  writePrivateFile(file, 'AUTH_SECRET="s"\n');

  assert.equal(fs.readFileSync(file, "utf8"), 'AUTH_SECRET="s"\n');
  if (posix) assert.equal(mode(file), PRIVATE_FILE_MODE);
});

test("an existing world-readable .env is tightened and replaced", (t) => {
  const file = path.join(tempDir(t), ".env");
  fs.writeFileSync(file, "OLD=1\n");
  fs.chmodSync(file, 0o644);

  writePrivateFile(file, "NEW=1\n");

  assert.equal(fs.readFileSync(file, "utf8"), "NEW=1\n");
  if (posix) assert.equal(mode(file), PRIVATE_FILE_MODE);
});

test("a backup of a world-readable .env is owner-only", (t) => {
  const dir = tempDir(t);
  const source = path.join(dir, ".env");
  const backup = path.join(dir, ".env.backup.1");
  fs.writeFileSync(source, "SECRET=1\n");
  fs.chmodSync(source, 0o644);

  copyToPrivateFile(source, backup);

  assert.equal(fs.readFileSync(backup, "utf8"), "SECRET=1\n");
  if (posix) assert.equal(mode(backup), PRIVATE_FILE_MODE);
});
