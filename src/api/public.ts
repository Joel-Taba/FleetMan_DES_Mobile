import { apiFetch } from "./client";
import type { PublicStatsResponse, PublicSubscriptionPlan, RegisterManagerBody } from "./deskTypes";

const P = "/api/v1";

export const PublicApi = {
  subscriptionPlans: () => apiFetch<PublicSubscriptionPlan[]>(`${P}/public/subscription-plans`, { auth: false }),
  registerManager: (body: RegisterManagerBody) =>
    apiFetch<{ id: string; status: string; message: string }>(`${P}/public/register-manager`, { method: "POST", body, auth: false }),
  publicStats: () => apiFetch<PublicStatsResponse>(`${P}/health/public-stats`, { auth: false }),
};
