import { isIP } from "node:net";
import { riskTiers } from "../types.js";

export const abuseipdbPreviewCapability = "security.abuseipdb.preview";

function validInput(input) {
  return !!input && typeof input === "object" && !Array.isArray(input) &&
    Object.keys(input).length === 1 && Object.hasOwn(input, "ip") &&
    typeof input.ip === "string" && !input.ip.includes("%") && isIP(input.ip) !== 0;
}

// Intentionally no HTTP client, process execution, secrets or live lookup.
export function createAbuseipdbPreviewTool() {
  return Object.freeze({
    id: abuseipdbPreviewCapability,
    riskTier: riskTiers.READ_ONLY,
    productionEnabled: false,
    validateInput: validInput,
    async execute(input, context) {
      if (!validInput(input) || !context?.operation ||
          context.operation.capability !== abuseipdbPreviewCapability ||
          context.operation.dryRun !== true ||
          !["development", "test"].includes(context.environment)) {
        throw new Error("abuseipdb_preview_blocked");
      }
      return Object.freeze({
        status: "preview_only",
        ip: input.ip,
        networkRequest: false,
        publicAddressVerified: false,
        liveLookupEnabled: false
      });
    }
  });
}
