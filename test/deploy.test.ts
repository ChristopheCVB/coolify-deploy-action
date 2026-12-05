import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { startCoolifyMock, type MockRoutes } from "./coolify-mock.ts";

const token = 'test-coolify-token-with-"quote"';
const directory = mkdtempSync(join(tmpdir(), "coolify-deploy-test-"));
const defaultRoutes = {
  "POST /deploy": () => ({
    status: 200,
    body: { deployments: [{ message: "Deployment request queued", deployment_uuid: "deployment-1" }] },
  }),
  "GET /deployments/{uuid}": () => ({ status: 404, body: { message: "Unexpected deployment lookup" } }),
} satisfies MockRoutes;
const routes: MockRoutes = { ...defaultRoutes };
let mock: Awaited<ReturnType<typeof startCoolifyMock>>;

beforeAll(async () => {
  mock = await startCoolifyMock(directory, routes);
});

beforeEach(() => {
  mock.requests.length = 0;
  Object.assign(routes, defaultRoutes);
});

afterAll(async () => {
  await mock?.close();
  rmSync(directory, { recursive: true, force: true });
});

async function runAction(inputs: Record<string, string>) {
  const entryPoint = new URL("../dist/index.js", import.meta.url);
  const inputEnv = { token, domain: mock.domain, ...inputs };
  const child = spawn(process.execPath, [fileURLToPath(entryPoint)], {
    timeout: 4_000,
    env: {
      ...process.env,
      NODE_EXTRA_CA_CERTS: mock.ca,
      ...Object.fromEntries(Object.entries(inputEnv).map(([name, value]) => [`INPUT_${name.toUpperCase()}`, value])),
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
  expect(request.headers.host).toBe(mock.domain);
  expect(Object.fromEntries(request.url.searchParams)).toEqual({
    uuid: "resource-1,resource-2",
    force: "false",
  });
  expect(request.headers.authorization).toBe(`Bearer ${token}`);
  expect(request.body).toBe("");
});

test.each(["true", "1", "TrUe", "ON", "YeS"])("triggers a forced deployment for a list of tags with force=%s", async (force) => {
  const result = await runAction({ tag: "release/1+stable,release/2&test", force });

  expect(result.code, result.logs).toBe(0);
  expect(mock.requests).toHaveLength(1);
  expect(Object.fromEntries(mock.requests[0].url.searchParams)).toEqual({
    force: "true",
    tag: "release/1+stable,release/2&test",
  });
});

test.each([
  ["1", "1"],
  ["00123", "123"],
  ["2147483647", "2147483647"],
])("triggers pull request preview %s for an application UUID", async (pr, expectedPr) => {
  const result = await runAction({ uuid: "preview-resource", pr, force: "false" });

  expect(result.code, result.logs).toBe(0);
  expect(mock.requests).toHaveLength(1);
  expect(Object.fromEntries(mock.requests[0].url.searchParams)).toEqual({
    force: "false",
    uuid: "preview-resource",
    pr: expectedPr,
  });
});

test.each([
  ["no selector", {}, "Provide either uuid or tag"],
  ["UUID and tag", { uuid: "resource-1", tag: "release" }, "Cannot use both uuid and tag"],
  ["PR without UUID", { pr: "123" }, "Pull request deployments require uuid"],
  ["PR and tag", { pr: "123", tag: "release" }, "Cannot use both tag and pr"],
] satisfies Array<[string, Record<string, string>, string]>)("rejects %s before contacting Coolify", async (_selection, inputs, error) => {
  const result = await runAction(inputs);

  expect(result.code, result.logs).toBe(1);
  expect(result.logs).toContain(error);
  expect(mock.requests).toHaveLength(0);
});

test.each(["invalid", "1.5", "1e2", "0", "-1", "2147483648"])("rejects pull request number %s before contacting Coolify", async (pr) => {
  const result = await runAction({ uuid: "preview-resource", pr });

  expect(result.code, result.logs).toBe(1);
  expect(result.logs).toContain("pr must be a decimal integer from 1 to 2147483647");
  expect(mock.requests).toHaveLength(0);
});

test("reports a rejected trigger without logging its token", async () => {
  routes["POST /deploy"] = () => ({
    outsideContract: { status: 401, body: { error: "Token cannot deploy this resource", authorization: `Bearer ${token}` } },
  });

  const result = await runAction({ uuid: "resource-1" });

  expect(result.code, result.logs).toBe(1);
  expect(result.logs).toContain("HTTP status: 401");
  expect(result.logs).toContain("Token cannot deploy this resource");
  expect(result.logs).not.toContain(token);
  expect(result.logs).not.toContain(JSON.stringify(token).slice(1, -1));
  expect(mock.requests).toHaveLength(1);
});

test("reports the rejected trigger's HTTP status when the response body is interrupted", async () => {
  routes["POST /deploy"] = () => ({ outsideContract: { status: 503, interruptBody: true } });

  const result = await runAction({ uuid: "resource-1" });

  expect(result.code, result.logs).toBe(1);
  expect(result.logs).toContain("Deployment request failed with HTTP status: 503");
  expect(mock.requests).toHaveLength(1);
});

test("accepts a trigger-only HTTP 200 response when the body is interrupted", async () => {
  routes["POST /deploy"] = () => ({ outsideContract: { status: 200, interruptBody: true } });

  const result = await runAction({ uuid: "resource-1" });

  expect(result.code, result.logs).toBe(0);
  expect(result.logs).toContain("Response status: 200");
  expect(result.logs).toContain("Response body: [unavailable]");
  expect(mock.requests).toHaveLength(1);
});

test("accepts trigger-only HTTP 200 when its response body stalls", async () => {
  routes["POST /deploy"] = () => ({ status: 200, body: {}, bodyDelay: 2_000 });

  const result = await runAction({ uuid: "resource-1" });

  expect(result.code, result.logs).toBe(0);
  expect(result.logs).toContain("Response body: [unavailable]");
  expect(mock.requests).toHaveLength(1);
});

test.each([
  { description: "no documented array", deployments: undefined },
  { description: "a malformed documented array", deployments: { message: "Invalid deployment list" } },
])("waits for application deployments returned by a tag trigger with $description", async ({ deployments }) => {
  routes["POST /deploy"] = () => ({
    // Coolify v4.7.10 returns details for tag deployments.
    outsideContract: {
      status: 200,
      body: {
        message: ["Tag deployment queued"],
        deployments,
        details: [{ resource_uuid: "resource-1", deployment_uuid: "deployment-1" }],
      },
    },
  });
  routes["GET /deployments/{uuid}"] = () => ({ status: 200, body: { status: "finished", application_name: "Tagged application" } });

  const result = await runAction({ tag: "release", waitForDeploy: "true" });

  expect(result.code, result.logs).toBe(0);
  expect(result.logs).toContain("Tag deployment queued");
  expect(result.logs).toContain("Deployment Tagged application completed successfully");
  expect(result.logs).toContain("All 1 deployment(s) completed successfully");
  expect(mock.requests.map(({ method, url }) => `${method} ${url.pathname}`)).toEqual(["POST /api/v1/deploy", "GET /api/v1/deployments/deployment-1"]);
  expect(mock.requests[1].url.search).toBe("");
  expect(mock.requests[1].headers.authorization).toBe(`Bearer ${token}`);
});

test("keeps polling only pending deployment UUIDs through unsuccessful lookups and unknown statuses", async () => {
  const secondDeployment = [
    { outsideContract: { status: 503, body: { message: "Try again" } } },
    { outsideContract: { status: 200, body: { status: 7, application_name: "Second application" } } },
    { status: 200, body: { status: "unknown-to-this-action" } },
    { status: 200, body: { status: "queued" } },
    { outsideContract: { status: 200, body: { status: "finished", application_name: 7 } } },
  ] satisfies Awaited<ReturnType<MockRoutes["GET /deployments/{uuid}"]>>[];
  routes["POST /deploy"] = () => ({
    outsideContract: {
      status: 200,
      body: {
        deployments: [
          { deployment_uuid: "deployment-1" },
          { deployment_uuid: "deployment-2" },
          { message: "Service restart requested" },
          { deployment_uuid: 7 },
          { deployment_uuid: "0" },
          { deployment_uuid: "." },
          { deployment_uuid: ".." },
          { deployment_uuid: "\ud800" },
        ],
        details: [null, { deployment_uuid: "  " }, { deployment_uuid: "deployment-1" }, { deployment_uuid: "deployment-3" }],
      },
    },
  });
  routes["GET /deployments/{uuid}"] = ({ url }) =>
    url.pathname.endsWith("/deployment-2") ? (secondDeployment.shift() ?? { status: 400, body: {} }) : { status: 200, body: { status: "successful" } };

  const result = await runAction({
    uuid: "resource-1,resource-2",
    waitForDeploy: "true",
    interval: "0.01",
    timeout: "2",
  });

  expect(result.code, result.logs).toBe(0);
  expect(result.logs).toContain("Deployment deployment-1 completed successfully");
  expect(result.logs).toContain("Deployment progress: 2 of 3 completed");
  expect(result.logs).toContain("HTTP 503");
  expect(result.logs).toContain("Deployment Second application status: unknown");
  expect(result.logs).toContain("unknown-to-this-action");
  expect(result.logs).toContain("queued");
  expect(result.logs).toContain("Deployment deployment-2 completed successfully");
  expect(result.logs).toContain("All 3 deployment(s) completed successfully");
  expect(mock.requests.map(({ url }) => url.pathname)).toEqual([
    "/api/v1/deploy",
    "/api/v1/deployments/deployment-1",
    "/api/v1/deployments/deployment-2",
    "/api/v1/deployments/deployment-3",
    ...Array(4).fill("/api/v1/deployments/deployment-2"),
  ]);
});

test.each(["failed", "cancelled", "cancelled-by-user", "skipped"])("stops immediately when a deployment is %s", async (status) => {
  let firstLookup = true;
  routes["POST /deploy"] = () => ({
    status: 200,
    body: { deployments: [{ deployment_uuid: "deployment-1" }, { deployment_uuid: "deployment-2" }] },
  });
  routes["GET /deployments/{uuid}"] = () => {
    if (!firstLookup) return { status: 200, body: { status: "finished" } };
    firstLookup = false;
    return { status: 200, body: { status, application_name: `App ${token}\n::warning::mock` } };
  };

  const result = await runAction({
    uuid: "resource-1,resource-2",
    waitForDeploy: "true",
    interval: "0.01",
  });

  expect(result.code, result.logs).toBe(1);
  expect(result.logs).toContain(`Deployment App [redacted]\\n::warning::mock failed with status: ${status}`);
  expect(result.logs).not.toContain(token);
  expect(mock.requests).toHaveLength(2);
});

test("fails waiting when Coolify only returns deployment messages", async () => {
  routes["POST /deploy"] = () => ({ outsideContract: { status: 200, body: { message: ["Service restart requested"] } } });

  const result = await runAction({ tag: "release", waitForDeploy: "true" });

  expect(result.code, result.logs).toBe(1);
  expect(result.logs).toContain("Service restart requested");
  expect(result.logs).toContain("no trackable deployment UUIDs");
  expect(mock.requests).toHaveLength(1);
});

test("starts the wait after trigger acceptance and pauses a full interval after an unfinished round", async () => {
  const lookups: number[] = [];
  routes["POST /deploy"] = async () => {
    await sleep(900);
    return defaultRoutes["POST /deploy"]();
  };
  routes["GET /deployments/{uuid}"] = () => {
    lookups.push(performance.now());
    return lookups.length === 1 ? { status: 200, body: { status: "in_progress" }, bodyDelay: 150 } : { status: 200, body: { status: "finished" } };
  };

  const result = await runAction({
    uuid: "resource-1",
    waitForDeploy: "true",
    interval: "0.2",
    timeout: "0.8",
  });

  expect(result.code, result.logs).toBe(0);
  expect(lookups).toHaveLength(2);
  // Allow for millisecond timer rounding. The first lookup took at least 150 ms.
  expect(lookups[1] - lookups[0]).toBeGreaterThanOrEqual(345);
});

test("fails at the deadline when a status lookup sends headers but stalls reading the body", async () => {
  let lookupStarted = 0;
  routes["GET /deployments/{uuid}"] = () => {
    lookupStarted = performance.now();
    return { status: 200, body: { status: "finished" }, bodyDelay: 1_500 };
  };

  const result = await runAction({ uuid: "resource-1", waitForDeploy: "true", timeout: "0.5" });
  const lookupTime = performance.now() - lookupStarted;

  expect(result.code, result.logs).toBe(1);
  expect(result.logs).toContain("Deployment timeout reached after 0.5s");
  expect(mock.requests).toHaveLength(2);
  expect(lookupTime).toBeLessThan(1_200);
});

test("times out without starting another round when the default interval does not fit", async () => {
  routes["GET /deployments/{uuid}"] = () => ({ status: 200, body: { status: "queued" } });

  const result = await runAction({ uuid: "resource-1", waitForDeploy: "true", timeout: "0.5" });

  expect(result.code, result.logs).toBe(1);
  expect(result.logs).toContain("Deployment timeout reached after 0.5s (0 of 1 completed)");
  expect(mock.requests).toHaveLength(2);
});

test.each([
  ["timeout", "garbage"],
  ["interval", "-1"],
  ["interval", "2147484"],
])("rejects invalid %s before starting a deployment that waits", async (input, value) => {
  const result = await runAction({ uuid: "resource-1", waitForDeploy: "true", [input]: value });

  expect(result.code, result.logs).toBe(1);
  expect(result.logs).toContain(`${input} must be a non-negative number of seconds`);
  expect(mock.requests).toHaveLength(0);
});

test("ignores waiting intervals when only triggering a deployment", async () => {
  const result = await runAction({ uuid: "resource-1", timeout: "invalid", interval: "-1" });

  expect(result.code, result.logs).toBe(0);
  expect(mock.requests).toHaveLength(1);
});
