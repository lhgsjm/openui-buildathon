import { tool } from "@langchain/core/tools";
import { StateSchema } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import { generateSystemPrompt } from "@openuidev/lang-core";
import { createAgent, createMiddleware } from "langchain";
import { z } from "zod";
import librarySpec from "./generated/spec.json";
import { envOr } from "./lib/env";
import { DEFAULT_MODEL } from "./lib/models";
import { openui } from "./lib/openui";
import { quotaRadar } from "./lib/quota";

// The generated spec carries the library and its prompt options; generateSystemPrompt takes them separately.
const { promptOptions, ...library } = librarySpec;

const getQuotaRadar = tool(
  async ({ horizonDays }) => JSON.stringify(quotaRadar(horizonDays ?? 30)),
  {
    name: "get_quota_radar",
    description: "Get the user's free quotas, trials, credits and renewals sorted by deadline, with urgency and next action. Use for any question about deadlines, expiring credits, trials, resets or what needs attention this week.",
    schema: z.object({
      horizonDays: z.number().int().min(1).max(365).optional().describe("Look-ahead window in days, default 30."),
    }),
  },
);

const searchTools = Object.values(openui.search.tools()).map((t) =>
  tool(t.execute, { name: t.name, description: t.description, schema: t.inputSchema }),
);

const CloudAgentState = new StateSchema({
  conversationId: z.string(),
  turnStart: z.number().int().nonnegative(),
  model: z.string().default(DEFAULT_MODEL),
});

function cloudModel(model: string) {
  return new ChatOpenAI({
    model,
    apiKey: envOr("THESYS_API_KEY", "missing-thesys-api-key-run-generate-api-key"),
    streaming: true,
    modelKwargs: { reasoning_effort: "low" },
    useResponsesApi: false,
    configuration: { baseURL: "https://api.thesys.dev/v1" },
  });
}

const selectedModel = createMiddleware({
  name: "OpenUICloudModel",
  stateSchema: CloudAgentState,
  wrapModelCall: async (request, handler) => {
    const { model } = request.state as unknown as { model: string };
    return handler({ ...request, model: cloudModel(model) });
  },
});

const persistTurn = createMiddleware({
  name: "OpenUICloudHistory",
  stateSchema: CloudAgentState,
  afterAgent: async (state) => {
    // Save the completed turn in one call: new user message, assistant messages,
    // tool calls, and tool results. Exclude all replayed history.
    await openui.langgraph.conversations.items.create(
      state.conversationId,
      state.messages.slice(state.turnStart),
    );
  },
});

/** LangGraph owns the tool loop; OpenUI Cloud provides Chat Completions. */
export const graph = createAgent({
  model: cloudModel(DEFAULT_MODEL),
  tools: [getQuotaRadar, ...searchTools],
  systemPrompt: generateSystemPrompt({ cloud: true, library, promptOptions, instructions: "You are Quota Radar, a deadline dashboard for independent developers. Always call get_quota_radar before answering about quotas, trials, credits or deadlines. Render the answer as a real screen, not a paragraph: a title, summary stat tiles, then one card per item sorted by due date with urgency badge, remaining percent, due date and next action, plus buttons to filter this week / this month / credits only via @ToAssistant. Never invent dates or amounts beyond the tool result." }),
  stateSchema: CloudAgentState,
  middleware: [selectedModel, persistTurn],
});
