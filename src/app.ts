import { ApolloServer, HeaderMap } from "@apollo/server";
import cors from "cors";
import express, { type Request, type Response } from "express";
import { typeDefs } from "./graphql/typedef";
import { releaseResolvers } from "./modules/releases/releases.resolvers";

export const createApolloServer = () => {
  return new ApolloServer({
    typeDefs,
    resolvers: releaseResolvers,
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

      return formattedError;
    },
  });
};

export const createApp = () => {
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.set("trust proxy", 1);

  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      service: "release-checklist-api",
      timestamp: new Date().toISOString(),
    });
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
