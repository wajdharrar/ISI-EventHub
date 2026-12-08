import { graphqlRequest } from "../api/graphql";
import type { CreateUserInput } from "../models/imputs/createUserInput";
import type { LoginUserInput } from "../models/imputs/loginUserInput";
import type { LoginUserResponse } from "../models/response/LoginUserResponse";
import type { User } from "../models/user";

export function getUsers(): Promise<{ users: User[] }> {
  return graphqlRequest<{ users: User[] }>(`
    query {
      users {
        id
        fullName
        email
        isExternalParticipant
        university
        affiliation
        password
        role
      }
    }
  `);
}

export function createUser(input: CreateUserInput): Promise<{ createUser: User }> {
    console.log("Creating user with input:", input);
  return graphqlRequest<{ createUser: User }>(
    `
      mutation CreateUser($input: CreateUserInput!) {
        createUser(input: $input) {
          id
          fullName
          email
          isExternalParticipant
          university
          affiliation
          password
          role
        }
      }
    `,
    { input }
  );
}

export function loginUser(
  input: LoginUserInput
): Promise<{ loginUser: LoginUserResponse }> {
  return graphqlRequest<{ loginUser: LoginUserResponse }>(
    `
      mutation LoginUser($input: LoginUserInput!) {
        loginUser(input: $input) {
          authenticated
          message
          user {
            id
            fullName
            email
            isExternalParticipant
            university
            affiliation
            role
          }
        }
      }
    `,
    { input }
  );
}