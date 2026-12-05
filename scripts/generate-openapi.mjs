import { writeFile } from "node:fs/promises";
import openapiTS, { astToString } from "openapi-typescript";

const commit = "f55221789d0f39a1157de2e4728b5538cb916d33";
const response = await fetch(`https://raw.githubusercontent.com/coollabsio/coolify/${commit}/openapi.json`);
if (!response.ok) {
  throw new Error(`Could not download Coolify OpenAPI spec: HTTP ${response.status}`);
}

const spec = await response.json();
const deploy = spec.paths["/deploy"];
const deployment = spec.paths["/deployments/{uuid}"];
if (!deploy?.post || !deployment?.get) {
  throw new Error("Coolify OpenAPI spec is missing a required deployment operation");
}

// Coolify v4.7.10 has an unresolved response reference on the unrelated preview PATCH route.
spec.paths = { "/deploy": deploy, "/deployments/{uuid}": deployment };
const declarations = await openapiTS(spec);
const header = `// Generated from Coolify commit ${commit} by pnpm generate:openapi.\n\n`;
await writeFile(new URL("../src/coolify-openapi.d.ts", import.meta.url), header + astToString(declarations));
