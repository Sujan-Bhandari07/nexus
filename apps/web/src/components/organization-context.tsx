"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { graphqlRequest, unwrapGraphQL } from "../lib/graphql";
import type { Organization } from "../lib/types";

interface OrganizationContextValue {
  organizations: Organization[];
  selectedOrganization: Organization | null;
  selectOrganization: (organizationId: string) => void;
  refetchOrganizations: () => void;
  isLoading: boolean;
  isError: boolean;
}

const OrganizationContext = createContext<OrganizationContextValue | null>(null);

export function OrganizationProvider({ children }: { children: ReactNode }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const organizationsQuery = useQuery({
    queryKey: ["organizations"],
    queryFn: async () => {
      const result = await graphqlRequest<{ organizations: unknown }>("query Organizations { organizations }");
      return unwrapGraphQL<Organization[]>(result.organizations) ?? [];
    },
  });

  useEffect(() => {
    setSelectedId(window.localStorage.getItem("nexus:selected-organization"));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || organizationsQuery.isPending || organizationsQuery.isError) return;
    const organizations = organizationsQuery.data ?? [];
    if (selectedId && organizations.some((organization) => organization.id === selectedId)) {
      return;
    }
    const nextId = organizations[0]?.id ?? null;
    setSelectedId(nextId);
    if (nextId) {
      window.localStorage.setItem("nexus:selected-organization", nextId);
    } else {
      window.localStorage.removeItem("nexus:selected-organization");
    }
  }, [
    organizationsQuery.data,
    organizationsQuery.isError,
    organizationsQuery.isPending,
    ready,
    selectedId,
  ]);

  const selectOrganization = useCallback((organizationId: string) => {
    setSelectedId(organizationId);
    window.localStorage.setItem("nexus:selected-organization", organizationId);
  }, []);
  const refetchOrganizations = useCallback(() => {
    void organizationsQuery.refetch();
  }, [organizationsQuery]);

  const organizations = organizationsQuery.data ?? [];
  const selectedOrganization =
    organizations.find((organization) => organization.id === selectedId) ?? null;

  return (
    <OrganizationContext.Provider
      value={{
        organizations,
        selectedOrganization,
        selectOrganization,
        refetchOrganizations,
        isLoading: organizationsQuery.isPending,
        isError: organizationsQuery.isError,
      }}
    >
      {children}
    </OrganizationContext.Provider>
  );
}

export function useOrganizationContext() {
  const context = useContext(OrganizationContext);
  if (!context) {
    throw new Error("useOrganizationContext must be used within OrganizationProvider.");
  }
  return context;
}
