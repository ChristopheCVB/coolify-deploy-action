import { setTimeout as sleep } from "node:timers/promises";
const token = process.env.INPUT_TOKEN ?? "";
const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };
function safeLog(message) {
    const redacted = token
        ? message
            .replaceAll(token, "[redacted]")
            .replaceAll(JSON.stringify(token).slice(1, -1), "[redacted]")
        : message;
    // Keep the API response from introducing GitHub Actions workflow commands.
    return redacted.replaceAll("\r", "\\r").replaceAll("\n", "\\n").replaceAll("##[", "#\\#[");
}
function delayInMilliseconds(input, defaultSeconds) {
    const seconds = Number(process.env[`INPUT_${input.toUpperCase()}`] ?? defaultSeconds);
    const delay = Math.ceil(seconds * 1000);
    if (!Number.isFinite(delay) || seconds < 0 || delay > 2_147_483_647) {
        throw new Error(`${input} must be a non-negative number of seconds within Node's timer limit`);
    }
    return delay;
}
async function lookupStatus(url, id, signal) {
    try {
        const response = await fetch(new URL(`deployments/${encodeURIComponent(id)}`, url), {
            headers,
            redirect: "manual",
            signal,
        });
        if (response.status === 200)
            return (await response.json());
        console.log(safeLog(`Failed to get status for deployment ${id} (HTTP ${response.status})`));
        await response.body?.cancel();
    }
    catch {
        if (!signal.aborted)
            console.log(safeLog(`Failed to read status for deployment ${id}`));
    }
    return undefined;
}
async function waitForDeploy(url, body) {
    const timeout = delayInMilliseconds("timeout", 300);
    const interval = delayInMilliseconds("interval", 10);
    const deadline = performance.now() + timeout;
    const signal = AbortSignal.timeout(timeout);
    let result;
    try {
        result = JSON.parse(body);
    }
    catch {
        throw new Error("Coolify returned no trackable deployment UUIDs (invalid JSON response)");
    }
    const pending = new Set();
    for (const entries of [result?.deployments, result?.details]) {
        if (!Array.isArray(entries))
            continue;
        for (const entry of entries) {
            const id = entry?.deployment_uuid;
            if (typeof id === "string" && id.trim())
                pending.add(id);
        }
    }
    if (!pending.size)
        throw new Error("Coolify returned no trackable deployment UUIDs");
    const total = pending.size;
    console.log(`Waiting for ${total} deployment(s) to complete`);
    polling: while (pending.size) {
        for (const id of pending) {
            if (performance.now() >= deadline)
                break polling;
            const deployment = await lookupStatus(url, id, signal);
            if (signal.aborted || performance.now() >= deadline)
                break polling;
            if (deployment === undefined)
                continue;
            const status = typeof deployment?.status === "string" ? deployment.status : "unknown";
            const name = typeof deployment?.application_name === "string" && deployment.application_name.trim()
                ? deployment.application_name
                : id;
            if (status === "finished" || status === "successful") {
                pending.delete(id);
                console.log(safeLog(`Deployment ${name} completed successfully`));
            }
            else if (["failed", "cancelled", "cancelled-by-user", "skipped"].includes(status)) {
                throw new Error(`Deployment ${name} failed with status: ${status}`);
            }
            else {
                console.log(safeLog(`Deployment ${name} status: ${status}`));
            }
        }
        console.log(`Deployment progress: ${total - pending.size} of ${total} completed`);
        if (!pending.size)
            break;
        const remaining = Math.ceil(deadline - performance.now());
        if (remaining <= interval) {
            if (remaining > 0)
                await sleep(remaining);
            break;
        }
        await sleep(interval);
    }
    if (pending.size) {
        throw new Error(`Deployment timeout reached after ${timeout / 1000}s (${total - pending.size} of ${total} completed)`);
    }
    console.log(`All ${total} deployment(s) completed successfully`);
}
async function run() {
    const { INPUT_DOMAIN: domain = "app.coolify.io", INPUT_UUID: uuid, INPUT_TAG: tag, INPUT_PR: pr, INPUT_FORCE: force, } = process.env;
    if (!token)
        throw new Error("Provide a Coolify API token");
    if (uuid && tag)
        throw new Error("Cannot use both uuid and tag");
    if (tag && pr)
        throw new Error("Cannot use both tag and pr");
    if (pr && !uuid)
        throw new Error("Pull request deployments require uuid");
    if (!uuid && !tag)
        throw new Error("Provide either uuid or tag");
    if (pr && (/[^0-9]/.test(pr) || Number(pr) < 1 || Number(pr) > 2_147_483_647)) {
        throw new Error("pr must be a decimal integer from 1 to 2147483647");
    }
    const url = new URL(`https://${domain.replace(/\/+$/, "")}/api/v1/deploy`);
    // Older Coolify versions treat the nonempty string "false" as true.
    const forceRebuild = ["1", "true", "on", "yes"].includes(force?.trim().toLowerCase() ?? "");
    url.searchParams.set("force", forceRebuild ? "1" : "0");
    if (uuid)
        url.searchParams.set("uuid", uuid);
    if (tag)
        url.searchParams.set("tag", tag);
    if (pr)
        url.searchParams.set("pr", pr);
    console.log("Deploying to Coolify...");
    const response = await fetch(url, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: "{}",
        redirect: "manual",
    });
    console.log(`Response status: ${response.status}`);
    const body = await response.text().catch((error) => {
        if (response.status === 200)
            throw error;
        return "[unavailable]";
    });
    console.log(`Response body: ${safeLog(body)}`);
    if (response.status !== 200) {
        throw new Error(`Deployment request failed with HTTP status: ${response.status}`);
    }
    if (process.env.INPUT_WAITFORDEPLOY === "true") {
        await waitForDeploy(url, body);
        return;
    }
    console.log("Deployment request sent successfully (not waiting for completion)");
}
run().catch((error) => {
    console.error(`Error: ${safeLog(error instanceof Error ? error.message : String(error))}`);
    process.exitCode = 1;
});
