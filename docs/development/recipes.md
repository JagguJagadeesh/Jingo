---

title: "Common Recipes"
description: "Add providers, modes, routes, modify progress"
---

# Common Recipes

## Add or Change a Provider

1. Add the id to `ProviderId` in `src/shared/lib/types.ts`
2. Add to `providerIds` in `src/shared/lib/ai/presets.ts` (the `validProviders` set in `client-config.ts` derives from it)
3. Add a preset in `src/shared/lib/ai/presets.ts` (add to `providerOrder` too)
4. If wire format isn't OpenAI-compatible, add adapter in `src/shared/lib/ai/providers.ts` and route in `generateJson`

```ts
// Example: Adding a new provider in presets.ts
myprovider: {
  id: "myprovider",
  label: "My Provider",
  description: "Custom provider description",
  baseUrl: "https://api.myprovider.com/v1",
  models: ["model-1", "model-2"],
  requiresKey: true,
  keyHint: "Get a key at myprovider.com",
},
```

## Change Structured AI Output

1. Update JSON instructions in `src/shared/lib/ai/prompts.ts` (schema shape text)
2. Update Zod schema in `src/shared/lib/ai/schemas.ts` and mapping in `src/shared/lib/ai/coach.ts`
3. Update types in `src/shared/lib/types.ts` and DB columns/JSON mapping in `src/shared/lib/db.ts` if persisted
4. Update UI consumers and docs

## Add a Route

1. Create `src/app/api/<path>/route.ts`
2. Validate with Zod, call `handleRouteError` in `catch`
3. Export `dynamic = "force-dynamic"` if it touches SQLite
4. Add to the route map in `docs/api-reference.md`
5. Never log request bodies

```ts
// Basic route template
import { NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse, handleRouteError, readJson } from "@/lib/http";

const RequestSchema = z.object({
  /* ... */
});

export async function POST(request: Request) {
  try {
    const parsed = RequestSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message ?? "Invalid request.", 400);
    }
    // ... logic
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
```

## Change Design Tokens or Shared Styles

1. Edit `@theme` / base layers in `src/app/globals.css`
2. Grep components for old token/class
3. Update `docs/design-system.md`

## Modify Progress Calculations

Edit `src/features/progress/lib/progress.ts` (`getProgressData`, `getFocusContext`). All formulas deterministic — no AI involved.

```ts
// Example: Adding a new metric to totals
totals: {
  // ... existing
  newMetric: calculateNewMetric(),
}
```

Update `docs/architecture.md` and `docs/api-reference.md` (ProgressData shape) when changing outputs.

## Add a New Practice Mode

1. Add to `Mode` type in `src/shared/lib/types.ts`
2. Add label/description/icon in `src/shared/lib/ai/presets.ts` (`modeLabels`, `modeOptions` in talk-screen)
3. Add canned opening in `src/app/api/sessions/route.ts` (`defaultOpening`)
4. Add mode guidance in `src/shared/lib/ai/prompts.ts` (`modeGuidance`, `openingGuidance`)
5. Add topic list if needed (`roleplayTopics`, `guidedTopics`)
6. Update `topicForMode` in `presets.ts`
7. Update UI in `talk-screen.tsx` (mode cards, topic select)
8. Update docs

## Add a Vocabulary Field

1. Add field to `VocabularyItem` in `src/shared/lib/types.ts`
2. Update `vocabulary` table in `src/shared/lib/db.ts` (ALTER TABLE or recreate)
3. Update `saveNewWords` in `db.ts` to handle new field
4. Update UI in `message-bubble.tsx` and `progress-screen.tsx`
5. Update export/import if needed

## Customize Correction Categories

1. Update `ErrorCategory` type in `src/shared/lib/types.ts`
2. Update `errorCategories` in `src/shared/lib/ai/schemas.ts`
3. Update `categoryLabels` in `src/shared/lib/ai/presets.ts`
4. Update prompts in `src/shared/lib/ai/prompts.ts` to reference new categories
5. Update `containsTelugu` filter if needed

## Change Session Summary/Rating Shape

1. Update `SessionSummary` / `SessionRating` in `src/shared/lib/types.ts`
2. Update `SummarySchema` / `RatingSchema` in `src/shared/lib/ai/schemas.ts`
3. Update `buildSummarySystem` prompt in `src/shared/lib/ai/prompts.ts`
4. Update `fallbackSummary` in `src/shared/lib/ai/coach.ts`
5. Update `SessionSummaryBlock` / `SessionRatingBlock` in `src/features/sessions/components/session-review.tsx`
6. Update `ProgressData` skills shape in `src/shared/lib/types.ts` and `progress.ts`

## Next Steps

<NextSteps>
  <NextStep href="/docs/development/troubleshooting" title="Troubleshooting" description="Common issues and solutions" />
  <NextStep href="/docs/privacy" title="Privacy & Security" description="Data handling, key safety, threat model" />
</NextSteps>
