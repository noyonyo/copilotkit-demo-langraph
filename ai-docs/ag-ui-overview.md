# AG-UI Documentation

## What is AG-UI?

**AG-UI** (Agent–User Interaction Protocol) is an open, lightweight, event-based protocol designed to standardize communication between AI agents and user-facing applications. It bridges the gap between traditional client-server architectures and the dynamic, stateful nature of modern AI agents.

## Why AG-UI?

Traditional request/response architectures are insufficient for AI agents because agents:
- Require long-running sessions
- Stream intermediate work in real-time
- Mix structured and unstructured I/O
- Need to maintain complex state across interactions

AG-UI solves these challenges by providing an event-based protocol that enables dynamic, bidirectional communication between agentic frontends and backends.

## Core Features

### 1. **Streaming Chat**
- Live token and event streaming for responsive multi-turn sessions
- Support for canceling and resuming interactions
- Real-time updates as the agent processes requests

### 2. **Multimodality**
- Handles typed attachments and real-time media
- Supports files, images, audio, and transcripts
- Voice interactions with previews and annotations
- Full provenance tracking

### 3. **Generative UI**
- Renders model outputs as stable, typed components
- Application-controlled component rendering
- Declarative language for constrained yet open-ended agent UIs
- Components update dynamically based on agent actions

### 4. **Shared State**
- Typed store shared between agent and application
- Streamed event-sourced diffs
- Built-in conflict resolution for collaborative interactions
- State synchronization in real-time

### 5. **Tool Integration**
- Typed handoffs from agents to frontend-executed actions
- Backend tools can trigger frontend UI updates
- Visualization of tool outputs in both application and chat interfaces
- Seamless integration between frontend and backend tools

### 6. **Interrupts and Composition**
- Pause, approve, edit, retry, or escalate interactions mid-flow
- State preservation across interruptions
- Support for nested delegation with scoped state
- Distributed tracing and cancellation support

## AG-UI Architecture

```
┌─────────────────────────────────────────────┐
│           Frontend Application              │
│  ┌────────────┐         ┌────────────┐     │
│  │   UI       │◄────────┤  AG-UI     │     │
│  │ Components │         │  Client    │     │
│  └────────────┘         └──────┬─────┘     │
└─────────────────────────────────┼───────────┘
                                  │
                        Event Stream (SSE/WebSocket)
                                  │
┌─────────────────────────────────┼───────────┐
│                                 ▼           │
│  ┌────────────┐         ┌────────────┐     │
│  │  Runtime   │◄───────►│   Agent    │     │
│  │  (Bridge)  │         │  (LangGraph)│     │
│  └────────────┘         └────────────┘     │
│           Backend/Agent Runtime             │
└─────────────────────────────────────────────┘
```

## Key Concepts

### Event-Based Communication
AG-UI uses streaming events to communicate between the frontend and backend:
- **State Updates**: Agent state changes are streamed to the UI
- **Tool Calls**: Backend and frontend tools are invoked via events
- **Progress Indicators**: Long-running operations provide real-time feedback
- **UI Intents**: Agents can request specific UI components to be rendered

### Typed Contracts
All communication uses strongly-typed schemas:
- State models with TypeScript/Python type definitions
- Structured tool parameters and return values
- Message formats with validation
- Event types with clear semantics

### Bidirectional Flow
Unlike traditional APIs, AG-UI enables true bidirectional communication:
- **Agent → UI**: State updates, tool results, UI component requests
- **UI → Agent**: User messages, tool executions, state modifications
- Both sides can initiate actions and respond to events

## Resources

- **Official Documentation**: [docs.ag-ui.com](https://docs.ag-ui.com)
- **AG-UI Dojo**: [dojo.ag-ui.com](https://dojo.ag-ui.com) - Interactive demos and examples
- **AG-UI Core Package**: [@ag-ui/core](https://www.npmjs.com/package/@ag-ui/core) - TypeScript definitions
- **LangGraph Integration**: [@ag-ui/langgraph](https://www.npmjs.com/package/@ag-ui/langgraph) - LangGraph adapter

## Next Steps

- See [ag-ui-integration.md](./ag-ui-integration.md) for how AG-UI is integrated in this project
- See [ag-ui-examples.md](./ag-ui-examples.md) for code examples and patterns
- See [ag-ui-best-practices.md](./ag-ui-best-practices.md) for development guidelines

