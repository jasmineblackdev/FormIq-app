import Anthropic from "npm:@anthropic-ai/sdk@0.36.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface RequestBody {
  frames: string[];       // base64-encoded JPEG strings (no data URI prefix)
  exerciseName: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const body: RequestBody = await req.json();
    const { frames, exerciseName } = body;

    if (!frames?.length || !exerciseName) {
      return new Response(JSON.stringify({ error: "frames and exerciseName are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const anthropic = new Anthropic({
      apiKey: Deno.env.get("ANTHROPIC_API_KEY"),
    });

    // Build the image content blocks from the frames
    const imageBlocks = frames.map((frame) => ({
      type: "image" as const,
      source: {
        type: "base64" as const,
        media_type: "image/jpeg" as const,
        data: frame,
      },
    }));

    const prompt = `You are an expert strength and conditioning coach with deep knowledge of biomechanics and exercise technique. Analyze the ${frames.length} video frames below showing someone performing the ${exerciseName} exercise.

Evaluate their form and return ONLY valid JSON (no markdown, no code fences, no extra text) with this exact structure:

{
  "overallScore": <integer 0-100>,
  "highlights": [
    { "type": "success" | "warning", "text": "<specific observation about ${exerciseName} technique>" }
  ],
  "tips": [
    { "title": "<actionable title>", "description": "<detailed exercise-specific cue>", "priority": "high" | "medium" | "low" }
  ]
}

Scoring guidelines:
- 90-100: Elite technique, textbook form
- 75-89: Good form with minor deviations
- 60-74: Acceptable but noticeable issues affecting efficiency
- Below 60: Significant form breakdown, injury risk present

Requirements:
- highlights: 2-5 items mixing successes and warnings specific to ${exerciseName} biomechanics
- tips: 2-4 items sorted by priority (high = injury risk, medium = efficiency loss, low = optimization)
- All feedback must be exercise-specific to ${exerciseName}, not generic
- Focus on joint angles, bar path, tempo, muscle activation cues relevant to ${exerciseName}`;

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: [
            ...imageBlocks,
            { type: "text", text: prompt },
          ],
        },
      ],
    });

    // Extract text content
    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      throw new Error("No text response from Claude");
    }

    // Strip any markdown fences if present
    let raw = textBlock.text.trim();
    raw = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();

    const analysis = JSON.parse(raw);

    return new Response(JSON.stringify(analysis), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("analyze-form error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
