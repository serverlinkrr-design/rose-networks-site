import { getDashboardMetrics, listUpcomingJobs } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = requireAdmin(request);
  if (auth instanceof Response) return auth;
  return Response.json({
    metrics: getDashboardMetrics(),
    upcoming: listUpcomingJobs(),
  });
}
