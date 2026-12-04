import { appendFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startCoolifyMock } from "./coolify-mock.mjs";

const directory = process.argv[2];
const { domain } = await startCoolifyMock(directory, ({ method, url, headers, body }) => {
  const valid =
    method === "POST" &&
    url.pathname === "/api/v1/deploy" &&
    url.searchParams.size === 2 &&
    url.searchParams.get("force") === "0" &&
    url.searchParams.get("uuid") === "smoke-resource" &&
    headers.authorization === "Bearer smoke-coolify-token" &&
    body === "{}";

  appendFileSync(join(directory, "requests"), valid ? "accepted\n" : "rejected\n");
  return valid
    ? { status: 200, body: { deployments: [{ message: "Deployment request queued" }] } }
    : { status: 400, body: { message: "Unexpected request to the smoke mock" } };
});

appendFileSync(process.env.GITHUB_OUTPUT, `domain=${domain}\n`);
writeFileSync(join(directory, "ready"), "");
