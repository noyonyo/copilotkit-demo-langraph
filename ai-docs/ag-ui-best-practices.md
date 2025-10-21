# AG-UI Best Practices

This guide covers best practices for developing with AG-UI in this project.

## Table of Contents

1. [State Management](#state-management)
2. [Tool Design](#tool-design)
3. [Type Safety](#type-safety)
4. [Performance](#performance)
5. [Error Handling](#error-handling)
6. [Security](#security)
7. [Testing](#testing)
8. [Debugging](#debugging)

## State Management

### ✅ DO: Keep State Flat and Simple

```typescript
// Good
type AgentState = {
  counter: number;
  items: string[];
  user: { id: string; name: string };
}

// Avoid deep nesting
type AgentState = {
  data: {
    user: {
      profile: {
        settings: {
          preferences: { /* ... */ }
        }
      }
    }
  }
}
```

### ✅ DO: Initialize State with Defaults

```typescript
const { state, setState } = useCoAgent<AgentState>({
  name: "sample_agent",
  initialState: {
    counter: 0,
    items: [],
    user: null,
  },
});
```

### ✅ DO: Use Immutable Updates

```typescript
// Good
setState({
  ...state,
  items: [...state.items, newItem],
});

// Bad - mutates state
state.items.push(newItem);
setState(state);
```

### ❌ DON'T: Store Large Binary Data in State

```typescript
// Bad - large images/files
type AgentState = {
  image: string; // base64 encoded 10MB image
}

// Good - store references
type AgentState = {
  imageUrl: string; // URL or ID
}
```

### ✅ DO: Synchronize State Type Definitions

Ensure frontend and backend have matching state types:

**Frontend:**
```typescript
type AgentState = {
  proverbs: string[];
}
```

**Backend:**
```python
class AgentState(MessagesState):
    proverbs: List[str]
```

## Tool Design

### ✅ DO: Write Clear Tool Descriptions

```python
@tool
def search_documents(query: str, limit: int = 10) -> str:
    """
    Search through document database.
    
    Use this tool when the user asks to find or search for documents.
    The search supports natural language queries.
    
    Args:
        query: The search query in natural language
        limit: Maximum number of results (default 10, max 50)
        
    Returns:
        Formatted list of matching documents with titles and snippets
    """
    # Implementation
```

### ✅ DO: Use Descriptive Parameter Names

```typescript
// Good
useCopilotAction({
  name: "createTask",
  parameters: [
    { name: "taskTitle", description: "The title of the task", required: true },
    { name: "dueDate", description: "Due date in ISO format", required: false },
  ],
  // ...
});

// Bad
useCopilotAction({
  name: "createTask",
  parameters: [
    { name: "t", description: "Task", required: true },
    { name: "d", description: "Date", required: false },
  ],
  // ...
});
```

### ✅ DO: Keep Tools Focused and Single-Purpose

```python
# Good - focused tools
@tool
def search_users(query: str) -> str:
    """Search for users by name or email."""
    pass

@tool
def get_user_profile(user_id: str) -> str:
    """Get detailed profile for a specific user."""
    pass

# Bad - tool does too much
@tool
def user_operations(action: str, query: str = None, user_id: str = None) -> str:
    """Handle all user-related operations."""
    if action == "search":
        # search logic
    elif action == "get":
        # get logic
    elif action == "update":
        # update logic
```

### ✅ DO: Use Enums for Fixed Options

```typescript
useCopilotAction({
  name: "setTheme",
  parameters: [{
    name: "theme",
    type: "string",
    enum: ["light", "dark", "auto"], // Constrains possible values
    required: true,
  }],
  handler: ({ theme }) => {
    // theme is guaranteed to be one of the enum values
  },
});
```

### ❌ DON'T: Mix Backend and Frontend Responsibilities

```python
# Bad - tool tries to manipulate UI directly
@tool
def update_ui_color(color: str) -> str:
    """Updates the UI color - this should be a frontend tool!"""
    # Backend shouldn't control UI directly
    pass

# Good - return data, let frontend handle UI
@tool
def calculate_optimal_color(context: str) -> str:
    """Calculate the optimal color based on context."""
    color = analyze_and_pick_color(context)
    return f"The optimal color is {color}"
    # Let frontend action actually apply it
```

## Type Safety

### ✅ DO: Use Strong Typing

**TypeScript:**
```typescript
type TodoItem = {
  id: string;
  title: string;
  completed: boolean;
  createdAt: Date;
}

type AgentState = {
  todos: TodoItem[];
  filter: "all" | "active" | "completed";
}
```

**Python:**
```python
from typing import List, Literal
from typing_extensions import TypedDict

class TodoItem(TypedDict):
    id: str
    title: str
    completed: bool
    createdAt: str  # ISO format

class AgentState(MessagesState):
    todos: List[TodoItem]
    filter: Literal["all", "active", "completed"]
```

### ✅ DO: Validate Tool Parameters

```python
from pydantic import BaseModel, Field

class SearchParams(BaseModel):
    query: str = Field(..., min_length=1, max_length=200)
    limit: int = Field(10, ge=1, le=100)

@tool
def search_with_validation(params: SearchParams) -> str:
    """Search with validated parameters."""
    # params are guaranteed valid
    pass
```

### ✅ DO: Handle Optional Parameters Gracefully

```typescript
useCopilotAction({
  name: "createTask",
  parameters: [
    { name: "title", type: "string", required: true },
    { name: "priority", type: "number", required: false },
  ],
  handler: ({ title, priority = 3 }) => {
    // Provide default for optional parameter
    createTask(title, priority);
  },
});
```

## Performance

### ✅ DO: Minimize State Updates

```typescript
// Good - single update
setState({
  ...state,
  counter: state.counter + 1,
  items: [...state.items, newItem],
  lastUpdated: Date.now(),
});

// Bad - multiple updates (causes multiple syncs)
setState({ ...state, counter: state.counter + 1 });
setState({ ...state, items: [...state.items, newItem] });
setState({ ...state, lastUpdated: Date.now() });
```

### ✅ DO: Use Selective Rendering

```typescript
// Good - only render when needed
const { state } = useCoAgent<AgentState>({
  name: "sample_agent",
  initialState: { counter: 0, items: [] },
});

// Only this component re-renders when counter changes
function Counter() {
  return <div>{state.counter}</div>;
}

// This component only re-renders when items change
function ItemList() {
  return <ul>{state.items.map(/* ... */)}</ul>;
}
```

### ✅ DO: Debounce Frequent Actions

```typescript
import { useDebouncedCallback } from 'use-debounce';

useCopilotAction({
  name: "updateSearch",
  parameters: [{ name: "query", type: "string", required: true }],
  handler: useDebouncedCallback(({ query }) => {
    performSearch(query);
  }, 300), // Wait 300ms after last call
});
```

### ❌ DON'T: Sync Large Datasets Frequently

```typescript
// Bad - syncing 10,000 items on every update
type AgentState = {
  allItems: HugeItem[]; // 10,000+ items
}

// Good - sync summaries, fetch details on demand
type AgentState = {
  itemSummaries: ItemSummary[]; // Lightweight summaries
  selectedItemId: string | null;
}
```

## Error Handling

### ✅ DO: Handle Tool Errors Gracefully

```python
@tool
def risky_operation(data: str) -> str:
    """Perform an operation that might fail."""
    try:
        result = perform_operation(data)
        return f"Success: {result}"
    except ValueError as e:
        return f"Invalid data: {str(e)}"
    except ConnectionError as e:
        return f"Connection failed: {str(e)}"
    except Exception as e:
        logger.error(f"Unexpected error: {e}")
        return "An unexpected error occurred. Please try again."
```

```typescript
useCopilotAction({
  name: "saveData",
  parameters: [{ name: "data", type: "object", required: true }],
  handler: async ({ data }) => {
    try {
      await saveToDatabase(data);
      return "Data saved successfully";
    } catch (error) {
      console.error("Save failed:", error);
      return `Failed to save: ${error.message}`;
    }
  },
});
```

### ✅ DO: Provide Helpful Error Messages

```python
# Good
@tool
def divide_numbers(a: float, b: float) -> str:
    """Divide two numbers."""
    if b == 0:
        return "Error: Cannot divide by zero. Please provide a non-zero divisor."
    return f"Result: {a / b}"

# Bad
@tool
def divide_numbers(a: float, b: float) -> str:
    """Divide two numbers."""
    return f"Result: {a / b}"  # Crashes on b=0
```

### ✅ DO: Log Errors for Debugging

```typescript
useCopilotAction({
  name: "complexOperation",
  handler: async (params) => {
    try {
      return await performOperation(params);
    } catch (error) {
      // Log for debugging
      console.error("Operation failed:", {
        params,
        error: error.message,
        stack: error.stack,
      });
      
      // Return user-friendly message
      return "The operation failed. Please try again or contact support.";
    }
  },
});
```

## Security

### ✅ DO: Validate and Sanitize Inputs

```python
import re

@tool
def search_files(filename: str) -> str:
    """Search for files by name."""
    # Validate input
    if not re.match(r'^[a-zA-Z0-9_\-\.]+$', filename):
        return "Invalid filename format"
    
    # Prevent path traversal
    if '..' in filename or '/' in filename:
        return "Invalid filename: path traversal not allowed"
    
    # Safe to use
    return perform_search(filename)
```

### ✅ DO: Implement Rate Limiting

```typescript
import { useState, useEffect } from 'react';

function useRateLimitedAction(actionName: string, maxCalls: number, windowMs: number) {
  const [calls, setCalls] = useState<number[]>([]);
  
  useCopilotAction({
    name: actionName,
    handler: async (params) => {
      const now = Date.now();
      const recentCalls = calls.filter(time => now - time < windowMs);
      
      if (recentCalls.length >= maxCalls) {
        return "Rate limit exceeded. Please wait before trying again.";
      }
      
      setCalls([...recentCalls, now]);
      return await performAction(params);
    },
  });
}
```

### ❌ DON'T: Expose Sensitive Information

```python
# Bad - exposes internal details
@tool
def get_user_data(user_id: str) -> str:
    user = db.query(f"SELECT * FROM users WHERE id = {user_id}")
    return str(user)  # Might include password hashes, tokens, etc.

# Good - return only safe data
@tool
def get_user_profile(user_id: str) -> str:
    user = db.get_user_safe(user_id)
    return f"Name: {user.name}, Email: {user.email}, Joined: {user.created_at}"
```

### ✅ DO: Use Environment Variables for Secrets

```typescript
// Good
const runtime = new CopilotRuntime({
  agents: {
    "sample_agent": new LangGraphAgent({
      deploymentUrl: process.env.LANGGRAPH_DEPLOYMENT_URL,
      langsmithApiKey: process.env.LANGSMITH_API_KEY,
    }),
  }
});

// Bad - hardcoded secrets
const runtime = new CopilotRuntime({
  agents: {
    "sample_agent": new LangGraphAgent({
      deploymentUrl: "http://localhost:8123",
      langsmithApiKey: "lsv2_pt_abc123...", // DON'T DO THIS
    }),
  }
});
```

## Testing

### ✅ DO: Test Tools in Isolation

```python
import pytest
from agent import get_weather

def test_get_weather():
    result = get_weather("San Francisco")
    assert "San Francisco" in result
    assert "degrees" in result

def test_get_weather_invalid_location():
    result = get_weather("")
    assert "error" in result.lower() or "invalid" in result.lower()
```

### ✅ DO: Mock External Dependencies

```typescript
import { renderHook, act } from '@testing-library/react';
import { vi } from 'vitest';

test('action calls API correctly', async () => {
  const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
  global.fetch = mockFetch;
  
  const { result } = renderHook(() => useCopilotAction({
    name: "fetchData",
    handler: async () => {
      const response = await fetch('/api/data');
      return await response.json();
    },
  }));
  
  // Test action
  await act(async () => {
    await result.current.handler({});
  });
  
  expect(mockFetch).toHaveBeenCalledWith('/api/data');
});
```

### ✅ DO: Test State Synchronization

```python
async def test_state_sync():
    initial_state = {
        "proverbs": ["Test proverb"],
        "messages": [],
    }
    
    result = await graph.ainvoke(initial_state)
    
    # Verify state was updated correctly
    assert "proverbs" in result
    assert len(result["proverbs"]) >= 1
```

## Debugging

### ✅ DO: Enable Debug Logging

```bash
# Run with debug logging
LOG_LEVEL=debug npm run dev
```

```python
import logging

logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)

async def chat_node(state: AgentState, config: RunnableConfig):
    logger.debug(f"Chat node called with state: {state}")
    # ... rest of code
```

### ✅ DO: Use Browser DevTools for AG-UI Events

Open browser console and look for AG-UI events:
```javascript
// Add event listener to see all AG-UI events
window.addEventListener('copilotkit:event', (event) => {
  console.log('AG-UI Event:', event.detail);
});
```

### ✅ DO: Add Logging to Tools

```python
@tool
def complex_tool(data: str) -> str:
    """A complex operation."""
    logger.info(f"Tool called with data: {data[:100]}")
    
    try:
        result = perform_operation(data)
        logger.info(f"Tool succeeded: {result[:100]}")
        return result
    except Exception as e:
        logger.error(f"Tool failed: {e}", exc_info=True)
        raise
```

### ✅ DO: Use LangSmith for Tracing

```python
# Configure LangSmith in agent/.env
LANGSMITH_API_KEY=your-key
LANGSMITH_PROJECT=your-project
LANGSMITH_TRACING=true
```

Then view traces at [smith.langchain.com](https://smith.langchain.com)

### ✅ DO: Test Locally Before Deploying

```bash
# Test frontend
npm run build
npm run start

# Test agent
cd agent
pytest
```

## Common Pitfalls

### ❌ Forgetting to Sync State Types
Always ensure frontend TypeScript types match backend Python types.

### ❌ Blocking the UI Thread
Use async/await for long-running operations:
```typescript
// Good
handler: async ({ data }) => {
  const result = await heavyOperation(data);
  return result;
}

// Bad - blocks UI
handler: ({ data }) => {
  const result = heavyOperationSync(data); // Freezes UI
  return result;
}
```

### ❌ Not Handling Tool Failures
Always wrap tool operations in try-catch blocks.

### ❌ Over-Syncing State
Don't put rapidly changing data in shared state (e.g., mouse position, scroll position).

### ❌ Hardcoding Configuration
Use environment variables for all configuration that might change between environments.

## Performance Checklist

- [ ] State updates are batched when possible
- [ ] Large data is paginated or loaded on-demand
- [ ] Tools have appropriate timeouts
- [ ] Errors are handled gracefully
- [ ] Logs don't contain sensitive data
- [ ] State types match between frontend/backend
- [ ] Tools have clear descriptions
- [ ] Actions have validation
- [ ] Tests cover main use cases
- [ ] Debug logging can be enabled

## Next Steps

- See [ag-ui-examples.md](./ag-ui-examples.md) for implementation patterns
- See [ag-ui-integration.md](./ag-ui-integration.md) for architecture details
- See [ag-ui-overview.md](./ag-ui-overview.md) for conceptual understanding

