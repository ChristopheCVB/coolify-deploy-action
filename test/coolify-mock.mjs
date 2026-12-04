import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:https";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

export async function startCoolifyMock(directory, respond) {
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

  const requests = [];
  const server = createServer(
    { cert: readFileSync(ca), key: readFileSync(key) },
    async (request, response) => {
      request.setEncoding("utf8");
      let body = "";
      for await (const chunk of request) body += chunk;
      const received = {
        method: request.method,
        url: new URL(request.url, "https://127.0.0.1"),
        headers: request.headers,
        body,
      };
      requests.push(received);
      const { status, body: result, bodyDelay, interruptBody } = await respond(received);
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
    },
  );

  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return {
    domain: `127.0.0.1:${server.address().port}`,
    ca,
    requests,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
