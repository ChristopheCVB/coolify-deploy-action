import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { startCoolifyMock } from "./coolify-mock.mjs";

const token = 'test-coolify-token-with-"quote"';
const directory = mkdtempSync(join(tmpdir(), "coolify-deploy-test-"));
let mock;
let respond;

beforeAll(async () => {
  mock = await startCoolifyMock(directory, (request) => respond(request));
});

beforeEach(() => {
  mock.requests.length = 0;
  respond = () => ({
    status: 200,
    body: {
      deployments: [{ message: "Deployment request queued", deployment_uuid: "deployment-1" }],
    },
  });
});

afterAll(async () => {
  await mock?.close();
  rmSync(directory, { recursive: true, force: true });
});

async function runAction(inputs) {
  const entryPoint = new URL("../dist/index.js", import.meta.url);
  const inputEnv = { token, domain: mock.domain, ...inputs };
  const child = spawn(process.execPath, [fileURLToPath(entryPoint)], {
    env: {
      ...process.env,
      NODE_EXTRA_CA_CERTS: mock.ca,
      ...Object.fromEntries(
        Object.entries(inputEnv).map(([name, value]) => [`INPUT_${name.toUpperCase()}`, value]),
      ),
    },
  });
  let logs = "";
  child.stdout.setEncoding("utf8").on("data", (chunk) => {
    logs += chunk;
  });
  child.stderr.setEncoding("utf8").on("data", (chunk) => {
    logs += chunk;
  });
  const [code] = await once(child, "close");
  return { code, logs };
}

test("triggers a deployment for a list of UUIDs without looking up status", async () => {
  const result = await runAction({ uuid: "resource-1,resource-2" });

  expect(result.code, result.logs).toBe(0);
  expect(result.logs).toContain("Deployment request queued");
  expect(result.logs).not.toContain(token);
  expect(mock.requests).toHaveLength(1);
  const [request] = mock.requests;
  expect(request.method).toBe("POST");
  expect(request.url.pathname).toBe("/api/v1/deploy");
  expect(Object.fromEntries(request.url.searchParams)).toEqual({
    uuid: "resource-1,resource-2",
    force: "0",
  });
  expect(request.headers.authorization).toBe(`Bearer ${token}`);
  expect(request.body).toBe("{}");
});

test("triggers a forced deployment for a list of tags", async () => {
  const result = await runAction({ tag: "release/1+stable,release/2&test", force: "true" });

  expect(result.code, result.logs).toBe(0);
  expect(mock.requests).toHaveLength(1);
  expect(Object.fromEntries(mock.requests[0].url.searchParams)).toEqual({
    force: "1",
    tag: "release/1+stable,release/2&test",
  });
});

test("triggers a pull request preview for an application UUID", async () => {
  const result = await runAction({ uuid: "preview-resource", pr: "123", force: "false" });

  expect(result.code, result.logs).toBe(0);
  expect(mock.requests).toHaveLength(1);
  expect(Object.fromEntries(mock.requests[0].url.searchParams)).toEqual({
    force: "0",
    uuid: "preview-resource",
    pr: "123",
  });
});

test.each([
  ["no selector", {}, "Provide either uuid or tag"],
  ["UUID and tag", { uuid: "resource-1", tag: "release" }, "Cannot use both uuid and tag"],
  ["PR without UUID", { pr: "123" }, "Pull request deployments require uuid"],
  ["PR and tag", { pr: "123", tag: "release" }, "Cannot use both tag and pr"],
])("rejects %s before contacting Coolify", async (_selection, inputs, error) => {
  const result = await runAction(inputs);

  expect(result.code, result.logs).toBe(1);
  expect(result.logs).toContain(error);
  expect(mock.requests).toHaveLength(0);
});

test("reports a rejected trigger without logging its token", async () => {
  respond = () => ({
    status: 401,
    body: { error: "Token cannot deploy this resource", authorization: `Bearer ${token}` },
  });

  const result = await runAction({ uuid: "resource-1" });

  expect(result.code, result.logs).toBe(1);
  expect(result.logs).toContain("HTTP status: 401");
  expect(result.logs).toContain("Token cannot deploy this resource");
  expect(result.logs).not.toContain(token);
  expect(result.logs).not.toContain(JSON.stringify(token).slice(1, -1));
  expect(mock.requests).toHaveLength(1);
});
