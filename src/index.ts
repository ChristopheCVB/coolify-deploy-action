import { setTimeout as sleep } from "node:timers/promises";
import { consola } from "consola/basic";
import { z } from "zod";
import type { paths } from "./coolify-openapi.js";

const token = process.env.INPUT_TOKEN ?? "";
const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };

export type CoolifyMethods = {
  "/deploy": "post";
  "/deployments/{uuid}": "get";
};

type CoolifyRequest = {
  [Path in keyof CoolifyMethods]: {
    method: Uppercase<CoolifyMethods[Path]>;
    path: Path;
    parameters: paths[Path][CoolifyMethods[Path]] extends { parameters: infer Parameters } ? Parameters : never;
  };
}[keyof CoolifyMethods];

function fetchCoolify(base: URL, request: CoolifyRequest, signal?: AbortSignal) {
  const path = request.path === "/deployments/{uuid}" ? request.path.replace("{uuid}", encodeURIComponent(request.parameters.path.uuid)) : request.path;
  const url = new URL(path.slice(1), base);
  for (const [name, value] of Object.entries(request.parameters.query ?? {})) {
    if (value !== undefined) url.searchParams.set(name, String(value));
  }
  return fetch(url, { method: request.method, headers, redirect: "manual", signal });
}

const inputs = z
  .object({
    token: z.string().min(1, "Provide a Coolify API token"),
    domain: z.string().default("app.coolify.io"),
    uuid: z.string().optional(),
    tag: z.string().optional(),
    pr: z.string().optional(),
    force: z.string().optional(),
    waitForDeploy: z.string().optional(),
  })
  .refine(({ uuid, tag }) => !(uuid && tag), "Cannot use both uuid and tag")
  .refine(({ tag, pr }) => !(tag && pr), "Cannot use both tag and pr")
  .refine(({ uuid, tag, pr }) => !pr || !!uuid || !!tag, "Pull request deployments require uuid")
  .refine(({ uuid, tag, pr }) => !!uuid || !!tag || !!pr, "Provide either uuid or tag")
  .refine(({ pr }) => !pr || (!/[^0-9]/.test(pr) && Number(pr) >= 1 && Number(pr) <= 2_147_483_647), "pr must be a decimal integer from 1 to 2147483647");

function safeLog(message: string) {
  const redacted = token ? message.replaceAll(token, "[redacted]").replaceAll(JSON.stringify(token).slice(1, -1), "[redacted]") : message;
  // Keep the API response from introducing GitHub Actions workflow commands.
  return redacted.replaceAll("\r", "\\r").replaceAll("\n", "\\n").replaceAll("##[", "#\\#[");
}

function delayInMilliseconds(input: "timeout" | "interval", defaultSeconds: string) {
  return z
    .string()
    .default(defaultSeconds)
    .transform(Number)
    .refine(
      (seconds) => seconds >= 0 && Math.ceil(seconds * 1000) <= 2_147_483_647,
      `${input} must be a non-negative number of seconds within Node's timer limit`,
    )
    .transform((seconds) => Math.ceil(seconds * 1000));
}

const waitOptions = z.object({
  timeout: delayInMilliseconds("timeout", "300"),
  interval: delayInMilliseconds("interval", "10"),
});

type DeployResponse = paths["/deploy"]["post"]["responses"][200]["content"]["application/json"];
type DocumentedDeployments = Pick<DeployResponse, "deployments">;
type DeployFields = {
  [Key in keyof DocumentedDeployments]: Pick<NonNullable<DocumentedDeployments[Key]>[number], "deployment_uuid">[] | Extract<DocumentedDeployments[Key], null>;
};

// Coolify treats "0" as missing, and dot segments and ill-formed strings break lookup URLs.
const trackableUuid = z.string().refine((id) => !!id.trim() && id.isWellFormed() && id !== "0" && id !== "." && id !== "..");
const deploymentEntries = z.array(z.object({ deployment_uuid: trackableUuid.optional() }).catch({})).optional();
const deployResponse = z.toZod<DeployFields>()(z.object({ deployments: deploymentEntries }));
// Coolify v4.7.10 returns details for tag deployments, outside the OpenAPI contract.
const tagDeployResponse = z.object({ details: deploymentEntries });

type StatusResponse = paths["/deployments/{uuid}"]["get"]["responses"][200]["content"]["application/json"];
const statusResponse = z.toZod<Pick<StatusResponse, "status" | "application_name">>()(
  z.object({
    status: z.string().optional().catch(undefined),
    application_name: z
      .string()
      .refine((name) => !!name.trim())
      .optional()
      .catch(undefined),
  }),
);

async function lookupStatus(url: URL, id: string, signal: AbortSignal) {
  try {
    const response = await fetchCoolify(url, { method: "GET", path: "/deployments/{uuid}", parameters: { path: { uuid: id } } }, signal);
    if (response.status === 200) {
      const result: unknown = await response.json();
      return statusResponse.safeParse(result).data ?? {};
    }

    consola.info(safeLog(`Failed to get status for deployment ${id} (HTTP ${response.status})`));
    await response.body?.cancel();
  } catch {
    if (!signal.aborted) consola.info(safeLog(`Failed to read status for deployment ${id}`));
  }
  return undefined;
}

async function waitForDeploy(url: URL, body: string, { timeout, interval }: z.infer<typeof waitOptions>) {
  const deadline = performance.now() + timeout;
  const signal = AbortSignal.timeout(timeout);

  let result: unknown;
  try {
    result = JSON.parse(body);
  } catch {
    throw new Error("Coolify returned no trackable deployment UUIDs (invalid JSON response)");
  }
  const pending = new Set<string>();
  const { deployments } = deployResponse.safeParse(result).data ?? {};
  const { details } = tagDeployResponse.safeParse(result).data ?? {};
  for (const { deployment_uuid } of [...(deployments ?? []), ...(details ?? [])]) {
    if (deployment_uuid !== undefined) pending.add(deployment_uuid);
  }
  if (!pending.size) throw new Error("Coolify returned no trackable deployment UUIDs");

  const total = pending.size;
  consola.info(`Waiting for ${total} deployment(s) to complete`);
  polling: while (pending.size) {
    for (const id of pending) {
      if (performance.now() >= deadline) break polling;
      const deployment = await lookupStatus(url, id, signal);
      if (signal.aborted || performance.now() >= deadline) break polling;
      if (deployment === undefined) continue;
      const { status = "unknown", application_name: name = id } = deployment;
      if (status === "finished" || status === "successful") {
        pending.delete(id);
        consola.info(safeLog(`Deployment ${name} completed successfully`));
      } else if (["failed", "cancelled", "cancelled-by-user", "skipped"].includes(status)) {
        throw new Error(`Deployment ${name} failed with status: ${status}`);
      } else {
        consola.info(safeLog(`Deployment ${name} status: ${status}`));
      }
    }
    consola.info(`Deployment progress: ${total - pending.size} of ${total} completed`);
    if (!pending.size) break;

    const remaining = Math.ceil(deadline - performance.now());
    if (remaining <= interval) {
      if (remaining > 0) await sleep(remaining);
      break;
    }
    await sleep(interval);
  }
  if (pending.size) {
    throw new Error(`Deployment timeout reached after ${timeout / 1000}s (${total - pending.size} of ${total} completed)`);
  }
  consola.info(`All ${total} deployment(s) completed successfully`);
}

async function run() {
  const {
    domain,
    uuid,
    tag,
    pr,
    force,
    waitForDeploy: shouldWait,
  } = inputs.parse({
    token,
    domain: process.env.INPUT_DOMAIN,
    uuid: process.env.INPUT_UUID,
    tag: process.env.INPUT_TAG,
    pr: process.env.INPUT_PR,
    force: process.env.INPUT_FORCE,
    waitForDeploy: process.env.INPUT_WAITFORDEPLOY,
  });
  const wait =
    shouldWait === "true"
      ? waitOptions.parse({
          timeout: process.env.INPUT_TIMEOUT,
          interval: process.env.INPUT_INTERVAL,
        })
      : undefined;

  const url = new URL(`https://${domain.replace(/\/+$/, "")}/api/v1/`);
  const forceRebuild = ["1", "true", "on", "yes"].includes(force?.trim().toLowerCase() ?? "");

  consola.info("Deploying to Coolify...");
  const controller = new AbortController();
  const response = await fetchCoolify(
    url,
    {
      method: "POST",
      path: "/deploy",
      parameters: {
        query: {
          force: forceRebuild,
          uuid: uuid || undefined,
          tag: tag || undefined,
          pr: pr ? Number(pr) : undefined,
        },
      },
    },
    controller.signal,
  );
  consola.info(`Response status: ${response.status}`);
  // Give trigger-only diagnostics a short window after Coolify accepts the request.
  const diagnosticTimer = response.status === 200 && !wait ? setTimeout(() => controller.abort(), 1_000) : undefined;
  const body = await response
    .text()
    .catch((error: unknown) => {
      if (response.status === 200 && wait) throw error;
      return "[unavailable]";
    })
    .finally(() => clearTimeout(diagnosticTimer));
  consola.info(`Response body: ${safeLog(body)}`);
  if (response.status !== 200) {
    throw new Error(`Deployment request failed with HTTP status: ${response.status}`);
  }
  if (wait) {
    await waitForDeploy(url, body, wait);
    return;
  }
  consola.info("Deployment request sent successfully (not waiting for completion)");
}

run().catch((error: unknown) => {
  const message = error instanceof z.ZodError ? error.issues.map((issue) => issue.message).join(", ") : error instanceof Error ? error.message : String(error);
  consola.error(`Error: ${safeLog(message)}`);
  process.exitCode = 1;
});
