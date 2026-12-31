import type { Requirement } from "@briefready/shared";

/**
 * Normalizes whitespace (including line breaks and repeated spaces) and case
 * so that quote verification tolerates benign formatting differences without
 * accepting paraphrased or fabricated text.
 */
export function normalizeForQuoteCheck(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function isQuoteInSource(quote: string, originalRequest: string): boolean {
  const normalizedQuote = normalizeForQuoteCheck(quote);
  if (!normalizedQuote) return false;
  const normalizedSource = normalizeForQuoteCheck(originalRequest);
  return normalizedSource.includes(normalizedQuote);
}

export interface EvidenceValidationResult {
  requirements: Requirement[];
  warnings: string[];
  failedEvidenceIds: string[];
}

/**
 * Deterministically validates every requirement's evidenceQuote against the
 * immutable originalRequest.
 * - Missing items must have evidenceQuote = null and a whyItMatters reason.
 * - Confirmed items whose quote is not found in the source are downgraded to
 *   "unclear" and flagged for user review (never silently left as confirmed).
 * - Unclear items with unverified quotes are marked evidenceVerified: false.
 */
export function validateEvidence(
  requirements: Requirement[],
  originalRequest: string
): EvidenceValidationResult {
  const warnings: string[] = [];
  const failedEvidenceIds: string[] = [];

  const validated = requirements.map((req) => {
    if (req.status === "missing") {
      const cleaned: Requirement = {
        ...req,
        evidenceQuote: null,
        evidenceVerified: undefined,
        whyItMatters:
          req.whyItMatters?.trim() ||
          "This detail affects scope, delivery, or acceptance and was not stated in the request.",
      };
      return cleaned;
    }

    // User-verified items added/edited manually can stand without a quote
    if (req.userVerified && !req.evidenceQuote) {
      return {
        ...req,
        evidenceVerified: false,
      };
    }

    if (!req.evidenceQuote || !isQuoteInSource(req.evidenceQuote, originalRequest)) {
      failedEvidenceIds.push(req.id);
      const downgradedStatus = req.status === "confirmed" ? "unclear" : req.status;
      warnings.push(
        `Evidence quote for "${req.title}" could not be verified verbatim against the original request and was flagged for review.`
      );
      return {
        ...req,
        status: downgradedStatus,
        evidenceVerified: false,
        whyItMatters:
          req.whyItMatters?.trim() ||
          "The supporting quote could not be verified exactly in the original request. Please review before confirming.",
      };
    }

    return {
      ...req,
      evidenceVerified: true,
    };
  });

  return {
    requirements: validated,
    warnings,
    failedEvidenceIds,
  };
}
