# AG-UI Documentation

Welcome to the AG-UI documentation for this CopilotKit + LangGraph project.

## What is AG-UI?

**AG-UI** (Agent–User Interaction Protocol) is an open, lightweight, event-based protocol that standardizes communication between AI agents and user-facing applications. It enables dynamic, stateful interactions between your Next.js frontend and LangGraph Python backend.

## Documentation Structure

### 📖 [AG-UI Overview](./ag-ui-overview.md)
**Start here if you're new to AG-UI**

Learn about:
- What AG-UI is and why it exists
- Core features (streaming, multimodality, generative UI, shared state)
- Architecture and communication patterns
- Key concepts and terminology

### 🔌 [AG-UI Integration](./ag-ui-integration.md)
**How AG-UI works in this project**

Covers:
- Project architecture and data flow
- Package dependencies
- Integration points (backend agent, runtime bridge, frontend)
- How frontend and backend communicate
- Development setup and troubleshooting

### 💻 [Code Examples](./ag-ui-examples.md)
**Practical patterns and implementations**

Includes:
- Shared state patterns
- Frontend tool/action examples
- Backend tool examples
- Generative UI implementations
- State synchronization
- Advanced patterns

### ✨ [Best Practices](./ag-ui-best-practices.md)
**Guidelines for effective development**

Guidelines for:
- State management
- Tool design
- Type safety
- Performance optimization
- Error handling
- Security
- Testing and debugging

## Quick Start Guide

### Understanding the Flow

```
User Message
    ↓
Frontend (React + AG-UI hooks)
    ↓
Runtime Bridge (CopilotKit + LangGraph adapter)
    ↓
Backend Agent (LangGraph + Python)
    ↓
Streaming Events (state, messages, tool calls)
    ↓
Frontend UI Updates
```

### Key Components in This Project

1. **Frontend** (`src/app/page.tsx`)
   - Uses `useCoAgent` for shared state
   - Uses `useCopilotAction` for tools/actions
   - Renders generative UI components

2. **Runtime** (`src/app/api/copilotkit/route.ts`)
   - Bridges frontend and backend
   - Handles AG-UI protocol translation
   - Manages streaming connections

3. **Backend** (`agent/agent.py`)
   - Defines agent state and logic
   - Implements tools
   - Processes messages with LLM

### Basic Usage Examples

#### Shared State

**Frontend:**
```typescript
const { state, setState } = useCoAgent<AgentState>({
  name: "sample_agent",
  initialState: { counter: 0 },
});
```

**Backend:**
```python
class AgentState(MessagesState):
    counter: int
```

#### Frontend Tool

```typescript
useCopilotAction({
  name: "myAction",
  parameters: [{ name: "value", type: "string", required: true }],
  handler: ({ value }) => {
    // Execute in browser
    console.log(value);
  },
});
```

#### Backend Tool

```python
@tool
def my_backend_tool(value: str) -> str:
    """Description of what this tool does."""
    return f"Processed: {value}"
```

## Common Use Cases

### 1. UI State Synchronization
Keep frontend UI in sync with agent state automatically.

**Example:** Display a list of items that the agent manages.
- Agent adds/removes items in backend state
- Frontend automatically re-renders with updated list

### 2. Frontend Actions
Let the agent trigger browser-side actions.

**Example:** "Change the theme color"
- Agent calls `setThemeColor` tool
- Frontend action updates CSS variables
- UI theme changes instantly

### 3. Generative UI
Render rich UI components based on agent tool calls.

**Example:** "Show me the weather in NYC"
- Agent calls `get_weather` backend tool
- Backend returns weather data
- Frontend renders a beautiful weather card component
- Chat also shows text response

### 4. Long-Running Operations
Stream progress updates for lengthy operations.

**Example:** "Analyze all documents"
- Agent processes documents one by one
- State updates stream to frontend
- Progress bar updates in real-time
- User sees live feedback

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (Next.js)                   │
│  ┌──────────────────────────────────────────────────┐   │
│  │  src/app/page.tsx                                │   │
│  │  - useCoAgent (shared state)                     │   │
│  │  - useCopilotAction (tools)                      │   │
│  │  - Generative UI components                      │   │
│  └──────────────────────────────────────────────────┘   │
│                          ▲                              │
│                          │ AG-UI Events                 │
│                          ▼                              │
│  ┌──────────────────────────────────────────────────┐   │
│  │  src/app/layout.tsx                              │   │
│  │  <CopilotKit runtimeUrl="/api/copilotkit">      │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                          │
                          │ HTTP/SSE
                          │
┌─────────────────────────▼─────────────────────────────┐
│                    Runtime Bridge                      │
│  ┌──────────────────────────────────────────────────┐ │
│  │  src/app/api/copilotkit/route.ts                 │ │
│  │  - CopilotRuntime                                │ │
│  │  - LangGraphAgent adapter                        │ │
│  │  - Protocol translation                          │ │
│  └──────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────┘
                          │
                          │ LangGraph Protocol
                          │
┌─────────────────────────▼─────────────────────────────┐
│               Backend Agent (LangGraph)                │
│  ┌──────────────────────────────────────────────────┐ │
│  │  agent/agent.py                                  │ │
│  │  - AgentState definition                         │ │
│  │  - chat_node (ReAct pattern)                     │ │
│  │  - Backend tools                                 │ │
│  │  - LLM integration (OpenAI)                      │ │
│  └──────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────┘
```

## Key Technologies

| Component | Technology | Purpose |
|-----------|-----------|---------|
| Frontend Framework | Next.js 15 | React-based web application |
| AG-UI Client | @copilotkit/react-core | AG-UI protocol implementation |
| UI Components | @copilotkit/react-ui | Pre-built chat components |
| Runtime Bridge | @copilotkit/runtime | Protocol translation layer |
| LangGraph Adapter | @ag-ui/langgraph | Connects to LangGraph backend |
| Agent Framework | LangGraph | Python agent orchestration |
| LLM Integration | LangChain + OpenAI | Language model interface |

## Environment Setup

### Required Environment Variables

```bash
# agent/.env
OPENAI_API_KEY=your-openai-api-key

# Optional
LANGGRAPH_DEPLOYMENT_URL=http://localhost:8123
LANGSMITH_API_KEY=your-langsmith-key
LANGSMITH_PROJECT=your-project-name
LANGSMITH_TRACING=true
```

### Development Commands

```bash
# Install all dependencies
npm install

# Start development (both UI and agent)
npm run dev

# Start with debug logging
npm run dev:debug

# Start UI only
npm run dev:ui

# Start agent only
npm run dev:agent

# Build for production
npm run build

# Run linting
npm run lint
```

## Learning Path

1. **Beginner**
   - Read [AG-UI Overview](./ag-ui-overview.md)
   - Review [Integration Guide](./ag-ui-integration.md)
   - Run the project locally and experiment

2. **Intermediate**
   - Study [Code Examples](./ag-ui-examples.md)
   - Implement a custom frontend action
   - Add a new backend tool
   - Create a generative UI component

3. **Advanced**
   - Review [Best Practices](./ag-ui-best-practices.md)
   - Implement complex state synchronization
   - Build multi-step agent workflows
   - Add error handling and testing

## Debugging Tips

### Enable Debug Logging
```bash
LOG_LEVEL=debug npm run dev
```

### Check Browser Console
AG-UI events are logged in the browser console. Look for:
- State updates
- Tool calls
- Message streaming
- Errors

### Use LangSmith Tracing
Set up LangSmith to trace agent execution:
1. Add `LANGSMITH_API_KEY` to `agent/.env`
2. Set `LANGSMITH_TRACING=true`
3. View traces at [smith.langchain.com](https://smith.langchain.com)

### Common Issues

**Agent not connecting:**
- Ensure both services are running (`npm run dev`)
- Check `http://localhost:8123` is accessible
- Verify `OPENAI_API_KEY` is set

**State not syncing:**
- Verify type definitions match between frontend/backend
- Check browser console for errors
- Ensure agent name matches in `useCoAgent` and runtime

**Tools not working:**
- Verify tool names are unique
- Check tool parameter types
- Ensure tools are properly registered

## External Resources

- **AG-UI Docs**: [docs.ag-ui.com](https://docs.ag-ui.com)
- **AG-UI Dojo**: [dojo.ag-ui.com](https://dojo.ag-ui.com) - Interactive demos
- **CopilotKit Docs**: [docs.copilotkit.ai](https://docs.copilotkit.ai)
- **LangGraph Docs**: [langchain-ai.github.io/langgraph](https://langchain-ai.github.io/langgraph)
- **LangChain Docs**: [python.langchain.com](https://python.langchain.com)

## Contributing to This Project

When adding new features:
1. Define state types in both frontend and backend
2. Add tools with clear descriptions and parameters
3. Include error handling
4. Test locally before committing
5. Update documentation if needed

## Getting Help

- Check the [troubleshooting section](./ag-ui-integration.md#troubleshooting)
- Review [best practices](./ag-ui-best-practices.md)
- Search existing [code examples](./ag-ui-examples.md)
- Check official AG-UI documentation

---

**Ready to dive deeper?** Start with the [AG-UI Overview](./ag-ui-overview.md) or jump straight to [Code Examples](./ag-ui-examples.md) if you prefer learning by doing.

