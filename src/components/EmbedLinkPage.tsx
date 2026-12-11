//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import { useParams } from "react-router-dom";
import type { OrgAppManifest, OrgAppLinkEmbedItem } from "@/types/orgAppManifest";
import { getSections, walkNavItems } from "@/types/orgAppManifest";
import { getSafeEmbedLinkUrl } from "@/lib/fabricUrls";

interface EmbedLinkPageProps {
    manifest: OrgAppManifest;
}

/**
 * Renders a `linkEmbed` nav item — a sandboxed iframe whose `src` is the
 * URL baked into the Org App definition.
 *
 * The URL is only embedded when it is an `https:` URL on an allowed
 * Power BI host (see `getSafeEmbedLinkUrl`); anything else renders a
 * message instead of an iframe. If the user's browser has no
 * authenticated session against that host, they'll see the host's
 * sign-in flow inside the iframe and must authenticate there.
 */
export function EmbedLinkPage({ manifest }: EmbedLinkPageProps) {
    const { elementId } = useParams<{ elementId: string }>();
    const link = findEmbedLink(manifest, elementId ?? "");
    const src = getSafeEmbedLinkUrl(link?.url);

    if (!link || !src) {
        return (
            <div className="flex h-full items-center justify-center bg-background p-l">
                <div className="text-300 text-muted-foreground">
                    {link
                        ? "This link can't be embedded. Only Power BI links are supported."
                        : "Embedded link not found."}
                </div>
            </div>
        );
    }

    return (
        <iframe
            key={link.elementId}
            title={link.displayName}
            src={src}
            className="h-full w-full border-0"
            sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-popups-to-escape-sandbox allow-downloads"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
        />
    );
}

function findEmbedLink(
    manifest: OrgAppManifest,
    elementId: string,
): OrgAppLinkEmbedItem | undefined {
    for (const section of getSections(manifest.nav)) {
        for (const it of walkNavItems(section.items)) {
            if (it.kind === "linkEmbed" && it.elementId === elementId) return it;
        }
    }
    return undefined;
}
