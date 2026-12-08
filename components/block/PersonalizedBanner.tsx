
"use client";

import { useCallback, useEffect, useState } from "react";

type Audience =
    | "packageaudiences"
    | "premier_interested"
    | "ultimate_interested"
    | "default";

type BannerConfig = {
    title: string;
    description: string;
    discount: string;
    background: string;
};

type AudienceResponse = {
    audiences: string[];
    error?: string;
};

const PACKAGE_AUDIENCE_MAP: Record<string, Audience> = {
    choice: "packageaudiences",
    premier: "premier_interested",
    ultimate: "ultimate_interested",
};

const STORAGE_KEY = "selected_package";

const BANNERS: Record<Audience, BannerConfig> = {
    ultimate_interested: {
        title: "Exclusive Ultimate Offer!",
        description: "Enjoy our special offer on the Ultimate package.",
        discount: "15% OFF",
        background: "#553399",
    },
    premier_interested: {
        title: "Special Premier Offer!",
        description: "Unlock exclusive savings with our Premier package.",
        discount: "10% OFF",
        background: "#1769aa",
    },
    packageaudiences: {
        title: "Choice Package Offer!",
        description: "Get a special discount on your Choice package.",
        discount: "5% OFF",
        background: "#16834a",
    },
    default: {
        title: "Discover Our Special Offers!",
        description: "Explore our packages and find the right offer for you.",
        discount: "SPECIAL OFFERS",
        background: "#333333",
    },
};

function getAudienceFromPackage(packageId: string): Audience {
    return PACKAGE_AUDIENCE_MAP[packageId.toLowerCase()] ?? "default";
}

function wait(milliseconds: number) {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export default function PersonalizedBanner() {
    const [audience, setAudience] = useState<Audience | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Wait for ODP to provide the visitor VUID.
    const getVuid = useCallback(async (): Promise<string | null> => {
        for (let attempt = 0; attempt < 30; attempt++) {
            const vuid = window.zaius?.VUID;

            if (vuid) {
                return vuid.replace(/-/g, "");
            }

            await wait(500);
        }

        return null;
    }, []);

    // Retrieve audience membership through our Next.js API.
    const fetchOdpAudiences = useCallback(
        async (): Promise<string[]> => {
            const vuid = await getVuid();

            if (!vuid) {
                throw new Error("ODP visitor VUID is not available.");
            }

            const response = await fetch("/api/odp/audiences", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ vuid }),
                cache: "no-store",
            });

            const data: AudienceResponse = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "ODP audience lookup failed.");
            }

            return data.audiences ?? [];
        },
        [getVuid]
    );

    // Initial page load: restore a selection or use ODP audience membership.
    useEffect(() => {
        let cancelled = false;

        const initializeBanner = async () => {
            try {
                const savedPackage = sessionStorage.getItem(STORAGE_KEY);

                if (savedPackage) {
                    const savedAudience = getAudienceFromPackage(savedPackage);

                    if (savedAudience !== "default") {
                        const audiences = await fetchOdpAudiences();

                        if (cancelled) return;

                        if (audiences.includes(savedAudience)) {
                            setAudience(savedAudience);
                            return;
                        }

                        // The saved selection is not confirmed by ODP.
                        sessionStorage.removeItem(STORAGE_KEY);
                    }
                }

                const audiences = await fetchOdpAudiences();

                if (cancelled) return;

                // Priority applies only when no saved selection is confirmed.
                const matchedAudience: Audience =
                    audiences.includes("ultimate_interested")
                        ? "ultimate_interested"
                        : audiences.includes("premier_interested")
                            ? "premier_interested"
                            : audiences.includes("packageaudiences")
                                ? "packageaudiences"
                                : "default";

                setAudience(matchedAudience);
            } catch (err) {
                console.error("ODP initial audience lookup failed:", err);

                if (!cancelled) {
                    setError("Unable to retrieve personalized offers.");
                    setAudience("default");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        initializeBanner();

        return () => {
            cancelled = true;
        };
    }, [fetchOdpAudiences]);

    // On package selection, verify the selected audience through GraphQL.
    useEffect(() => {
        let cancelled = false;
        let requestNumber = 0;

        const handlePackageSelected = async (event: Event) => {
            const customEvent = event as CustomEvent<{
                packageId: string;
            }>;

            const packageId = customEvent.detail?.packageId?.toLowerCase();

            if (!packageId) return;

            const expectedAudience = getAudienceFromPackage(packageId);

            if (expectedAudience === "default") return;

            const currentRequest = ++requestNumber;

            setLoading(true);
            setError(null);

            try {
                // ODP processes events asynchronously, so retry the lookup.
                let matched = false;

                for (let attempt = 0; attempt < 5; attempt++) {
                    if (attempt > 0) {
                        await wait(2000);
                    }

                    const audiences = await fetchOdpAudiences();

                    if (cancelled || currentRequest !== requestNumber) {
                        return;
                    }

                    console.log("ODP GraphQL audiences:", audiences);
                    console.log("Selected audience:", expectedAudience);

                    if (audiences.includes(expectedAudience)) {
                        matched = true;
                        break;
                    }
                }

                if (cancelled || currentRequest !== requestNumber) return;

                if (matched) {
                    setAudience(expectedAudience);
                    sessionStorage.setItem(STORAGE_KEY, packageId);
                    setError(null);
                } else {
                    setError(
                        "ODP has not confirmed this audience yet. The previous banner is retained."
                    );
                }
            } catch (err) {
                console.error("ODP package audience lookup failed:", err);

                if (!cancelled && currentRequest === requestNumber) {
                    setError("Unable to verify the selected audience with ODP.");
                }
            } finally {
                if (!cancelled && currentRequest === requestNumber) {
                    setLoading(false);
                }
            }
        };

        window.addEventListener("package-selected", handlePackageSelected);

        return () => {
            cancelled = true;
            window.removeEventListener(
                "package-selected",
                handlePackageSelected
            );
        };
    }, [fetchOdpAudiences]);

    if (loading && !audience) {
        return <p>Loading personalized offers...</p>;
    }

    if (!audience) return null;

    const banner = BANNERS[audience];

    return (
        <section
            style={{
                backgroundColor: banner.background,
                color: "#ffffff",
                padding: "35px 25px",
                borderRadius: "12px",
                textAlign: "center",
                margin: "20px 14px",
                transition: "background-color 0.3s ease",
            }}
        >
            <h2
                style={{
                    fontSize: "28px",
                    fontWeight: "bold",
                    marginBottom: "12px",
                }}
            >
                {banner.title}
            </h2>

            <p style={{ marginBottom: "15px" }}>
                {banner.description}
            </p>

            <h3 style={{ fontSize: "32px", fontWeight: "bold" }}>
                {banner.discount}
            </h3>

            <p style={{ marginTop: "12px", fontSize: "12px" }}>
                {audience === "default"
                    ? "Explore our available packages."
                    : "Personalized offer based on your ODP audience."}
            </p>

            {loading && (
                <p style={{ marginTop: "12px", fontSize: "12px" }}>
                    Verifying your selection...
                </p>
            )}

            {error && (
                <p
                    role="status"
                    style={{ marginTop: "12px", fontSize: "12px" }}
                >
                    {error}
                </p>
            )}
        </section>
    );
}
