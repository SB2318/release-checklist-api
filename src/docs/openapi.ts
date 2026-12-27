import { RELEASE_STEPS } from "../constants/release-step";

const stepIds = RELEASE_STEPS.map((step) => step.id);

export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Release Checklist API",
    version: "1.0.0",
    description: [
      "GraphQL backend for managing software releases and tracking completion of the nine predefined release checklist steps.",
      "",
      "Release status is always calculated dynamically from completed steps (never stored in PostgreSQL):",
      "- `PLANNED`: zero completed steps",
      "- `ONGOING`: at least one, fewer than all nine steps completed",
      "- `DONE`: all nine steps completed",
      "",
      "### GraphQL Operations (`POST /graphql`)",
      "**Queries:** `releases`, `release(id: ID!)`",
      "",
      "**Mutations:** `createRelease(name: String!, releaseDate: String!, additionalInfo: String)`, `updateRelease(id: ID!, additionalInfo: String)`, `toggleReleaseStep(releaseId: ID!, stepId: ID!)`, `deleteRelease(id: ID!)`",
    ].join("\n"),
  },
  servers: [
    {
      url: "/",
      description: "Current server",
    },
    {
      url: "https://YOUR-DOMAIN",
      description: "Production (AWS Lightsail)",
    },
  ],
  tags: [
    { name: "Operations", description: "Health and readiness endpoints" },
    { name: "GraphQL", description: "Release checklist GraphQL API" },
  ],
  paths: {
    "/health": {
      get: {
        tags: ["Operations"],
        summary: "Liveness check",
        description:
          "Confirms the HTTP server is running without querying PostgreSQL.",
        responses: {
          "200": {
            description: "API process is alive",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
                example: {
                  status: "ok",
                  service: "release-checklist-api",
                  timestamp: "2026-12-27T09:00:00.000Z",
                },
              },
            },
          },
        },
      },
    },
    "/ready": {
      get: {
        tags: ["Operations"],
        summary: "Readiness check",
        description:
          "Verifies PostgreSQL connectivity using `SELECT 1` before routing traffic.",
        responses: {
          "200": {
            description: "API and database are ready",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ReadinessResponse" },
                example: {
                  status: "ready",
                  service: "release-checklist-api",
                  database: "connected",
                  timestamp: "2026-12-27T09:00:00.000Z",
                },
              },
            },
          },
          "503": {
            description: "Database is unreachable",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ReadinessResponse" },
                example: {
                  status: "not_ready",
                  service: "release-checklist-api",
                  database: "disconnected",
                  timestamp: "2026-12-27T09:00:00.000Z",
                },
              },
            },
          },
        },
      },
    },
    "/graphql": {
      post: {
        tags: ["GraphQL"],
        summary: "Execute a GraphQL query or mutation",
        description: [
          "Single endpoint exposing all Release Checklist queries and mutations.",
          "",
          "Predefined `stepId` values: " +
            stepIds.map((id) => `\`${id}\``).join(", "),
        ].join("\n"),
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/GraphQLRequest" },
              examples: {
                listReleases: {
                  summary: "Query: releases",
                  value: {
                    query:
                      "query Releases { releases { id name releaseDate additionalInfo status completedSteps steps { id label description completed } createdAt updatedAt } }",
                  },
                },
                getRelease: {
                  summary: "Query: release(id)",
                  value: {
                    query:
                      "query Release($id: ID!) { release(id: $id) { id name releaseDate additionalInfo status steps { id label completed } } }",
                    variables: { id: "550e8400-e29b-41d4-a716-446655440000" },
                  },
                },
                createRelease: {
                  summary: "Mutation: createRelease",
                  value: {
                    query:
                      "mutation CreateRelease($name: String!, $releaseDate: String!, $additionalInfo: String) { createRelease(name: $name, releaseDate: $releaseDate, additionalInfo: $additionalInfo) { id name releaseDate additionalInfo status completedSteps } }",
                    variables: {
                      name: "v1.0.0",
                      releaseDate: "2026-12-31T12:00:00.000Z",
                      additionalInfo: "Initial production release",
                    },
                  },
                },
                updateRelease: {
                  summary: "Mutation: updateRelease",
                  value: {
                    query:
                      "mutation UpdateRelease($id: ID!, $additionalInfo: String) { updateRelease(id: $id, additionalInfo: $additionalInfo) { id additionalInfo updatedAt } }",
                    variables: {
                      id: "550e8400-e29b-41d4-a716-446655440000",
                      additionalInfo: "Updated rollout notes",
                    },
                  },
                },
                toggleReleaseStep: {
                  summary: "Mutation: toggleReleaseStep",
                  value: {
                    query:
                      "mutation ToggleReleaseStep($releaseId: ID!, $stepId: ID!) { toggleReleaseStep(releaseId: $releaseId, stepId: $stepId) { id status completedSteps updatedAt } }",
                    variables: {
                      releaseId: "550e8400-e29b-41d4-a716-446655440000",
                      stepId: "code-review",
                    },
                  },
                },
                deleteRelease: {
                  summary: "Mutation: deleteRelease",
                  value: {
                    query:
                      "mutation DeleteRelease($id: ID!) { deleteRelease(id: $id) }",
                    variables: { id: "550e8400-e29b-41d4-a716-446655440000" },
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description:
              "GraphQL execution response (may include `errors` for validation, `NOT_FOUND`, or internal errors).",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/GraphQLResponse" },
                examples: {
                  success: {
                    summary: "Successful query response",
                    value: {
                      data: {
                        releases: [
                          {
                            id: "550e8400-e29b-41d4-a716-446655440000",
                            name: "v1.0.0",
                            releaseDate: "2026-12-31T12:00:00.000Z",
                            additionalInfo: "Initial production release",
                            status: "ONGOING",
                            completedSteps: ["code-review"],
                            steps: [
                              {
                                id: "code-review",
                                label: "Code Review",
                                description:
                                  "Review and approve all code changes.",
                                completed: true,
                              },
                            ],
                            createdAt: "2026-12-27T09:00:00.000Z",
                            updatedAt: "2026-12-27T09:05:00.000Z",
                          },
                        ],
                      },
                    },
                  },
                  validationError: {
                    summary: "Validation error (BAD_USER_INPUT)",
                    value: {
                      data: null,
                      errors: [
                        {
                          message: "Invalid release ID",
                          extensions: { code: "BAD_USER_INPUT" },
                        },
                      ],
                    },
                  },
                  notFoundError: {
                    summary: "Missing release (NOT_FOUND)",
                    value: {
                      data: null,
                      errors: [
                        {
                          message: "Release not found",
                          extensions: { code: "NOT_FOUND" },
                        },
                      ],
                    },
                  },
                },
              },
            },
          },
          "400": {
            description: "Malformed JSON or invalid GraphQL request payload",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/GraphQLResponse" },
              },
            },
          },
          "413": {
            description: "Request body exceeds configured REQUEST_BODY_LIMIT",
          },
        },
      },
    },
  },
  components: {
    schemas: {
      HealthResponse: {
        type: "object",
        required: ["status", "service", "timestamp"],
        properties: {
          status: { type: "string", enum: ["ok"] },
          service: { type: "string", example: "release-checklist-api" },
          timestamp: { type: "string", format: "date-time" },
        },
      },
      ReadinessResponse: {
        type: "object",
        required: ["status", "service", "database", "timestamp"],
        properties: {
          status: { type: "string", enum: ["ready", "not_ready"] },
          service: { type: "string", example: "release-checklist-api" },
          database: { type: "string", enum: ["connected", "disconnected"] },
          timestamp: { type: "string", format: "date-time" },
        },
      },
      ReleaseStatus: {
        type: "string",
        enum: ["PLANNED", "ONGOING", "DONE"],
      },
      ReleaseStepId: {
        type: "string",
        enum: stepIds,
      },
      ReleaseStep: {
        type: "object",
        required: ["id", "label", "description", "completed"],
        properties: {
          id: { $ref: "#/components/schemas/ReleaseStepId" },
          label: { type: "string" },
          description: { type: "string" },
          completed: { type: "boolean" },
        },
      },
      Release: {
        type: "object",
        required: [
          "id",
          "name",
          "releaseDate",
          "additionalInfo",
          "status",
          "steps",
          "completedSteps",
          "createdAt",
          "updatedAt",
        ],
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string", minLength: 1, maxLength: 255 },
          releaseDate: { type: "string", format: "date-time" },
          additionalInfo: { type: "string", nullable: true },
          status: { $ref: "#/components/schemas/ReleaseStatus" },
          steps: {
            type: "array",
            items: { $ref: "#/components/schemas/ReleaseStep" },
            minItems: RELEASE_STEPS.length,
            maxItems: RELEASE_STEPS.length,
          },
          completedSteps: {
            type: "array",
            items: { $ref: "#/components/schemas/ReleaseStepId" },
          },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      GraphQLRequest: {
        type: "object",
        required: ["query"],
        properties: {
          query: { type: "string" },
          variables: { type: "object", additionalProperties: true },
          operationName: { type: "string", nullable: true },
        },
      },
      GraphQLError: {
        type: "object",
        required: ["message"],
        properties: {
          message: { type: "string" },
          locations: {
            type: "array",
            items: {
              type: "object",
              properties: {
                line: { type: "integer" },
                column: { type: "integer" },
              },
            },
          },
          path: {
            type: "array",
            items: { oneOf: [{ type: "string" }, { type: "integer" }] },
          },
          extensions: {
            type: "object",
            properties: {
              code: {
                type: "string",
                enum: ["BAD_USER_INPUT", "NOT_FOUND", "INTERNAL_SERVER_ERROR"],
              },
            },
          },
        },
      },
      GraphQLResponse: {
        type: "object",
        properties: {
          data: { type: "object", nullable: true, additionalProperties: true },
          errors: {
            type: "array",
            items: { $ref: "#/components/schemas/GraphQLError" },
          },
        },
      },
    },
  },
} as const;

// Self-contained OpenAPI / Swagger UI viewer with zero external CDN dependencies.
export const swaggerUiHtml = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Release Checklist API — Swagger / OpenAPI</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; margin: 0; background: #f8fafc; color: #0f172a; }
      header { background: #0f172a; color: #f8fafc; padding: 1.25rem 2rem; }
      header h1 { margin: 0 0 0.25rem; font-size: 1.4rem; }
      header a { color: #7dd3fc; font-size: 0.9rem; }
      main { max-width: 960px; margin: 1.5rem auto; padding: 0 1.25rem 3rem; }
      .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 1rem 1.25rem; margin-bottom: 1rem; }
      .badge { display: inline-block; padding: 0.15rem 0.5rem; border-radius: 4px; font-size: 0.75rem; font-weight: 700; margin-right: 0.5rem; }
      .GET { background: #dbeafe; color: #1d4ed8; }
      .POST { background: #dcfce7; color: #15803d; }
      pre { background: #0f172a; color: #e2e8f0; padding: 0.75rem; border-radius: 6px; overflow-x: auto; font-size: 0.85rem; }
      button { background: #2563eb; color: #fff; border: 0; padding: 0.45rem 0.9rem; border-radius: 6px; cursor: pointer; font-weight: 600; }
      button:hover { background: #1d4ed8; }
      textarea { width: 100%; min-height: 110px; font-family: ui-monospace, monospace; font-size: 0.85rem; padding: 0.5rem; box-sizing: border-box; border: 1px solid #cbd5e1; border-radius: 6px; }
    </style>
  </head>
  <body>
    <header>
      <h1 id="api-title">Release Checklist API</h1>
      <div><a href="/api-docs.json" target="_blank" rel="noopener">/api-docs.json (OpenAPI 3.0.3)</a></div>
    </header>
    <main id="swagger-ui">Loading OpenAPI specification...</main>
    <script>
      (async function () {
        const root = document.getElementById("swagger-ui");
        try {
          const res = await fetch("/api-docs.json");
          const spec = await res.json();
          document.getElementById("api-title").textContent = spec.info.title + " v" + spec.info.version;
          root.innerHTML = "";

          const intro = document.createElement("div");
          intro.className = "card";
          intro.innerHTML = "<strong>Endpoints</strong>";
          root.appendChild(intro);

          for (const [path, methods] of Object.entries(spec.paths)) {
            for (const [method, op] of Object.entries(methods)) {
              const m = method.toUpperCase();
              const card = document.createElement("div");
              card.className = "card";
              card.innerHTML =
                '<div><span class="badge ' + m + '">' + m + '</span><code>' + path + '</code> — ' +
                (op.summary || "") + '</div>';

              if (m === "GET") {
                const btn = document.createElement("button");
                btn.textContent = "Execute";
                btn.style.marginTop = "0.5rem";
                const out = document.createElement("pre");
                out.style.display = "none";
                btn.onclick = async () => {
                  const r = await fetch(path);
                  out.style.display = "block";
                  out.textContent = "HTTP " + r.status + "\\n" + JSON.stringify(await r.json(), null, 2);
                };
                card.appendChild(btn);
                card.appendChild(out);
              } else if (m === "POST") {
                const examples = op.requestBody?.content?.["application/json"]?.examples || {};
                const firstKey = Object.keys(examples)[0];
                const select = document.createElement("select");
                select.style.marginTop = "0.5rem";
                for (const [k, ex] of Object.entries(examples)) {
                  const opt = document.createElement("option");
                  opt.value = k;
                  opt.textContent = ex.summary || k;
                  select.appendChild(opt);
                }
                const ta = document.createElement("textarea");
                ta.style.marginTop = "0.5rem";
                ta.value = firstKey ? JSON.stringify(examples[firstKey].value, null, 2) : "{}";
                select.onchange = () => {
                  ta.value = JSON.stringify(examples[select.value].value, null, 2);
                };
                const btn = document.createElement("button");
                btn.textContent = "Execute POST";
                btn.style.marginTop = "0.5rem";
                const out = document.createElement("pre");
                out.style.display = "none";
                btn.onclick = async () => {
                  const r = await fetch(path, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: ta.value,
                  });
                  out.style.display = "block";
                  out.textContent = "HTTP " + r.status + "\\n" + JSON.stringify(await r.json(), null, 2);
                };
                card.appendChild(select);
                card.appendChild(ta);
                card.appendChild(btn);
                card.appendChild(out);
              }

              root.appendChild(card);
            }
          }

          const schemasCard = document.createElement("div");
          schemasCard.className = "card";
          schemasCard.innerHTML = "<strong>Schemas</strong><pre>" +
            JSON.stringify(spec.components.schemas, null, 2).replace(/</g, "&lt;") + "</pre>";
          root.appendChild(schemasCard);
        } catch (err) {
          root.textContent = "Failed to load /api-docs.json: " + err.message;
        }
      })();
    </script>
  </body>
</html>`;
