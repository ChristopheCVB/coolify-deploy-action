const token = process.env.INPUT_TOKEN ?? "";
function safeLog(message) {
    const redacted = token
        ? message
            .replaceAll(token, "[redacted]")
            .replaceAll(JSON.stringify(token).slice(1, -1), "[redacted]")
        : message;
    // Keep the API response from introducing GitHub Actions workflow commands.
    return redacted.replaceAll("\r", "\\r").replaceAll("\n", "\\n").replaceAll("##[", "#\\#[");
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
    const url = new URL(`https://${domain.replace(/\/+$/, "")}/api/v1/deploy`);
    // Older Coolify versions treat the nonempty string "false" as true.
    url.searchParams.set("force", force === "true" ? "1" : "0");
    if (uuid)
        url.searchParams.set("uuid", uuid);
    if (tag)
        url.searchParams.set("tag", tag);
    if (pr)
        url.searchParams.set("pr", pr);
    console.log("Deploying to Coolify...");
    const response = await fetch(url, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: "{}",
        redirect: "manual",
    });
    const body = await response.text();
    console.log(`Response status: ${response.status}`);
    console.log(`Response body: ${safeLog(body)}`);
    if (response.status !== 200) {
        throw new Error(`Deployment request failed with HTTP status: ${response.status}`);
    }
    console.log("Deployment request sent successfully (not waiting for completion)");
}
run().catch((error) => {
    console.error(`Error: ${safeLog(error instanceof Error ? error.message : String(error))}`);
    process.exitCode = 1;
});
export {};
