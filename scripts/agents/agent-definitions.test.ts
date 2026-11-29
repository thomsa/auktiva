import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

interface AgentDefinition {
  name: string;
  description: string;
  instructions: string;
}

const CLAUDE_AGENTS_DIR = ".claude/agents";
const CODEX_AGENTS_DIR = ".codex/agents";

function readNormalized(path: string): string {
  return readFileSync(path, "utf8").replace(/\r\n/g, "\n");
}

function listAgentNames(directory: string, extension: string): string[] {
  return readdirSync(directory)
    .filter((file) => file.endsWith(extension))
    .map((file) => file.slice(0, -extension.length))
    .sort();
}

function readClaudeAgent(name: string): AgentDefinition {
  const text = readNormalized(join(CLAUDE_AGENTS_DIR, `${name}.md`));
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  assert.ok(match, `${name}.md needs YAML frontmatter`);
  const [, frontmatter, body] = match;
  const readField = (field: string) =>
    frontmatter.match(new RegExp(`^${field}: (.*)$`, "m"))?.[1] ?? "";
  return {
    name: readField("name"),
    description: readField("description"),
    instructions: body.trim(),
  };
}

function readCodexAgent(name: string): AgentDefinition {
  const text = readNormalized(join(CODEX_AGENTS_DIR, `${name}.toml`));
  const readString = (field: string) =>
    text.match(new RegExp(`^${field} = "(.*)"$`, "m"))?.[1] ?? "";
  const instructions =
    text.match(/^developer_instructions = """\n([\s\S]*?)\n"""/m)?.[1] ?? "";
  return {
    name: readString("name"),
    description: readString("description"),
    instructions: instructions.trim(),
  };
}

const claudeAgentNames = listAgentNames(CLAUDE_AGENTS_DIR, ".md");

test("Claude and Codex define the same agents", () => {
  assert.deepEqual(listAgentNames(CODEX_AGENTS_DIR, ".toml"), claudeAgentNames);
});

for (const name of claudeAgentNames) {
  test(`${name} has identical Claude and Codex definitions`, () => {
    const claudeAgent = readClaudeAgent(name);
    assert.equal(claudeAgent.name, name);
    assert.ok(claudeAgent.description, `${name} needs a description`);
    assert.ok(claudeAgent.instructions, `${name} needs instructions`);
    assert.deepEqual(readCodexAgent(name), claudeAgent);
  });
}
