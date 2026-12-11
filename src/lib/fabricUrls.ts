//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import type { OrgAppManifest } from "@/types/orgAppManifest";

/**
 * Origin used for both report embeds and "Open in Power BI" deep links.
 *
 * Comes from rayfin's `VITE_FABRIC_PORTAL_URL` (populated by `rayfin up`).
 * The Fabric portal serves both the Org App experience and the report
 * embed endpoint on the same host (e.g. `https://app.fabric.microsoft.com`),
 * so a single origin is enough — no separate "powerbi.com" mapping needed.
 *
 * Fallback is the **production** Fabric portal — this is the right default
 * for every deployed build.
 */
export function getFabricOrigin(): string {
    const raw = import.meta.env.VITE_FABRIC_PORTAL_URL ?? "https://app.fabric.microsoft.com";
    return raw.replace(/\/+$/, "");
}

/**
 * Hosts allowed as the iframe `src` for `linkEmbed` nav items. Subset of
 * the Power BI embed SDK allowlist (PowerBIClients
 * `trident/libs/embed/src/lib/embed-url.ts`).
 */
const ALLOWED_EMBED_HOSTS: ReadonlySet<string> = new Set([
    "app.powerbi.com",
    "msit.powerbi.com",
]);

/**
 * Validate an author-supplied `linkEmbed` URL before it is used as an
 * iframe `src`. Returns the normalized URL when it is `https:` on an
 * allowed Power BI host (no credentials, no custom port), otherwise
 * `undefined`. Rejects `javascript:`/`data:` URLs, lookalike hosts and
 * relative URLs.
 */
export function getSafeEmbedLinkUrl(raw: string | undefined): string | undefined {
    if (typeof raw !== "string") return undefined;

    let url: URL;
    try {
        url = new URL(raw.trim());
    } catch {
        return undefined;
    }

    if (url.protocol !== "https:" || url.username || url.password || url.port) return undefined;
    // URL.hostname is already lowercased by the parser.
    if (!ALLOWED_EMBED_HOSTS.has(url.hostname)) return undefined;

    return url.toString();
}

/** Build the secure-embed URL for a single Power BI report. */
export function getReportEmbedUrl(args: {
    reportItemId: string;
    workspaceId: string;
    tenantId?: string;
}): string {
    const url = new URL(`${getFabricOrigin()}/reportEmbed`);
    url.searchParams.set("reportId", args.reportItemId);
    url.searchParams.set("groupId", args.workspaceId);
    url.searchParams.set("autoAuth", "true");
    url.searchParams.set("actionBarEnabled", "true");
    url.searchParams.set("reportCopilotInEmbed", "true");
    if (args.tenantId) url.searchParams.set("ctid", args.tenantId);
    return url.toString();
}

/**
 * Build the secure-embed URL for a paginated (RDL) report.
 *
 * The portal uses `/rdlEmbed` (not `/reportEmbed`) for paginated reports;
 * everything else (`autoAuth`, `ctid`, `groupId`) is identical.
 */
export function getRdlEmbedUrl(args: {
    reportItemId: string;
    workspaceId: string;
    tenantId?: string;
}): string {
    const url = new URL(`${getFabricOrigin()}/rdlEmbed`);
    url.searchParams.set("reportId", args.reportItemId);
    url.searchParams.set("groupId", args.workspaceId);
    url.searchParams.set("autoAuth", "true");
    if (args.tenantId) url.searchParams.set("ctid", args.tenantId);
    return url.toString();
}

/**
 * Deep link to open the whole Org App in the Power BI / Fabric portal.
 *
 * The Fabric portal uses `/groups/{ws}/orgapps/{appId}` for Org Apps.
 * The legacy `/groups/{ws}/apps/{appId}` path is for classic
 * Power BI apps and 404s for Org Apps.
 */
export function getOpenAppUrl(manifest: OrgAppManifest): string {
    const url = new URL(`${getFabricOrigin()}/groups/${manifest.workspaceId}/orgapps/${manifest.orgAppId}`);
    if (manifest.tenantId) url.searchParams.set("ctid", manifest.tenantId);
    return url.toString();
}

/**
 * Deep link to open a single Power BI report inside the Org App in the
 * Power BI / Fabric portal.
 *
 * Note: the path segment is **singular** `report` (matches the portal
 * URL `/groups/{ws}/orgapps/{appId}/report/{reportId}`), not `reports`.
 */
export function getOpenReportUrl(
    manifest: OrgAppManifest,
    reportItemId: string,
): string {
    const url = new URL(`${getFabricOrigin()}/groups/${manifest.workspaceId}/orgapps/${manifest.orgAppId}/report/${reportItemId}`);
    if (manifest.tenantId) url.searchParams.set("ctid", manifest.tenantId);
    return url.toString();
}

/**
 * Deep link to open a paginated (RDL) report inside the Org App in the
 * portal. Same path structure as `getOpenReportUrl`; the portal handles
 * the artifact-type lookup server-side.
 */
export function getOpenRdlUrl(
    manifest: OrgAppManifest,
    reportItemId: string,
): string {
    return getOpenReportUrl(manifest, reportItemId);
}
