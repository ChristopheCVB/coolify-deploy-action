import { setTimeout as sleep } from "node:timers/promises";
import { format } from "node:util";
import { createConsola, LogLevels, LogTypes } from "consola/basic";
import { z } from "zod";
import type { paths } from "./coolify-openapi.js";

const runnerDebug = process.env.RUNNER_DEBUG === "1";
const consola = createConsola({
  // GitHub Actions controls debug output independently of CONSOLA_LEVEL.
  types: { ...LogTypes, debug: { level: runnerDebug ? LogLevels.silent : LogLevels.debug } },
  reporters: [
    {
      log({ type, level, args }) {
        const message = format(...args);
        if (type === "debug") {
          if (runnerDebug) process.stdout.write(`::debug::${safeLog(message).replaceAll("%", "%25")}\n`);
          return;
        }
        const label = `[${type}]`.padEnd(10);
        const stream = level < 2 ? process.stderr : process.stdout;
        stream.write(`${label}${message}\n`);
      },
    },
  ],
});

const childPrefix = "  ↳ ";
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
  [Key in keyof DocumentedDeployments]:
    | Pick<NonNullable<DocumentedDeployments[Key]>[number], "deployment_uuid" | "message">[]
    | Extract<DocumentedDeployments[Key], null>;
};

// Coolify treats "0" as missing, and dot segments and ill-formed strings break lookup URLs.
const trackableUuid = z.string().refine((id) => !!id.trim() && id.isWellFormed() && id !== "0" && id !== "." && id !== "..");
const responseMessage = z.string().trim().min(1);
const deploymentEntries = z
  .array(
    z
      .object({
        deployment_uuid: trackableUuid.optional().catch(undefined),
        message: responseMessage.optional().catch(undefined),
      })
      .catch({}),
  )
  .optional();
const deployResponse = z.toZod<DeployFields>()(z.object({ deployments: deploymentEntries }));
// Coolify v4.7.10 returns details for tag deployments, outside the OpenAPI contract.
const tagDeployResponse = z.object({
  details: deploymentEntries.catch(undefined),
  message: z.array(responseMessage.catch("")).optional().catch(undefined),
});
const rejectedResponse = z.object({
  message: responseMessage.optional().catch(undefined),
  error: responseMessage.optional().catch(undefined),
});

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

    consola.debug(`Failed to get status for deployment ${id} (HTTP ${response.status})`);
    await response.body?.cancel();
  } catch {
    if (!signal.aborted) consola.debug(`Failed to read status for deployment ${id}`);
  }
  return undefined;
}

async function waitForDeploy(url: URL, ids: string[], { timeout, interval }: z.infer<typeof waitOptions>) {
  const started = performance.now();
  const deadline = started + timeout;
  const signal = AbortSignal.timeout(timeout);

  const pending = new Map<string, { name: string; status: string } | undefined>();
  for (const id of ids) pending.set(id, undefined);
  const total = pending.size;
  if (!total) throw new Error("Coolify accepted the request but returned no trackable deployment UUIDs");

  const label = total === 1 ? "deployment" : "deployments";
  consola.info(`Coolify accepted the request · tracking ${total} ${label}`);
  const heartbeat = setTimeout(function logHeartbeat() {
    if (performance.now() >= deadline) return;
    const elapsed = Math.floor((performance.now() - started) / 1000);
    const last = total === 1 ? pending.values().next().value : undefined;
    const state = last ? `for ${last.name} · last reported ${last.status}` : `· ${total - pending.size}/${total} succeeded`;
    consola.info(safeLog(`${childPrefix}Still waiting ${state} · ${elapsed}s elapsed`));
    heartbeat.refresh();
  }, 30_000).unref();

  try {
    polling: while (pending.size) {
      const remainingAtStart = pending.size;
      for (const [id, previous] of pending) {
        if (performance.now() >= deadline) break polling;
        const deployment = await lookupStatus(url, id, signal);
        if (signal.aborted || performance.now() >= deadline) break polling;
        if (deployment === undefined) continue;
        const { status, application_name: name = previous?.name ?? id } = deployment;
        if (status === "finished" || status === "successful") {
          pending.delete(id);
          consola.success(safeLog(`${total > 1 ? childPrefix : ""}${name} · succeeded`));
          heartbeat.refresh();
        } else if (status && ["failed", "cancelled", "cancelled-by-user", "skipped"].includes(status)) {
          throw new Error(`Deployment ${name} failed with status: ${status}`);
        } else {
          const reported = status === "in_progress" ? "running" : (status ?? previous?.status ?? "unknown");
          if (previous?.status === reported && previous.name === name) continue;
          pending.set(id, { name, status: reported });
          consola.info(safeLog(`${childPrefix}${name} · ${reported}`));
          heartbeat.refresh();
        }
      }
      if (total > 1 && pending.size < remainingAtStart) {
        const succeeded = total - pending.size;
        const filled = Math.floor((12 * succeeded) / total);
        consola.info(`${childPrefix}[${"█".repeat(filled)}${"░".repeat(12 - filled)}] ${succeeded}/${total} succeeded`);
        heartbeat.refresh();
      }
      if (!pending.size) break;

      const remaining = Math.ceil(deadline - performance.now());
      if (remaining <= interval) {
        if (remaining > 0) await sleep(remaining);
        break;
      }
      await sleep(interval);
    }
  } finally {
    clearTimeout(heartbeat);
  }
  if (pending.size) {
    throw new Error(`Deployment timeout reached after ${timeout / 1000}s (${total - pending.size}/${total} succeeded)`);
  }
  if (total > 1) consola.success(`All ${total} deployments succeeded`);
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

  consola.start("Requesting deployment from Coolify");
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
  consola.debug(`Response status: ${response.status}`);
  // Give trigger-only diagnostics a short window after Coolify accepts the request.
  const diagnosticTimer = response.status === 200 && !wait ? setTimeout(() => controller.abort(), 1_000) : undefined;
  const body = await response
    .text()
    .catch((error: unknown) => {
      if (response.status === 200 && wait) throw error;
      return "[unavailable]";
    })
    .finally(() => clearTimeout(diagnosticTimer));
  consola.debug(`Response body: ${body}`);
  let result: unknown;
  try {
    result = JSON.parse(body);
  } catch {
    // The trigger can succeed without a readable JSON body.
  }
  if (response.status !== 200) {
    const { message, error } = rejectedResponse.safeParse(result).data ?? {};
    const detail = message ?? error ?? responseMessage.safeParse(result ?? body).data;
    throw new Error(`Deployment request failed with HTTP status: ${response.status}${detail ? ` · ${detail}` : ""}`);
  }

  const { deployments } = deployResponse.safeParse(result).data ?? {};
  const { details, message } = tagDeployResponse.safeParse(result).data ?? {};
  const entries = [...(deployments ?? []), ...(details ?? [])];
  for (const text of new Set([...(message ?? []), ...entries.map((entry) => entry.message)])) {
    if (text) consola.info(safeLog(`${childPrefix}${text}`));
  }

  if (wait) {
    if (result === undefined) throw new Error("Coolify accepted the request but returned no trackable deployment UUIDs (invalid JSON response)");
    await waitForDeploy(
      url,
      entries.flatMap(({ deployment_uuid }) => (deployment_uuid === undefined ? [] : [deployment_uuid])),
      wait,
    );
    return;
  }
  consola.success("Coolify accepted the deployment request");
}

run().catch((error: unknown) => {
  const message = error instanceof z.ZodError ? error.issues.map((issue) => issue.message).join(", ") : error instanceof Error ? error.message : String(error);
  consola.error(`Error: ${safeLog(message)}`);
  process.exitCode = 1;
});
