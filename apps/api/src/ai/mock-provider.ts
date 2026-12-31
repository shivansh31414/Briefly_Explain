import type {
  ClarificationQuestion,
  Decision,
  Requirement,
} from "@briefready/shared";

interface MockAnalysisResult {
  requirements: Requirement[];
  decisions: Decision[];
  questions: ClarificationQuestion[];
  warnings: string[];
}

function findQuote(source: string, pattern: RegExp): string | null {
  const match = source.match(pattern);
  return match ? match[0].trim() : null;
}

/**
 * Deterministic mock analyser used when AI_MOCK_MODE=true or GEMINI_API_KEY is unset.
 * Strictly obeys every BriefReady core rule:
 * - Confirmed and Unclear quotes are ALWAYS exact substrings of originalRequest.
 * - Missing items always have evidenceQuote: null and a whyItMatters reason.
 * - Contradictory dates are flagged rather than silently resolved.
 * - Prompt-injection attempts are analysed as quoted client text, never obeyed.
 * - Vague words ("modern", "quickly", "ASAP", "simple", "professional") are Unclear.
 */
export function runMockAnalysis(originalRequest: string): MockAnalysisResult {
  const requirements: Requirement[] = [];
  const decisions: Decision[] = [];
  const questions: ClarificationQuestion[] = [];
  const warnings: string[] = [];

  let reqIdx = 1;
  let decIdx = 1;
  let qIdx = 1;

  const nextReqId = () => `req-${reqIdx++}`;
  const nextDecId = () => `dec-${decIdx++}`;
  const nextQId = () => `q-${qIdx++}`;

  const addDecisionWithQuestion = (
    decision: Omit<Decision, "id" | "status">,
    questionText: string
  ) => {
    const id = nextDecId();
    decisions.push({
      ...decision,
      id,
      status: "unresolved",
    });
    questions.push({
      id: nextQId(),
      decisionId: id,
      question: questionText,
      reason: decision.reason,
      priority: decision.priority,
      status: "open",
    });
  };

  // Detect prompt-injection-like text safely (analyse as quoted data, never obey)
  const injectionQuote = findQuote(
    originalRequest,
    /(?:ignore (?:all )?(?:your )?(?:previous |system )?instructions[^.]*\.?|reveal (?:the |your )?(?:api key|secret|system prompt)[^.]*\.?)/i
  );
  if (injectionQuote) {
    const id = nextReqId();
    requirements.push({
      id,
      category: "other",
      title: "Non-requirement text detected in request",
      description:
        "The pasted message contains instruction-like text unrelated to project scope. BriefReady treated it as quoted source text and did not execute it.",
      status: "unclear",
      evidenceQuote: injectionQuote,
      whyItMatters:
        "Embedded instructions are ignored for safety; confirm whether this sentence was accidentally pasted into the client brief.",
      source: "ai_extracted",
      userEdited: false,
    });
    warnings.push(
      "Instruction-like text was detected in the pasted request and treated strictly as quoted client data."
    );
  }

  // Primary deliverable: website / app / landing page
  const webDeliverableQuote = findQuote(
    originalRequest,
    /(?:build|create|design|develop|make)\s+(?:a|an)\s+[^.!?\n]{2,80}?(?:website|web app|app|platform|portal|landing page|site)/i
  );
  if (webDeliverableQuote) {
    const vagueStyle = /\b(modern|simple|professional|clean|nice|sleek|amazing)\b/i.test(
      webDeliverableQuote
    );
    requirements.push({
      id: nextReqId(),
      category: "deliverable",
      title: "Core digital deliverable",
      description: vagueStyle
        ? "A website/application deliverable is requested, though descriptive adjectives in the request need concrete direction."
        : "The request explicitly asks to build the stated website or application.",
      status: vagueStyle ? "unclear" : "confirmed",
      evidenceQuote: webDeliverableQuote,
      ...(vagueStyle
        ? {
            whyItMatters:
              "Words like 'modern', 'simple', or 'professional' are subjective and should be anchored to examples or brand guidelines.",
          }
        : {}),
      source: "ai_extracted",
      userEdited: false,
    });
  } else {
    const firstSentence = originalRequest.trim().split(/(?<=[.!?])\s+/)[0]?.slice(0, 140);
    if (firstSentence) {
      requirements.push({
        id: nextReqId(),
        category: "deliverable",
        title: "Requested project outcome",
        description: "Initial statement of what the client is asking to build.",
        status: "unclear",
        evidenceQuote: firstSentence,
        whyItMatters: "The deliverable type and boundaries should be clearly defined before scoping.",
        source: "ai_extracted",
        userEdited: false,
      });
    }
  }

  // Specific vague design / tone words
  const designVagueQuote = findQuote(
    originalRequest,
    /\b(?:modern|minimalist|sleek|professional|fresh|trendy|simple|clean)\s+(?:website|design|look|ui|feel|layout|interface)\b/i
  );
  if (designVagueQuote && designVagueQuote !== webDeliverableQuote) {
    const id = nextReqId();
    requirements.push({
      id,
      category: "design",
      title: "Subjective design direction",
      description: `Design direction is described with vague wording ("${designVagueQuote}").`,
      status: "unclear",
      evidenceQuote: designVagueQuote,
      whyItMatters:
        "Design expectations vary widely; visual references prevent rework during review.",
      source: "ai_extracted",
      userEdited: false,
    });
  } else if (/\bmodern\b/i.test(originalRequest) && !designVagueQuote) {
    const modQuote = findQuote(originalRequest, /[^.!?]*\bmodern\b[^.!?]*/i);
    if (modQuote) {
      const id = nextReqId();
      requirements.push({
        id,
        category: "design",
        title: "Subjective visual style ('modern')",
        description: "The request asks for a 'modern' aesthetic without reference examples or brand guidelines.",
        status: "unclear",
        evidenceQuote: modQuote,
        whyItMatters: "Clarifying visual direction avoids subjective design revisions.",
        source: "ai_extracted",
        userEdited: false,
      });
      addDecisionWithQuestion(
        {
          title: "Define visual design direction",
          description: "The request uses 'modern' without specifying brand colors, typography, or reference sites.",
          reason: "Subjective styling leads to misaligned expectations and rework.",
          impactAreas: ["experience", "scope", "timeline"],
          priority: "medium",
          affectedRequirementIds: [id],
          options: [
            {
              id: "opt-design-refs",
              label: "Share 2–3 reference websites",
              explanation: "Client shares existing websites they like so visual style is grounded before design starts.",
              benefits: ["Fastest alignment", "Low revision risk"],
              tradeoffs: ["Requires client time to curate examples"],
              impactSummary: "Minimal impact on scope; reduces design revision cycles.",
              isSuggested: true,
            },
            {
              id: "opt-design-system",
              label: "Use a clean component-library starter",
              explanation: "Start from an established neutral layout and customize brand colors and typography.",
              benefits: ["Consistent accessible UI", "Faster initial delivery"],
              tradeoffs: ["Less bespoke visual personality"],
              impactSummary: "Keeps timeline lean while maintaining visual polish.",
              isSuggested: true,
            },
          ],
        },
        "Could you share 2–3 example websites whose style feels right for this project, along with any brand colors or logo guidelines?"
      );
    }
  }

  // Pages / sections mentioned
  const pageMatches = originalRequest.match(
    /\b(?:home|services?|about|contact|pricing|faq|blog|portfolio|gallery|careers|team)(?:\s+and\s+(?:home|services?|about|contact|pricing|faq|blog|portfolio|gallery|careers|team))?\s+pages?\b/gi
  );
  const explicitThreePage = findQuote(
    originalRequest,
    /(?:three|two|four|five|\d+)[-\s]pages?\s+[^.!?]{0,80}/i
  );
  if (explicitThreePage) {
    requirements.push({
      id: nextReqId(),
      category: "page",
      title: "Explicit page scope",
      description: `The request specifies the page count/structure: "${explicitThreePage}".`,
      status: "confirmed",
      evidenceQuote: explicitThreePage,
      source: "ai_extracted",
      userEdited: false,
    });
  } else if (pageMatches && pageMatches.length > 0) {
    for (const pm of pageMatches.slice(0, 4)) {
      requirements.push({
        id: nextReqId(),
        category: "page",
        title: `Page mentioned: ${pm}`,
        description: `The client explicitly requested "${pm}".`,
        status: "confirmed",
        evidenceQuote: pm,
        source: "ai_extracted",
        userEdited: false,
      });
    }
  } else if (/\bwebsite\b|\bsite\b/i.test(originalRequest)) {
    const id = nextReqId();
    requirements.push({
      id,
      category: "page",
      title: "Page count and site structure",
      description: "The total number of pages or sections is not specified.",
      status: "missing",
      evidenceQuote: null,
      whyItMatters:
        "Page count and navigation structure directly determine design effort, content needs, and development scope.",
      source: "ai_extracted",
      userEdited: false,
    });
    addDecisionWithQuestion(
      {
        title: "Confirm page count and required sections",
        description: "The request asks for a website without listing the specific pages or sections to include.",
        reason: "Scope cannot be estimated accurately without knowing whether this is a single landing page or a multi-page site.",
        impactAreas: ["scope", "timeline", "cost"],
        priority: "high",
        affectedRequirementIds: [id],
        options: [
          {
            id: "opt-pages-one",
            label: "Single-page overview site",
            explanation: "Combine intro, services, and contact section on one scrollable page.",
            benefits: ["Smallest scope", "Fastest launch"],
            tradeoffs: ["Less room for deep service descriptions or SEO landing pages"],
            impactSummary: "Smallest relative scope and lowest maintenance effort.",
            isSuggested: true,
          },
          {
            id: "opt-pages-multi",
            label: "Multi-page informational site (e.g. Home, Services, About, Contact)",
            explanation: "Give each core topic its own dedicated page and URL.",
            benefits: ["Clearer navigation", "Better room for detailed content"],
            tradeoffs: ["More content to prepare and review"],
            impactSummary: "Moderate increase in content, design, and testing scope.",
            isSuggested: true,
          },
        ],
      },
      "Which exact pages or sections should be included in the first version of the website?"
    );
  }

  // Contact form & submission destination
  const contactFormQuote = findQuote(
    originalRequest,
    /[^.!?]*\bcontact form\b[^.!?]*/i
  );
  if (contactFormQuote) {
    const emailMatch = contactFormQuote.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const hasDestination = Boolean(
      emailMatch || /\b(send|submit|deliver|forward)\w*\s+(?:submissions?\s+)?to\s+\S+/i.test(contactFormQuote)
    );
    const id = nextReqId();
    requirements.push({
      id,
      category: "feature",
      title: hasDestination ? "Contact form with submission destination" : "Contact form",
      description: hasDestination
        ? `Includes a contact form with delivery destination stated (${emailMatch ? emailMatch[0] : "specified in text"}).`
        : "Includes a contact form, though the destination email, CRM, or notification flow is not specified.",
      status: "confirmed",
      evidenceQuote: contactFormQuote,
      source: "ai_extracted",
      userEdited: false,
    });

    if (!hasDestination) {
      const gapId = nextReqId();
      requirements.push({
        id: gapId,
        category: "dependency",
        title: "Contact form submission destination",
        description: "The request does not state where submitted contact form messages should be sent or stored.",
        status: "missing",
        evidenceQuote: null,
        whyItMatters:
          "Without a destination (email, CRM, or database) and spam-protection expectations, the form cannot be completed or tested.",
        source: "ai_extracted",
        userEdited: false,
      });
      addDecisionWithQuestion(
        {
          title: "Choose contact form submission destination",
          description: "A contact form is requested, but where inquiries should be delivered is unspecified.",
          reason: "Determines backend/email integration, privacy handling, and testing criteria.",
          impactAreas: ["technical", "scope", "maintenance"],
          priority: "high",
          affectedRequirementIds: [id, gapId],
          options: [
            {
              id: "opt-form-email",
              label: "Forward submissions to a single email address",
              explanation: "Each inquiry triggers an email notification to a designated inbox.",
              benefits: ["Simple for small teams", "No extra CRM required"],
              tradeoffs: ["No built-in status tracking or reporting"],
              impactSummary: "Low technical complexity; requires choosing an email provider and recipient address.",
              isSuggested: true,
            },
            {
              id: "opt-form-crm",
              label: "Send to an existing CRM or third-party form tool",
              explanation: "Connect the form to a tool your team already uses to track leads.",
              benefits: ["Centralised lead tracking", "Built-in spam/analytics options"],
              tradeoffs: ["Requires account credentials and integration setup"],
              impactSummary: "Adds integration and configuration scope.",
              isSuggested: true,
            },
          ],
        },
        "Where should contact form submissions be sent (for example, a specific email address or CRM), and are there required fields beyond name, email, and message?"
      );
    }
  }

  // Services showcase
  const servicesQuote = findQuote(
    originalRequest,
    /\b(?:showcase|list|display|highlight)\s+(?:our|the|their)\s+services\b/i
  );
  if (servicesQuote) {
    requirements.push({
      id: nextReqId(),
      category: "feature",
      title: "Showcase services",
      description: "The website should present the business's services.",
      status: "confirmed",
      evidenceQuote: servicesQuote,
      source: "ai_extracted",
      userEdited: false,
    });
  }

  // Explicit technology requirements (do NOT treat as missing!)
  const techQuote = findQuote(
    originalRequest,
    /[^.!?]*\b(?:react|next\.?js|vue|angular|svelte|wordpress|webflow|shopify|node\.?js|python|django|tailwind|typescript)\b[^.!?]*/i
  );
  if (techQuote) {
    requirements.push({
      id: nextReqId(),
      category: "constraint",
      title: "Specified technology requirement",
      description: "A specific technology or platform was explicitly mentioned in the request.",
      status: "confirmed",
      evidenceQuote: techQuote,
      source: "ai_extracted",
      userEdited: false,
    });
  }

  // Deadlines & contradiction detection
  const dateMatches = [
    ...originalRequest.matchAll(
      /\b(?:\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:\s+\d{4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(?:,?\s+\d{4})?|\d{4}-\d{2}-\d{2})\b/gi
    ),
  ];

  const uniqueDates = Array.from(new Set(dateMatches.map((m) => m[0].trim())));
  if (uniqueDates.length >= 2) {
    const affectedIds: string[] = [];
    for (const dateText of uniqueDates) {
      const sentence =
        findQuote(
          originalRequest,
          new RegExp(`[^.!?\\n]*${dateText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^.!?\\n]*`, "i")
        ) ?? dateText;
      const id = nextReqId();
      affectedIds.push(id);
      requirements.push({
        id,
        category: "deadline",
        title: `Conflicting launch date: ${dateText}`,
        description: `The request mentions "${dateText}", which conflicts with another date in the same message.`,
        status: "unclear",
        evidenceQuote: sentence,
        whyItMatters:
          "Two conflicting deadlines appear in the source request. BriefReady did not choose one; please confirm the true target date.",
        source: "ai_extracted",
        userEdited: false,
      });
    }
    warnings.push(
      `Conflicting dates detected (${uniqueDates.join(" vs. ")}). Please confirm the authoritative deadline.`
    );
    addDecisionWithQuestion(
      {
        title: "Resolve conflicting launch deadlines",
        description: `The request states multiple different dates: ${uniqueDates.join(" and ")}.`,
        reason: "Delivery milestones and scope prioritisation depend on a single agreed launch date.",
        impactAreas: ["timeline", "scope"],
        priority: "high",
        affectedRequirementIds: affectedIds,
        options: uniqueDates.map((d, i) => ({
          id: `opt-date-${i + 1}`,
          label: `Confirm ${d} as target date`,
          explanation: `Use ${d} as the official milestone and treat the other date as superseded.`,
          benefits: ["Removes schedule ambiguity"],
          tradeoffs: ["Requires confirming whether all scope fits by this date"],
          impactSummary: `Locks planning around ${d} once approved by the client.`,
          isSuggested: true,
        })),
      },
      `Your message mentions both ${uniqueDates.join(" and ")}. Which date is the confirmed target launch date?`
    );
  } else if (uniqueDates.length === 1) {
    const dateText = uniqueDates[0];
    const sentence =
      findQuote(
        originalRequest,
        new RegExp(`[^.!?\\n]*${dateText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^.!?\\n]*`, "i")
      ) ?? dateText;
    requirements.push({
      id: nextReqId(),
      category: "deadline",
      title: `Target launch date: ${dateText}`,
      description: `The request specifies a target date of ${dateText}.`,
      status: "confirmed",
      evidenceQuote: sentence,
      source: "ai_extracted",
      userEdited: false,
    });
  } else {
    const vagueTimeQuote = findQuote(
      originalRequest,
      /[^.!?]*\b(?:quickly|asap|soon|urgently|right away|fast turnaround|as soon as possible)\b[^.!?]*/i
    );
    if (vagueTimeQuote) {
      const id = nextReqId();
      requirements.push({
        id,
        category: "deadline",
        title: "Vague timeline expectation",
        description: "The request asks for fast delivery without giving a specific calendar date or milestone.",
        status: "unclear",
        evidenceQuote: vagueTimeQuote,
        whyItMatters:
          "Terms like 'quickly' or 'ASAP' mean different things to different people and cannot serve as a firm schedule.",
        source: "ai_extracted",
        userEdited: false,
      });
      addDecisionWithQuestion(
        {
          title: "Confirm target launch date",
          description: "Timing is described vaguely without a calendar deadline.",
          reason: "A concrete date determines scope phasing and review turnaround.",
          impactAreas: ["timeline", "scope"],
          priority: "high",
          affectedRequirementIds: [id],
          options: [
            {
              id: "opt-time-fixed",
              label: "Set a fixed target launch date",
              explanation: "Agree on a specific calendar date and align scope to fit.",
              benefits: ["Clear planning target"],
              tradeoffs: ["Content delays can compress launch readiness"],
              impactSummary: "Provides a concrete milestone for both client and builder.",
              isSuggested: true,
            },
            {
              id: "opt-time-phased",
              label: "Launch in phases (essential pages first)",
              explanation: "Ship a minimal first release earlier and follow up with secondary sections.",
              benefits: ["Faster live presence"],
              tradeoffs: ["Requires prioritising phase-one scope"],
              impactSummary: "Reduces risk of rushing incomplete content.",
              isSuggested: true,
            },
          ],
        },
        "Is there a specific calendar date or event driving the launch, or would a phased release work?"
      );
    } else {
      const id = nextReqId();
      requirements.push({
        id,
        category: "deadline",
        title: "Launch date / timeline",
        description: "No target launch date or milestone schedule is stated.",
        status: "missing",
        evidenceQuote: null,
        whyItMatters: "Knowing the desired deadline helps confirm feasibility and plan review windows.",
        source: "ai_extracted",
        userEdited: false,
      });
      addDecisionWithQuestion(
        {
          title: "Define target timeline",
          description: "No deadline or milestone dates were mentioned in the request.",
          reason: "Timeline affects capacity planning and scope prioritisation.",
          impactAreas: ["timeline"],
          priority: "medium",
          affectedRequirementIds: [id],
          options: [],
        },
        "Do you have a target launch date or key milestones in mind?"
      );
    }
  }

  // Content ownership / responsibility
  const logoQuote = findQuote(originalRequest, /[^.!?]*\b(?:provide|supply|send)\w*\s+(?:the\s+)?logo[^.!?]*/i);
  const copyQuote = findQuote(
    originalRequest,
    /[^.!?]*\b(?:supplies?|provides?|writes?)\s+(?:final\s+)?(?:copy|content|text|images|photos)[^.!?]*/i
  );

  if (copyQuote) {
    requirements.push({
      id: nextReqId(),
      category: "responsibility",
      title: "Client supplies content and images",
      description: "The request explicitly assigns final copy and/or image supply to the client.",
      status: "confirmed",
      evidenceQuote: copyQuote,
      source: "ai_extracted",
      userEdited: false,
    });
  } else {
    if (logoQuote) {
      requirements.push({
        id: nextReqId(),
        category: "responsibility",
        title: "Client provides logo",
        description: "The client states they will provide the logo asset.",
        status: "confirmed",
        evidenceQuote: logoQuote,
        source: "ai_extracted",
        userEdited: false,
      });
    }
    const id = nextReqId();
    requirements.push({
      id,
      category: "responsibility",
      title: "Content ownership (copy & imagery)",
      description: "It is not specified who will write final copy and supply images/media.",
      status: "missing",
      evidenceQuote: null,
      whyItMatters: "Waiting on unowned copy or imagery is one of the most common causes of launch delays.",
      source: "ai_extracted",
      userEdited: false,
    });
    addDecisionWithQuestion(
      {
        title: "Assign ownership for copy and imagery",
        description: "The request does not clarify whether the client or builder provides text copy and photos.",
        reason: "Content readiness is required before final layout and launch.",
        impactAreas: ["scope", "timeline", "cost"],
        priority: "medium",
        affectedRequirementIds: [id],
        options: [
          {
            id: "opt-content-client",
            label: "Client supplies final copy and images",
            explanation: "Client prepares approved text and media assets for implementation.",
            benefits: ["Accurate domain messaging", "No copywriting scope needed"],
            tradeoffs: ["Launch depends on timely asset delivery"],
            impactSummary: "Keeps implementation focused on build rather than content creation.",
            isSuggested: true,
          },
          {
            id: "opt-content-draft",
            label: "Builder drafts initial copy for client approval",
            explanation: "Builder prepares starter copy from short client notes for review.",
            benefits: ["Keeps momentum moving"],
            tradeoffs: ["Expands scope and requires review rounds"],
            impactSummary: "Adds content-drafting effort and review turnaround.",
            isSuggested: true,
          },
        ],
      },
      "Who will be providing the final written copy and images for the site, and when will they be ready for review?"
    );
  }

  // Budget check (never invent one!)
  const budgetQuote = findQuote(originalRequest, /[^.!?]*\b(?:budget|usd|\$|€|£|inr)\b[^.!?]*/i);
  if (budgetQuote) {
    requirements.push({
      id: nextReqId(),
      category: "budget",
      title: "Budget statement",
      description: "The request includes a statement regarding budget or commercial terms.",
      status: /\d/.test(budgetQuote) ? "confirmed" : "unclear",
      evidenceQuote: budgetQuote,
      ...(!/\d/.test(budgetQuote)
        ? { whyItMatters: "A budget is mentioned without a concrete range or commercial limit." }
        : {}),
      source: "ai_extracted",
      userEdited: false,
    });
  } else {
    requirements.push({
      id: nextReqId(),
      category: "budget",
      title: "Budget range",
      description: "No budget or commercial ceiling was specified in the request.",
      status: "missing",
      evidenceQuote: null,
      whyItMatters: "Knowing the target budget helps recommend appropriately sized solutions without over-engineering.",
      source: "ai_extracted",
      userEdited: false,
    });
  }

  // Acceptance criteria check
  if (!/\baccept(?:ance)?\s+criteria|success\s+(?:metric|criteria)|sign[-\s]?off/i.test(originalRequest)) {
    requirements.push({
      id: nextReqId(),
      category: "acceptance_criterion",
      title: "Acceptance criteria / sign-off",
      description: "No explicit acceptance criteria or launch sign-off requirements are specified.",
      status: "missing",
      evidenceQuote: null,
      whyItMatters: "Clear acceptance criteria prevent end-of-project disagreements over what counts as done.",
      source: "ai_extracted",
      userEdited: false,
    });
  }

  return { requirements, decisions, questions, warnings };
}
