import { gql } from "@apollo/client";

export const RELEASE_FIELDS = gql`
  fragment ReleaseFields on Release {
    id
    name
    releaseDate
    additionalInfo
    status
    completedSteps
    steps {
      id
      label
      description
      completed
    }
    createdAt
    updatedAt
  }
`;

export const GET_RELEASES = gql`
  ${RELEASE_FIELDS}
  query Releases {
    releases {
      ...ReleaseFields
    }
  }
`;

export const GET_RELEASE = gql`
  ${RELEASE_FIELDS}
  query Release($id: ID!) {
    release(id: $id) {
      ...ReleaseFields
    }
  }
`;

export const CREATE_RELEASE = gql`
  ${RELEASE_FIELDS}
  mutation CreateRelease(
    $name: String!
    $releaseDate: String!
    $additionalInfo: String
  ) {
    createRelease(
      name: $name
      releaseDate: $releaseDate
      additionalInfo: $additionalInfo
    ) {
      ...ReleaseFields
    }
  }
`;

export const UPDATE_RELEASE = gql`
  ${RELEASE_FIELDS}
  mutation UpdateRelease($id: ID!, $additionalInfo: String) {
    updateRelease(id: $id, additionalInfo: $additionalInfo) {
      ...ReleaseFields
    }
  }
`;

export const TOGGLE_RELEASE_STEP = gql`
  ${RELEASE_FIELDS}
  mutation ToggleReleaseStep($releaseId: ID!, $stepId: ID!) {
    toggleReleaseStep(releaseId: $releaseId, stepId: $stepId) {
      ...ReleaseFields
    }
  }
`;

export const DELETE_RELEASE = gql`
  mutation DeleteRelease($id: ID!) {
    deleteRelease(id: $id)
  }
`;
