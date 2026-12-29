import { api, GRAPHQL_URL, type ApiResponse } from "./api";

interface GraphQLResponse<T> {
  data?: T;
  errors?: Array<{ message?: string }>;
}

export async function graphqlRequest<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const { data } = await api.post<GraphQLResponse<T>>(GRAPHQL_URL, { query, variables });
  if (data.errors?.length) throw new Error(data.errors.map((error) => error.message || "GraphQL request failed.").join("; "));
  if (!data.data) throw new Error("The GraphQL server returned no data.");
  return data.data;
}

export function unwrapGraphQL<T>(response: unknown): T {
  if (response && typeof response === "object" && "success" in response && "data" in response) {
    const wrapped = response as ApiResponse<T>;
    if (!wrapped.success) throw new Error(wrapped.message || "The request failed.");
    return wrapped.data;
  }
  return response as T;
}
