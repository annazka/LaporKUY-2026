import { createCircuitBreaker } from "./sentinelx-breaker.mjs";

let breaker;
export function getSentinelXBreaker() {
  breaker ??= createCircuitBreaker({
    databaseUrl: process.env.SENTINELX_STATE_SUPABASE_URL,
    databaseKey: process.env.SENTINELX_STATE_SUPABASE_SECRET_KEY,
    applicationId: process.env.SENTINELX_APPLICATION_ID,
    agentId: process.env.SENTINELX_AGENT_ID,
    controlToken: process.env.SENTINELX_CONTROL_TOKEN,
  });
  return breaker;
}
