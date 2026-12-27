import { ApolloServer, HeaderMap } from "@apollo/server";
import cors, { type CorsOptions } from "cors";
import express, { type Request, type Response } from "express";
import { env } from "./config/env";
import { checkDatabaseConnection } from "./db/pool";
import { openApiSpec, swaggerUiHtml } from "./docs/openapi";
import { typeDefs } from "./graphql/typedef";
import {
  createComplexityLimitRule,
  createDepthLimitRule,
} from "./graphql/validation-rules";
import { releaseResolvers } from "./modules/releases/releases.resolvers";

function buildCorsOptions(): CorsOptions {
  const configuredOrigins = env.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (configuredOrigins.length === 0) {
    return env.NODE_ENV === "production" ? { origin: false } : {};
  }

  return {
    origin(origin, callback) {
      if (!origin || configuredOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("Origin not allowed by CORS"));
    },
  };
}

export const createApolloServer = () => {
  const introspectionEnabled =
    env.GRAPHQL_INTROSPECTION ?? env.NODE_ENV !== "production";

  return new ApolloServer({
    typeDefs,
    resolvers: releaseResolvers,
    introspection: introspectionEnabled,
    validationRules: [
      createDepthLimitRule(env.GRAPHQL_MAX_DEPTH),
      createComplexityLimitRule(env.GRAPHQL_MAX_COMPLEXITY),
    ],
    formatError(formattedError) {
      const code = formattedError.extensions?.code;

      if (code === "BAD_USER_INPUT" || code === "NOT_FOUND") {
        return {
          message: formattedError.message,
          extensions: { code },
          ...(formattedError.locations
            ? { locations: formattedError.locations }
            : {}),
          ...(formattedError.path ? { path: formattedError.path } : {}),
        };
      }

      if (code === "INTERNAL_SERVER_ERROR") {
        return {
          message: "Internal server error",
          extensions: { code: "INTERNAL_SERVER_ERROR" },
          ...(formattedError.path ? { path: formattedError.path } : {}),
        };
      }

      return {
        message: formattedError.message,
        ...(code ? { extensions: { code } } : {}),
        ...(formattedError.locations
          ? { locations: formattedError.locations }
          : {}),
        ...(formattedError.path ? { path: formattedError.path } : {}),
      };
    },
  });
};

export const createApp = () => {
  const app = express();

  app.disable("x-powered-by");
  app.use(cors(buildCorsOptions()));
  app.use(express.json({ limit: env.REQUEST_BODY_LIMIT }));
  app.set("trust proxy", 1);

  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      service: "release-checklist-api",
      timestamp: new Date().toISOString(),
    });
  });

  app.get("/ready", async (_req, res) => {
    try {
      await checkDatabaseConnection();
      res.status(200).json({
        status: "ready",
        service: "release-checklist-api",
        database: "connected",
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.status(503).json({
        status: "not_ready",
        service: "release-checklist-api",
        database: "disconnected",
        timestamp: new Date().toISOString(),
      });
    }
  });

  app.get("/api-docs.json", (_req, res) => {
    res.status(200).json(openApiSpec);
  });

  app.get("/api-docs", (_req, res) => {
    res.status(200).type("html").send(swaggerUiHtml);
  });

  return app;
};

export const createAppWithGraphQL = async () => {
  const app = createApp();
  const apolloServer = createApolloServer();

  await apolloServer.start();

  app.all("/graphql", async (req: Request, res: Response) => {
    const headers = new HeaderMap();

    for (const [key, value] of Object.entries(req.headers)) {
      if (value !== undefined) {
        headers.set(key, Array.isArray(value) ? value.join(", ") : value);
      }
    }

    const queryIndex = req.originalUrl.indexOf("?");
    const search = queryIndex >= 0 ? req.originalUrl.slice(queryIndex) : "";

    const httpGraphQLResponse = await apolloServer.executeHTTPGraphQLRequest({
      httpGraphQLRequest: {
        method: req.method.toUpperCase(),
        headers,
        search,
        body: req.body,
      },
      context: async () => ({}),
    });

    for (const [key, value] of httpGraphQLResponse.headers) {
      res.setHeader(key, value);
    }

    res.status(httpGraphQLResponse.status ?? 200);

    if (httpGraphQLResponse.body.kind === "complete") {
      res.send(httpGraphQLResponse.body.string);
      return;
    }

    for await (const chunk of httpGraphQLResponse.body.asyncIterator) {
      res.write(chunk);
    }
    res.end();
  });

  return { app, apolloServer };
};
