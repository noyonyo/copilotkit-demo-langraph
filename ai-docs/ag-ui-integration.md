# AG-UI Integration in This Project

This document explains how AG-UI is integrated into this CopilotKit + LangGraph starter project.

## Project Architecture

This project uses AG-UI to connect a **Next.js frontend** with a **LangGraph Python agent backend**:

```
Frontend (Next.js)          Runtime (CopilotKit)       Backend (LangGraph)
─────────────────────       ────────────────────       ───────────────────
                                                       
React Components     ◄──►   CopilotRuntime      ◄──►  LangGraph Agent
with AG-UI Hooks            + LangGraphAgent           (agent/agent.py)
                            Integration
```

## Package Dependencies

### Frontend (`package.json`)
```json
{
  "@ag-ui/langgraph": "0.0.18",      // LangGraph AG-UI adapter
  "@copilotkit/react-core": "1.10.6", // React hooks and core
  "@copilotkit/react-ui": "1.10.6",   // UI components
  "@copilotkit/runtime": "1.10.6"     // Runtime bridge
}
```

### Backend (`agent/requirements.txt`)
```txt
langgraph
langchain
langchain-openai
langchain-core
```

## Integration Points

### 1. Backend: Agent Definition (`agent/agent.py`)

The LangGraph agent is structured to work with AG-UI:

```python
from langgraph.graph import StateGraph, MessagesState

class AgentState(MessagesState):
    """
    Agent state synchronized with frontend via AG-UI
    """
    proverbs: List[str]      # Shared with frontend
    tools: List[Any]         # Tools from frontend (via AG-UI)
```

**Key Integration Points:**

- **Shared State**: `proverbs` field is synchronized between backend and frontend
- **Frontend Tools**: `tools` field contains tools registered from the frontend that the agent can call
- **Backend Tools**: Tools like `get_weather` are registered in the backend but can be visualized in the frontend

```python
async def chat_node(state: AgentState, config: RunnableConfig):
    model_with_tools = model.bind_tools([
        *state.get("tools", []),  # ← Frontend tools from AG-UI
        *backend_tools,           # ← Backend tools
    ])
```

### 2. Runtime Bridge (`src/app/api/copilotkit/route.ts`)

The CopilotKit runtime acts as the AG-UI protocol bridge:

```typescript
import { LangGraphAgent } from "@ag-ui/langgraph"

// Create runtime with LangGraph AG-UI integration
const runtime = new CopilotRuntime({
  agents: {
    "sample_agent": new LangGraphAgent({
      deploymentUrl: process.env.LANGGRAPH_DEPLOYMENT_URL || "http://localhost:8123",
      graphId: "sample_agent",
      langsmithApiKey: process.env.LANGSMITH_API_KEY || "",
    }),
  }
});
```

**What This Does:**
- Translates AG-UI events to/from LangGraph's protocol
- Manages WebSocket/SSE connections for streaming
- Handles state synchronization between frontend and backend
- Routes tool calls between frontend and backend

### 3. Frontend Provider (`src/app/layout.tsx`)

The `CopilotKit` component wraps the app to provide AG-UI context:

```typescript
<CopilotKit runtimeUrl="/api/copilotkit" agent="sample_agent">
  {children}
</CopilotKit>
```

**What This Provides:**
- Establishes connection to the runtime
- Makes AG-UI hooks available throughout the app
- Manages event streaming and state synchronization
- Handles message history and context

### 4. Frontend Components (`src/app/page.tsx`)

Components use AG-UI hooks to interact with the agent:

#### **Shared State Hook**
```typescript
const { state, setState } = useCoAgent<AgentState>({
  name: "sample_agent",
  initialState: {
    proverbs: [
      "CopilotKit may be new, but its the best thing since sliced bread.",
    ],
  },
})
```

**Features:**
- `state` is synchronized with the backend agent's state
- Changes in backend update frontend automatically
- `setState` can update state from the frontend

#### **Frontend Actions/Tools**
```typescript
useCopilotAction({
  name: "addProverb",
  parameters: [{
    name: "proverb",
    description: "The proverb to add. Make it witty, short and concise.",
    required: true,
  }],
  handler: ({ proverb }) => {
    setState({
      ...state,
      proverbs: [...(state.proverbs || []), proverb],
    });
  },
});
```

**Features:**
- Registers a tool that the backend agent can call
- Parameters are validated and passed from agent to frontend
- Handler runs in the browser with access to UI state

#### **Generative UI**
```typescript
useCopilotAction({
  name: "get_weather",
  description: "Get the weather for a given location.",
  available: "disabled",  // Don't execute, just render
  parameters: [
    { name: "location", type: "string", required: true },
  ],
  render: ({ args }) => {
    return <WeatherCard location={args.location} themeColor={themeColor} />
  },
});
```

**Features:**
- When backend calls `get_weather`, frontend renders the component
- `available: "disabled"` prevents frontend from executing the tool
- Backend executes the logic, frontend renders the UI

## Data Flow Examples

### Example 1: Agent Calls Frontend Tool

```
1. User: "Add a proverb about AI"
   ↓
2. Backend Agent receives message
   ↓
3. Agent decides to call "addProverb" tool
   ↓
4. AG-UI Runtime routes to frontend
   ↓
5. Frontend handler executes:
   setState({ proverbs: [...proverbs, "AI never sleeps"] })
   ↓
6. State update streams back to backend
   ↓
7. Agent continues with updated state
```

### Example 2: Agent Uses Backend Tool with UI Rendering

```
1. User: "What's the weather in San Francisco?"
   ↓
2. Backend Agent calls "get_weather" tool
   ↓
3. Backend executes and returns: "The weather for San Francisco is 70 degrees."
   ↓
4. AG-UI detects matching frontend render function
   ↓
5. Frontend renders <WeatherCard location="San Francisco" />
   ↓
6. Chat also displays the text result
```

### Example 3: Shared State Synchronization

```
1. Backend updates state: state["proverbs"].append("New proverb")
   ↓
2. State diff streams via AG-UI protocol
   ↓
3. Frontend useCoAgent hook receives update
   ↓
4. React component re-renders with new proverbs
   ↓
5. UI updates automatically
```

## Communication Protocol

AG-UI uses **Server-Sent Events (SSE)** for streaming:

```
POST /api/copilotkit
  ← (Connection established)
  
  ← event: state
     data: {"proverbs": [...]}
  
  ← event: message
     data: {"role": "assistant", "content": "..."}
  
  ← event: tool_call
     data: {"name": "addProverb", "args": {...}}
  
  ← event: state_update
     data: {"proverbs": [...]} // Updated state
```

## Development Setup

### Running the Project

```bash
# Start both frontend and backend
npm run dev

# This runs:
# - UI on http://localhost:3000
# - Agent on http://localhost:8123
```

### Environment Variables

```bash
# agent/.env
OPENAI_API_KEY=your-key-here

# Optional
LANGGRAPH_DEPLOYMENT_URL=http://localhost:8123
LANGSMITH_API_KEY=your-langsmith-key
```

## Troubleshooting

### Agent Not Connecting
- Ensure both `dev:ui` and `dev:agent` are running
- Check `http://localhost:8123` is accessible
- Verify `OPENAI_API_KEY` is set in `agent/.env`

### State Not Syncing
- Ensure state type definitions match between frontend and backend
- Check browser console for AG-UI events
- Verify `useCoAgent` hook is using correct agent name

### Tools Not Working
- Backend tools: Must be in `backend_tools` list and bound to model
- Frontend tools: Must be registered with `useCopilotAction`
- Check tool names match between frontend and backend

## Next Steps

- See [ag-ui-examples.md](./ag-ui-examples.md) for more code examples
- See [ag-ui-best-practices.md](./ag-ui-best-practices.md) for development guidelines

