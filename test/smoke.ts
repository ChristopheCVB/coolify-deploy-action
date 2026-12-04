import { appendFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startCoolifyMock } from "./coolify-mock.ts";

const directory = process.argv[2];
const output = process.env.GITHUB_OUTPUT;
if (!directory || !output) throw new Error("Provide a mock directory and GITHUB_OUTPUT");
const { domain } = await startCoolifyMock(directory, ({ method, url, headers, body }) => {
  const record = (request: string) => appendFileSync(join(directory, "requests"), `${request}\n`);

  if (headers.authorization === "Bearer smoke-coolify-token") {
    if (
      method === "POST" &&
      url.pathname === "/api/v1/deploy" &&
      url.searchParams.size === 2 &&
      url.searchParams.get("force") === "0" &&
      body === "{}"
    ) {
      if (url.searchParams.get("uuid") === "smoke-resource") {
        record("trigger-only");
        return { status: 200, body: { deployments: [{ deployment_uuid: "trigger-only" }] } };
      }
      if (url.searchParams.get("tag") === "smoke-tag") {
        record("wait-trigger");
        return { status: 200, body: { details: [{ deployment_uuid: "wait-deployment" }] } };
      }
    }
    if (method === "GET" && url.pathname === "/api/v1/deployments/wait-deployment" && !url.search) {
      record("wait-status");
      return { status: 200, body: { status: "finished" } };
    }
  }
  record("rejected");
  return { status: 400, body: { message: "Unexpected request to the smoke mock" } };
});

appendFileSync(output, `domain=${domain}\n`);
writeFileSync(join(directory, "ready"), "");
