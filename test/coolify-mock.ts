import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import type { IncomingHttpHeaders } from "node:http";
import { createServer } from "node:https";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import type { paths } from "../src/coolify-openapi.d.ts";

type MockRequest = {
  method: string | undefined;
  url: URL;
  headers: IncomingHttpHeaders;
  body: string;
};

type MockResponse = {
  status: number;
  body?: unknown;
  bodyDelay?: number;
  interruptBody?: boolean;
};

type DeploymentRoute = {
  [Path in keyof paths]: {
    [Method in keyof paths[Path] & string]: paths[Path][Method] extends { responses: infer Responses }
      ? { key: `${Uppercase<Method>} ${Path}`; responses: Responses }
      : never;
  }[keyof paths[Path] & string];
}[keyof paths];

type Fixture<Responses> =
  | {
      [Status in keyof Responses]: Responses[Status] extends { content: { "application/json": infer Body } }
        ? { status: Status; body: Body; bodyDelay?: number }
        : never;
    }[keyof Responses]
  | { outsideContract: MockResponse };

export type MockRoutes = {
  [Route in DeploymentRoute as Route["key"]]: (request: MockRequest) => Fixture<Route["responses"]> | Promise<Fixture<Route["responses"]>>;
};

function findRoute({ method, url }: MockRequest): keyof MockRoutes | undefined {
  if (!url.pathname.startsWith("/api/v1/")) return;
  const path = url.pathname.slice("/api/v1".length).replace(/^\/deployments\/[^/]+$/, "/deployments/{uuid}");
  const route = `${method} ${path}`;
  if (route === "POST /deploy" || route === "GET /deployments/{uuid}") return route;
}

export async function startCoolifyMock(directory: string, routes: MockRoutes) {
  const ca = join(directory, "coolify.pem");
  const key = join(directory, "coolify-key.pem");
  execFileSync(
    "openssl",
    [
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-days",
      "1",
      "-subj",
      "/CN=127.0.0.1",
      "-addext",
      "subjectAltName=IP:127.0.0.1",
      "-keyout",
      key,
      "-out",
      ca,
    ],
    { stdio: "ignore" },
  );

  const requests: MockRequest[] = [];
  const server = createServer({ cert: readFileSync(ca), key: readFileSync(key) }, async (request, response) => {
    request.setEncoding("utf8");
    let body = "";
    for await (const chunk of request) body += chunk;
    const received = {
      method: request.method,
      url: new URL(request.url ?? "/", "https://127.0.0.1"),
      headers: request.headers,
      body,
    };
    requests.push(received);
    const route = findRoute(received);
    const fixture = route ? await routes[route](received) : { status: 400, body: { message: "Unexpected request to the Coolify mock" } };
    const { status, body: result, bodyDelay, interruptBody }: MockResponse = "outsideContract" in fixture ? fixture.outsideContract : fixture;
    if (interruptBody) {
      response.writeHead(status, { "Content-Length": "1", Connection: "close" });
      response.end();
      return;
    }
    response.writeHead(status, { "Content-Type": "application/json" });
    if (bodyDelay) {
      response.flushHeaders();
      await sleep(bodyDelay);
    }
    response.end(JSON.stringify(result));
  });

  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Missing HTTPS mock address");
  return {
    domain: `127.0.0.1:${address.port}`,
    ca,
    requests,
    close: () => new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))),
  };
}
