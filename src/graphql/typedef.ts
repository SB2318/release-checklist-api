import { gql } from "graphql-tag";

export const typeDefs = gql`
  enum ReleaseStatus {
    PLANNED
    ONGOING
    DONE
  }

  type ReleaseStep {
    id: ID!
    label: String!
    description: String!
    completed: Boolean!
  }

  type Release {
    id: ID!
    name: String!
    releaseDate: String!
    additionalInfo: String
    status: ReleaseStatus!
    steps: [ReleaseStep!]!
    completedSteps: [String!]!
    createdAt: String!
    updatedAt: String!
  }

  type Query {
    releases: [Release!]!
    release(id: ID!): Release
  }

  type Mutation {
    createRelease(
      name: String!
      releaseDate: String!
      additionalInfo: String
    ): Release!

    updateRelease(
      id: ID!
      additionalInfo: String
    ): Release!

    toggleReleaseStep(
      releaseId: ID!
      stepId: ID!
    ): Release!

    deleteRelease(id: ID!): Boolean!
  }
`;