import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { getAbsolutePublicUrl, getPublicUrl } from "@/lib/storage";

const savedProvider = process.env.STORAGE_PROVIDER;

afterEach(() => {
  if (savedProvider === undefined) delete process.env.STORAGE_PROVIDER;
  else process.env.STORAGE_PROVIDER = savedProvider;
});

test("a local image path becomes an upload URL", () => {
  delete process.env.STORAGE_PROVIDER;
  assert.equal(
    getPublicUrl("cmx2ft/photo.jpg"),
    "/api/uploads/images/cmx2ft/photo.jpg",
  );
});

test("an absolute public URL joins the app URL with one slash", () => {
  delete process.env.STORAGE_PROVIDER;
  for (const appUrl of ["http://localhost:3127", "http://localhost:3127/"]) {
    assert.equal(
      getAbsolutePublicUrl("cmx2ft/photo.jpg", appUrl),
      "http://localhost:3127/api/uploads/images/cmx2ft/photo.jpg",
    );
  }
});

test("an image that already has a full URL is kept as it is", () => {
  assert.equal(
    getAbsolutePublicUrl("https://cdn.example.test/a.jpg", "http://app.test"),
    "https://cdn.example.test/a.jpg",
  );
});
