# AG-UI Code Examples

This document provides practical code examples for common AG-UI patterns in this project.

## Table of Contents

1. [Shared State Patterns](#shared-state-patterns)
2. [Frontend Tools](#frontend-tools)
3. [Backend Tools](#backend-tools)
4. [Generative UI](#generative-ui)
5. [State Synchronization](#state-synchronization)
6. [Advanced Patterns](#advanced-patterns)

## Shared State Patterns

### Basic Shared State

**Frontend (`page.tsx`):**
```typescript
type AgentState = {
  counter: number;
}

function MyComponent() {
  const { state, setState } = useCoAgent<AgentState>({
    name: "sample_agent",
    initialState: {
      counter: 0,
    },
  });
  
  return <div>Counter: {state.counter}</div>
}
```

**Backend (`agent.py`):**
```python
class AgentState(MessagesState):
    counter: int

async def chat_node(state: AgentState, config: RunnableConfig):
    # Access shared state
    current_count = state.get("counter", 0)
    
    # Update shared state
    return Command(
        goto="__end__",
        update={
            "counter": current_count + 1,
            "messages": [response],
        }
    )
```

### Complex Shared State

**Frontend:**
```typescript
type TodoItem = {
  id: string;
  text: string;
  completed: boolean;
}

type AgentState = {
  todos: TodoItem[];
  filter: "all" | "active" | "completed";
}

function TodoApp() {
  const { state, setState } = useCoAgent<AgentState>({
    name: "todo_agent",
    initialState: {
      todos: [],
      filter: "all",
    },
  });
  
  const filteredTodos = state.todos.filter(todo => {
    if (state.filter === "active") return !todo.completed;
    if (state.filter === "completed") return todo.completed;
    return true;
  });
  
  return (
    <div>
      {filteredTodos.map(todo => (
        <div key={todo.id}>{todo.text}</div>
      ))}
    </div>
  );
}
```

**Backend:**
```python
from typing import List
from typing_extensions import TypedDict

class TodoItem(TypedDict):
    id: str
    text: str
    completed: bool

class AgentState(MessagesState):
    todos: List[TodoItem]
    filter: Literal["all", "active", "completed"]
```

## Frontend Tools

### Simple Action

```typescript
useCopilotAction({
  name: "showNotification",
  parameters: [{
    name: "message",
    type: "string",
    description: "The notification message to show",
    required: true,
  }, {
    name: "type",
    type: "string",
    description: "Notification type: info, success, warning, error",
    enum: ["info", "success", "warning", "error"],
    required: false,
  }],
  handler: ({ message, type = "info" }) => {
    toast(message, { type });
  },
});
```

### State-Modifying Action

```typescript
useCopilotAction({
  name: "addItem",
  parameters: [{
    name: "item",
    type: "object",
    description: "The item to add",
    attributes: [
      { name: "title", type: "string", required: true },
      { name: "priority", type: "number", required: false },
    ],
    required: true,
  }],
  handler: ({ item }) => {
    setState({
      ...state,
      items: [...state.items, { ...item, id: Date.now() }],
    });
  },
});
```

### Async Action

```typescript
useCopilotAction({
  name: "fetchUserData",
  parameters: [{
    name: "userId",
    type: "string",
    required: true,
  }],
  handler: async ({ userId }) => {
    const response = await fetch(`/api/users/${userId}`);
    const userData = await response.json();
    
    setState({
      ...state,
      currentUser: userData,
    });
    
    return `Loaded user ${userData.name}`;
  },
});
```

## Backend Tools

### Simple Tool

```python
@tool
def calculate_sum(numbers: List[int]) -> int:
    """
    Calculate the sum of a list of numbers.
    
    Args:
        numbers: A list of integers to sum
        
    Returns:
        The sum of all numbers
    """
    return sum(numbers)

backend_tools = [calculate_sum]
```

### Tool with Complex Return

```python
@tool
def search_database(query: str, limit: int = 10) -> str:
    """
    Search the database for matching records.
    
    Args:
        query: The search query string
        limit: Maximum number of results to return
        
    Returns:
        A formatted string with search results
    """
    # Perform search (example)
    results = db.search(query, limit=limit)
    
    # Format results
    if not results:
        return "No results found."
    
    formatted = f"Found {len(results)} results:\n"
    for i, result in enumerate(results, 1):
        formatted += f"{i}. {result.title} - {result.description}\n"
    
    return formatted

backend_tools = [search_database]
```

### Tool Accessing State

```python
@tool
def analyze_proverbs(state: AgentState) -> str:
    """
    Analyze the current proverbs in state.
    
    This tool has access to the agent state.
    """
    proverbs = state.get("proverbs", [])
    
    if not proverbs:
        return "No proverbs to analyze."
    
    total = len(proverbs)
    avg_length = sum(len(p) for p in proverbs) / total
    
    return f"Analysis: {total} proverbs, average length {avg_length:.1f} characters"

# Note: When using state in tools, you need to pass it manually
# in the tool call from the chat_node
```

## Generative UI

### Weather Card Example (from project)

**Frontend:**
```typescript
useCopilotAction({
  name: "get_weather",
  description: "Get the weather for a given location.",
  available: "disabled", // Backend executes, frontend only renders
  parameters: [
    { name: "location", type: "string", required: true },
  ],
  render: ({ args }) => {
    return <WeatherCard location={args.location} themeColor={themeColor} />
  },
});

function WeatherCard({ location, themeColor }: { location: string, themeColor: string }) {
  return (
    <div style={{ 
      padding: '1rem', 
      borderRadius: '8px',
      background: themeColor,
      color: 'white' 
    }}>
      <h3>Weather for {location}</h3>
      <p>☀️ 70°F - Sunny</p>
    </div>
  );
}
```

**Backend:**
```python
@tool
def get_weather(location: str) -> str:
    """Get the weather for a given location."""
    # Fetch real weather data
    weather_data = fetch_weather_api(location)
    
    # Return text response (will also trigger UI render)
    return f"The weather for {location} is {weather_data.temp} degrees and {weather_data.condition}."

backend_tools = [get_weather]
```

### Chart Rendering

**Frontend:**
```typescript
useCopilotAction({
  name: "show_sales_chart",
  description: "Display a sales chart",
  available: "disabled",
  parameters: [
    { 
      name: "data", 
      type: "object",
      description: "Sales data to visualize",
      required: true 
    },
  ],
  render: ({ args }) => {
    return (
      <div>
        <h3>Sales Analytics</h3>
        <ResponsiveChart data={args.data} />
      </div>
    );
  },
});
```

**Backend:**
```python
@tool
def analyze_sales() -> str:
    """Analyze sales data and show a chart."""
    sales_data = get_sales_from_database()
    
    # Agent will call the frontend render function
    # with this data
    return {
        "labels": ["Q1", "Q2", "Q3", "Q4"],
        "values": [100, 150, 175, 200]
    }
```

### Interactive UI Component

```typescript
useCopilotAction({
  name: "show_form",
  description: "Display an interactive form",
  available: "disabled",
  parameters: [
    { name: "formType", type: "string", required: true },
  ],
  render: ({ args, onComplete }) => {
    const [formData, setFormData] = useState({});
    
    const handleSubmit = () => {
      // Send data back to agent
      onComplete?.(formData);
    };
    
    return (
      <form onSubmit={handleSubmit}>
        <input 
          onChange={(e) => setFormData({ ...formData, name: e.target.value })} 
        />
        <button type="submit">Submit</button>
      </form>
    );
  },
});
```

## State Synchronization

### Frontend to Backend

```typescript
// Frontend initiates state change
const updateTheme = (newTheme: string) => {
  setState({
    ...state,
    theme: newTheme,
  });
  // This automatically syncs to backend
};
```

### Backend to Frontend

```python
# Backend initiates state change
async def chat_node(state: AgentState, config: RunnableConfig):
    # ... agent logic ...
    
    # Update state - automatically syncs to frontend
    return Command(
        goto="__end__",
        update={
            "proverbs": [...state.get("proverbs", []), "New proverb"],
            "messages": [response],
        }
    )
```

### Conflict Resolution

```typescript
// Frontend with optimistic updates
useCopilotAction({
  name: "updateCounter",
  handler: async ({ increment }) => {
    // Optimistic update
    const newValue = state.counter + increment;
    setState({ ...state, counter: newValue });
    
    // Backend will reconcile if there's a conflict
    return `Counter updated to ${newValue}`;
  },
});
```

## Advanced Patterns

### Conditional Tool Availability

```typescript
useCopilotAction({
  name: "deleteItem",
  parameters: [{ name: "itemId", type: "string", required: true }],
  // Only available when user has items
  available: state.items.length > 0,
  handler: ({ itemId }) => {
    setState({
      ...state,
      items: state.items.filter(item => item.id !== itemId),
    });
  },
});
```

### Tool Chaining

```python
@tool
async def multi_step_task(task_description: str) -> str:
    """Execute a multi-step task with progress updates."""
    
    # Step 1
    result1 = await step_one(task_description)
    # State update will stream to frontend
    
    # Step 2
    result2 = await step_two(result1)
    # Another state update
    
    # Step 3
    final = await step_three(result2)
    
    return f"Completed: {final}"
```

### Dynamic Tool Registration

```python
def create_workflow_with_dynamic_tools(user_tools: List[str]):
    """Create workflow with user-specified tools."""
    
    # Dynamically select tools
    selected_tools = [
        tool for tool in all_available_tools 
        if tool.name in user_tools
    ]
    
    workflow = StateGraph(AgentState)
    workflow.add_node("chat_node", chat_node)
    workflow.add_node("tool_node", ToolNode(tools=selected_tools))
    
    return workflow.compile()
```

### Error Handling

```typescript
useCopilotAction({
  name: "riskyOperation",
  parameters: [{ name: "data", type: "string", required: true }],
  handler: async ({ data }) => {
    try {
      const result = await performOperation(data);
      setState({ ...state, lastResult: result });
      return `Success: ${result}`;
    } catch (error) {
      console.error("Operation failed:", error);
      return `Error: ${error.message}`;
    }
  },
});
```

## Testing AG-UI Integrations

### Frontend Testing

```typescript
import { renderHook } from '@testing-library/react';

test('state updates correctly', async () => {
  const { result } = renderHook(() => useCoAgent({
    name: "test_agent",
    initialState: { counter: 0 },
  }));
  
  act(() => {
    result.current.setState({ counter: 1 });
  });
  
  expect(result.current.state.counter).toBe(1);
});
```

### Backend Testing

```python
import pytest
from langgraph.graph import StateGraph

async def test_agent_state_update():
    graph = create_test_graph()
    
    initial_state = {"proverbs": [], "messages": []}
    result = await graph.ainvoke(initial_state)
    
    assert len(result["proverbs"]) > 0
```

## Next Steps

- See [ag-ui-best-practices.md](./ag-ui-best-practices.md) for development guidelines
- See [ag-ui-overview.md](./ag-ui-overview.md) for core concepts

