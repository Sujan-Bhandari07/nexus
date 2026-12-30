"use client";

import Image from "next/image";
import Link from "next/link";
import { Building2, Plus, RefreshCw } from "lucide-react";
import { useOrganizationContext } from "../../../components/organization-context";
import styles from "./organization.module.css";
import { OrganizationListSkeleton } from "../../../components/skeletons";

export default function OrganizationsPage() {
  const {
    organizations,
    selectedOrganization,
    isLoading,
    isError,
    refetchOrganizations,
  } = useOrganizationContext();

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>Workspace settings</span>
          <h1>Organizations</h1>
          <p>Manage the teams and workspaces you belong to.</p>
        </div>
        <Link className={styles.primary} href="/organization/new">
          <Plus aria-hidden="true" />
          New organization
        </Link>
      </header>

      {isLoading ? (
        <OrganizationListSkeleton />
      ) : isError ? (
        <div className={styles.emptyState} role="alert">
          <h2>Organizations could not be loaded</h2>
          <p>Check your connection and try again.</p>
          <button className={styles.secondary} onClick={refetchOrganizations}>
            <RefreshCw aria-hidden="true" />
            Try again
          </button>
        </div>
      ) : organizations.length === 0 ? (
        <div className={styles.emptyState}>
          <Building2 aria-hidden="true" size={24} />
          <h2>Your team starts here</h2>
          <p>Create an organization to bring your projects, people, and work together.</p>
          <Link className={styles.primary} href="/organization/new">
            <Plus aria-hidden="true" />
            Create organization
          </Link>
        </div>
      ) : (
        <div className={styles.organizationList} aria-label="Your organizations">
          {organizations.map((organization) => (
            <Link
              className={styles.organizationRow}
              href={`/organization/${organization.id}`}
              key={organization.id}
            >
              {organization.logo ? (
                <Image
                  alt=""
                  className={styles.logo}
                  height={44}
                  src={organization.logo}
                  unoptimized
                  width={44}
                />
              ) : (
                <span className={styles.logoFallback} aria-hidden="true">
                  {organization.organizationName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span>
                <span className={styles.organizationName}>{organization.organizationName}</span>
                <span className={styles.organizationDescription}>
                  {organization.description || organization.organizationEmail}
                </span>
              </span>
              <span className={styles.rowMeta}>
                {organization.id === selectedOrganization?.id && <span>Selected</span>}
                <span className={styles.role}>
                  {organization.isSuspended ? "Suspended" : "Workspace"}
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
