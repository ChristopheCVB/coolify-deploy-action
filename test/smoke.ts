import { appendFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startCoolifyMock } from "./coolify-mock.ts";

const directory = process.argv[2];
const output = process.env.GITHUB_OUTPUT;
if (!directory || !output) throw new Error("Provide a mock directory and GITHUB_OUTPUT");
const record = (request: string) => appendFileSync(join(directory, "requests"), `${request}\n`);
const reject = () => {
  record("rejected");
  return { status: 400, body: { message: "Unexpected request to the smoke mock" } } as const;
};

const { domain } = await startCoolifyMock(directory, {
  "POST /deploy": ({ url, headers, body }) => {
    if (headers.authorization === "Bearer smoke-coolify-token" && url.searchParams.size === 2 && url.searchParams.get("force") === "false" && body === "") {
      if (url.searchParams.get("uuid") === "smoke-resource") {
        record("trigger-only");
        return { status: 200, body: { deployments: [{ deployment_uuid: "trigger-only" }] } };
      }
      if (url.searchParams.get("tag") === "smoke-tag") {
        record("wait-trigger");
        return { outsideContract: { status: 200, body: { details: [{ deployment_uuid: "wait-deployment" }] } } };
      }
    }
    return reject();
  },
  "GET /deployments/{uuid}": ({ url, headers }) => {
    if (headers.authorization !== "Bearer smoke-coolify-token" || url.pathname !== "/api/v1/deployments/wait-deployment" || url.search) {
      return reject();
    }
    record("wait-status");
    return { status: 200, body: { status: "finished" } };
  },
});

appendFileSync(output, `domain=${domain}\n`);
writeFileSync(join(directory, "ready"), "");
