const GRAPHQL_ENDPOINT = "http://localhost:8080/graphql";

export async function graphqlRequest<T>(
  query: string,
  variables?: Record<string, unknown>
): Promise<T> {
  // 1. Send a POST request to your Spring Boot GraphQL endpoint
  const response = await fetch(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });

  // 2. Parse the JSON response body: { data?: T, errors?: Array<{ message: string }> }
  const json = await response.json();

  // 3. Throw an Error if the HTTP request failed OR GraphQL returned errors
  if (!response.ok || json.errors) {
    const message =
      json.errors?.map((e: { message: string }) => e.message).join("; ") ||
      `HTTP ${response.status}`;
    throw new Error(message);
  }

  // 4. Return only the `data` object typed as <T>
  return json.data as T;
}