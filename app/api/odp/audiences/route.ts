
import { NextRequest, NextResponse } from "next/server";

const AUDIENCE_IDS = [
  "packageaudiences", // Verify exact spelling in ODP
  "premier_interested",
  "ultimate_interested",
];

export async function POST(request: NextRequest) {
  try {
    const { vuid } = await request.json();

    console.log("ODP API Key exists:", !!process.env.ODP_PRIVATE_API_KEY);
console.log("ODP Endpoint:", process.env.ODP_GRAPHQL_ENDPOINT);
    if (!vuid) {
      return NextResponse.json(
        { error: "VUID is required" },
        { status: 400 }
      );
    }

    const apiKey = process.env.ODP_PRIVATE_API_KEY;
    const endpoint = process.env.ODP_GRAPHQL_ENDPOINT;

    if (!apiKey || !endpoint) {
      return NextResponse.json(
        { error: "ODP configuration is missing" },
        { status: 500 }
      );
    }

    const query = `
      query CheckPackageAudiences($vuid: String!) {
        customer(vuid: $vuid) {
          audiences(subset: ${JSON.stringify(AUDIENCE_IDS)}) {
            edges {
              node {
                name
              }
            }
          }
        }
      }
    `;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({
        query,
        variables: { vuid },
      }),
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok || result.errors) {
      console.error("ODP GraphQL error:", result.errors || result);

      return NextResponse.json(
        { error: "Unable to retrieve ODP audiences" },
        { status: 502 }
      );
    }

    const audiences =
      result.data?.customer?.audiences?.edges?.map(
        (edge: { node: { name: string } }) => edge.node.name
      ) ?? [];

    return NextResponse.json({ audiences });
  } catch (error) {
    console.error("ODP audience API error:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
