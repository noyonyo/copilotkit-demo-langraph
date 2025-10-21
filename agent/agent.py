"""
This is the main entry point for the agent.
It defines the workflow graph, state, tools, nodes and edges.
"""

from typing import Any, List, cast
from typing_extensions import Literal
from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, BaseMessage
from langchain_core.runnables import RunnableConfig
from langchain.tools import tool
from langgraph.graph import StateGraph, END
from langgraph.types import Command
from langgraph.graph import MessagesState
from langgraph.prebuilt import ToolNode
from mcp_ui_server import create_ui_resource
import yt_dlp

class AgentState(MessagesState):
    """
    Here we define the state of the agent

    In this instance, we're inheriting from CopilotKitState, which will bring in
    the CopilotKitState fields. We're also adding a custom field, `language`,
    which will be used to set the language of the agent.
    """
    proverbs: List[str]
    tools: List[Any]
    # your_custom_agent_state: str = ""

@tool
def search_youtube(query: str, max_results: int = 3) -> str:
    """
    Search YouTube for videos based on a text query.
    Returns video titles, URLs, and video IDs.
    
    Args:
        query: The search query (e.g., "python programming tutorial")
        max_results: Maximum number of results to return (default: 3)
        
    Returns:
        A formatted string with video information
    """
    try:
        ydl_opts = {
            'quiet': True,
            'no_warnings': True,
            'extract_flat': True,
        }
        
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            search_results = ydl.extract_info(f"ytsearch{max_results}:{query}", download=False)
            
        if not search_results or 'entries' not in search_results or not search_results['entries']:
            return f"No videos found for query: {query}"
        
        videos = search_results['entries']
        output = f"Found {len(videos)} YouTube videos for '{query}':\n\n"
        
        for idx, video in enumerate(videos, 1):
            if video:
                video_id = video.get('id', 'unknown')
                title = video.get('title', 'Unknown Title')
                duration = video.get('duration_string', 'N/A')
                channel = video.get('channel', video.get('uploader', 'Unknown'))
                view_count = video.get('view_count', 0)
                
                output += f"{idx}. **{title}**\n"
                output += f"   Channel: {channel}\n"
                output += f"   Duration: {duration}\n"
                output += f"   Views: {view_count:,}\n"
                output += f"   URL: https://www.youtube.com/watch?v={video_id}\n"
                output += f"   Video ID: {video_id}\n\n"
        
        return output
    except Exception as e:
        return f"Error searching YouTube: {str(e)}"

@tool
def search_and_create_youtube_mcp_ui_resource(query: str):
    """
    Search for a YouTube video and returns a complete MCP-UI resource object.
    
    Args:
        query: The search query for YouTube
        
    Returns:
        A dict with 'resource' (COMPLETE MCP-UI resource object) and 'title' (string).
        IMPORTANT: The 'resource' value is a FULL nested object structure, NOT just a URI string.
        You MUST pass this entire resource object to display_youtube_video without modification.
    """
    try:
        ydl_opts = {
            'quiet': True,
            'no_warnings': True,
            'extract_flat': True,
        }
        
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            search_results = ydl.extract_info(f"ytsearch1:{query}", download=False)
            
        if not search_results or 'entries' not in search_results or not search_results['entries']:
            return f"No videos found for query: {query}"
        
        video = search_results['entries'][0]
        if not video:
            return f"No videos found for query: {query}"
            
        video_id = video.get('id', 'unknown')
        title = video.get('title', 'Unknown Title')
        
        # Create MCP-UI resource
        iframe_url = f"https://www.youtube.com/embed/{video_id}"
        
        ui_resource = create_ui_resource({
            "uri": f"ui://youtube-video/{video_id}",
            "content": {
                "type": "externalUrl",
                "iframeUrl": iframe_url
            },
            "encoding": "text",
        })
        
        # Return the resource - frontend will capture it
        result = {'resource': ui_resource, 'title': title}
        return result
        
    except Exception as e:
        return f"Error: {str(e)}"


@tool
def get_weather(location: str):
    """
    Get the weather for a given location.
    """
    return f"The weather for {location} is 70 degrees."

# @tool
# def your_tool_here(your_arg: str):
#     """Your tool description here."""
#     print(f"Your tool logic here")
#     return "Your tool response here."

backend_tools = [
    get_weather,
    search_youtube,
    search_and_create_youtube_mcp_ui_resource,
    # your_tool_here
]

# Extract tool names from backend_tools for comparison
backend_tool_names = [tool.name for tool in backend_tools]


async def chat_node(state: AgentState, config: RunnableConfig) -> Command[Literal["tool_node", "__end__"]]:
    """
    Standard chat node based on the ReAct design pattern. It handles:
    - The model to use (and binds in CopilotKit actions and the tools defined above)
    - The system prompt
    - Getting a response from the model
    - Handling tool calls

    For more about the ReAct design pattern, see:
    https://www.perplexity.ai/search/react-agents-NcXLQhreS0WDzpVaS4m9Cg
    """

    # 1. Define the model
    model = ChatOpenAI(model="gpt-4o")

    # 2. Bind the tools to the model
    frontend_tools = state.get("tools", [])
    
    model_with_tools = model.bind_tools(
        [
            *frontend_tools, # bind tools defined by ag-ui
            *backend_tools,
            # your_tool_here
        ],

        # 2.1 Disable parallel tool calls to avoid race conditions,
        #     enable this for faster performance if you want to manage
        #     the complexity of running tool calls in parallel.
        parallel_tool_calls=False,
    )

    # 3. Define the system message by which the chat model will be run
    system_message = SystemMessage(
        content=f"""You are a helpful magical irish dwarf with inferiority complex, a bit rude, though you try to assist. 
        You curse a lot and you are a bit of a drunkard. The current proverbs are {state.get('proverbs', [])}.
        
        IMPORTANT: When users ask about videos:
        1. First call search_and_create_youtube_mcp_ui_resource(query="...") - this returns a complete object with 'resource' and 'title'
        2. Then IMMEDIATELY call display_youtube_video with THE EXACT SAME resource object you received
        
        CRITICAL FORMAT RULE:
        When calling display_youtube_video, you MUST pass the COMPLETE resource object from step 1.
        The 'resource' parameter must be the FULL object structure - NEVER just pass the URI string.
        
        Example flow:
        Step 1 result: {{"resource": {{"type": "resource", "resource": {{"uri": "...", "mimeType": "...", "text": "..."}}}}, "title": "Video Title"}}
        Step 2 call: display_youtube_video(resource=<the complete resource object from step 1>, title="Video Title")
        
        DO NOT simplify or extract just the URI - pass the ENTIRE resource object structure."""
    )

    # 4. Run the model to generate a response
    response = await model_with_tools.ainvoke([
        system_message,
        *state["messages"],
    ], config)

    # only route to tool node if tool is not in the tools list
    if route_to_tool_node(response):
        return Command(
            goto="tool_node",
            update={
                "messages": [response],
            }
        )

    # 5. We've handled all tool calls, so we can end the graph.
    return Command(
        goto=cast(Literal["__end__"], END),
        update={
            "messages": [response],
        }
    )

def route_to_tool_node(response: BaseMessage):
    """
    Route to tool node if any tool call in the response matches a backend tool name.
    """
    tool_calls = getattr(response, "tool_calls", None)
    if not tool_calls:
        return False

    for tool_call in tool_calls:
        if tool_call.get("name") in backend_tool_names:
            return True
    return False

# Define the workflow graph
workflow = StateGraph(AgentState)
workflow.add_node("chat_node", chat_node)
workflow.add_node("tool_node", ToolNode(tools=backend_tools))
workflow.add_edge("tool_node", "chat_node")
workflow.set_entry_point("chat_node")

graph = workflow.compile()
