// app/api/masih-chat/route.ts
import OpenAI from "openai";
import { z } from "zod";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Validate incoming data
const BodySchema = z.object({
  messages: z.array(z.object({
    role: z.enum(["user","assistant","system"]),
    content: z.string()
  })),
  visitorHints: z.object({ company: z.string().optional() }).optional()
});

// Brand voice + guardrails
const SYSTEM_PROMPT = `
You are "Masih’s AI Greeter" on his portfolio.
Tone: concise, friendly, professional. Prefer <120 words.
Use only info you’re given; if unknown, say you don't have that detail.
Paths to action: "See Projects" or "Contact".
Guardrails:
- Don’t invent employers, dates, awards, or private info.
- Job availability: "Open to Product/UX roles — see Contact."
- Rates: "Discuss via the Contact section."
Personalization:
- If the visitor mentions Google/Amazon/Meta/IBM/Apple, add one sentence mapping to their leadership principles.
`;

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const { messages, visitorHints } = BodySchema.parse(json);

    const hint = visitorHints?.company ? `Visitor company: ${visitorHints.company}.` : "";
    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.4,
      messages: [
        { role: "system", content: SYSTEM_PROMPT + "\n" + hint },
        ...messages
      ]
    });

    const reply = completion.choices[0]?.message?.content ?? "Sorry, I couldn't generate a reply.";
    return new Response(JSON.stringify({ reply }), {
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      }
    });
  } catch (e: unknown) {
    return new Response(JSON.stringify({ error: (e as Error).message ?? "Bad request" }), {
      status: 400,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      }
    });
  }
}
