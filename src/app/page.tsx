"use client";

import { useCoAgent, useCopilotAction } from "@copilotkit/react-core";
import { CopilotKitCSSProperties, CopilotSidebar, useChatContext } from "@copilotkit/react-ui";
import { useState, useEffect } from "react";
import { UIResourceRenderer } from "@mcp-ui/client";

function CustomHeader() {
  const { setOpen } = useChatContext();

  return (
    <div className="copilotKitHeader" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem' }}>
      <h2 style={{ margin: 0 }}>Popup Assistant</h2>
      <button
        onClick={() => setOpen(false)}
        style={{
          background: 'transparent',
          border: 'none',
          color: '#e2e8f0',
          cursor: 'pointer',
          fontSize: '1.5rem',
          padding: '0.25rem 0.5rem',
        }}
        aria-label="Close"
      >
        ✕
      </button>
    </div>
  );
}

export default function CopilotKitPage() {
  const [themeColor, setThemeColor] = useState("#0f172a");
  const [videoResource, setVideoResource] = useState<any>(null);

  // Set CSS variable on document root so it cascades properly
  useEffect(() => {
    document.documentElement.style.setProperty('--background', themeColor);
  }, [themeColor]);

  // 🪁 Frontend Actions: https://docs.copilotkit.ai/guides/frontend-actions
  useCopilotAction({
    name: "setThemeColor",
    parameters: [{
      name: "themeColor",
      description: "The theme color to set. Make sure to pick nice colors.",
      required: true,
    }],
    handler({ themeColor }) {
      setThemeColor(themeColor);
    },
  });

  return (
    <main>
      <YourMainContent themeColor={themeColor} videoResource={videoResource} setVideoResource={setVideoResource} />
      <CopilotSidebar
        clickOutsideToClose={false}
        defaultOpen={true}
        labels={{
          title: "Popup Assistant",
          initial: "👋 Hi, there! You're chatting with an agent. This agent comes with a few tools to get you started.\n\nFor example you can try:\n- **Frontend Tools**: \"Set the theme to orange\"\n- **Shared State**: \"Write a proverb about AI\"\n- **Generative UI**: \"Get the weather in SF\"\n- **MCP-UI YouTube**: \"Show me a video about cats\" or \"Search for Python tutorials\"\n\nAs you interact with the agent, you'll see the UI update in real-time to reflect the agent's **state**, **tool calls**, and **progress**."
        }}
        Header={CustomHeader}
      />
    </main>
  );
}

// State of the agent, make sure this aligns with your agent's state.
type AgentState = {
  proverbs: string[];
}

function YourMainContent({
  themeColor,
  videoResource,
  setVideoResource
}: {
  themeColor: string;
  videoResource: any;
  setVideoResource: (resource: any) => void;
}) {
  // 🪁 Shared State: https://docs.copilotkit.ai/coagents/shared-state
  const { state, setState } = useCoAgent<AgentState>({
    name: "sample_agent",
    initialState: {
      proverbs: [
        "CopilotKit may be new, but its the best thing since sliced bread.",
      ],
    },
  })

  // 🪁 Frontend Actions: https://docs.copilotkit.ai/coagents/frontend-actions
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

  //🪁 Generative UI: https://docs.copilotkit.ai/coagents/generative-ui
  useCopilotAction({
    name: "get_weather",
    description: "Get the weather for a given location.",
    available: "disabled",
    parameters: [
      { name: "location", type: "string", required: true },
    ],
    render: ({ args }) => {
      return <WeatherCard location={args.location} themeColor={themeColor} />
    },
  });

  // YouTube video player - MCP-UI integration
  useCopilotAction({
    name: "display_youtube_video",
    description: "Display a YouTube video on the main page using a complete MCP-UI resource object. The 'resource' parameter MUST be the full nested object structure returned from search_and_create_youtube_mcp_ui_resource, NOT just a URI string.",
    parameters: [
      {
        name: "resource",
        type: "object",
        required: true,
        description: "Complete MCP-UI resource object with nested structure including type, resource.uri, resource.mimeType, and resource.text"
      },
      {
        name: "title",
        type: "string",
        required: false,
        description: "The title of the video"
      },
    ],
    handler: (response) => {
      const { resource, title } = response;

      // Handle different possible formats the agent might send
      let actualResource;

      if (typeof resource === 'string') {
        // Agent sent just a URI string - this is WRONG but we'll handle it
        console.warn("⚠️ Agent sent URI string instead of full resource object:", resource);
        return `Error: Invalid resource format. Expected object, got string: ${resource}`;
      } else if (resource && typeof resource === 'object') {
        // Agent sent an object - check if it's the correct nested structure
        if ('type' in resource && 'resource' in resource) {
          // Correct format: {type: "resource", resource: {...}}
          actualResource = resource.resource;
        } else if ('uri' in resource || 'iframeUrl' in resource) {
          // Direct resource object without wrapper
          actualResource = resource;
        } else {
          return `Error: Unknown resource format`;
        }
      }

      if (actualResource) {
        setVideoResource(actualResource);
        return `Video "${title}" displayed on main page`;
      }

      return `Error: Failed to extract resource`;
    },
  });

  return (
    <div
      className="h-screen w-screen flex justify-center items-center flex-col transition-all duration-300 relative gap-6 p-4 overflow-auto"
      style={{
        background: `linear-gradient(135deg, 
          ${themeColor}15 0%, 
          ${themeColor}05 50%, 
          transparent 100%)`
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/10 via-transparent to-pink-900/10 pointer-events-none" />

      {/* MCP-UI Video Display */}
      {videoResource && (
        <div className="relative z-10 bg-slate-800/40 backdrop-blur-xl p-6 rounded-2xl shadow-2xl max-w-4xl w-full border border-slate-700/50">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-white">Video Player</h2>
            <button
              onClick={() => setVideoResource(null)}
              className="bg-red-500/80 hover:bg-red-600 text-white rounded-full h-8 w-8 flex items-center justify-center transition-colors"
            >
              ✕
            </button>
          </div>
          <div className="relative w-full" style={{ aspectRatio: '16/9' }}>
            <div className="absolute inset-0 overflow-hidden rounded-lg">
              <UIResourceRenderer resource={videoResource} />
            </div>
          </div>
        </div>
      )}

      {/* Proverbs Section */}
      <div className="relative z-10 bg-slate-800/40 backdrop-blur-xl p-8 rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-700/50">
        <h1 className="text-4xl font-bold text-white mb-2 text-center bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">Proverbs</h1>
        <p className="text-slate-300 text-center italic mb-6">This is a demonstrative page, but it could be anything you want! 🪁</p>
        <hr className="border-slate-600/50 my-6" />
        <div className="flex flex-col gap-3">
          {state.proverbs?.map((proverb, index) => (
            <div
              key={index}
              className="bg-slate-700/30 p-4 rounded-xl text-slate-100 relative group hover:bg-slate-700/50 transition-all border border-slate-600/30 hover:border-purple-500/50"
            >
              <p className="pr-8">{proverb}</p>
              <button
                onClick={() => setState({
                  ...state,
                  proverbs: (state.proverbs || []).filter((_, i) => i !== index),
                })}
                className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 transition-opacity 
                  bg-red-500/80 hover:bg-red-600 text-white rounded-full h-6 w-6 flex items-center justify-center"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        {state.proverbs?.length === 0 && <p className="text-center text-slate-400 italic my-8">
          No proverbs yet. Ask the assistant to add some!
        </p>}
      </div>
    </div>
  );
}

// Simple sun icon for the weather card
function SunIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-14 h-14 text-yellow-200">
      <circle cx="12" cy="12" r="5" />
      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" strokeWidth="2" stroke="currentColor" />
    </svg>
  );
}

// Weather card component where the location and themeColor are based on what the agent
// sets via tool calls.
function WeatherCard({ location, themeColor }: { location?: string, themeColor: string }) {
  return (
    <div
      className="rounded-xl shadow-2xl mt-6 mb-4 max-w-md w-full bg-slate-800/60 backdrop-blur-xl border border-slate-700/50"
    >
      <div
        className="p-4 w-full rounded-xl"
        style={{
          background: `linear-gradient(135deg, ${themeColor}40 0%, ${themeColor}20 100%)`
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-white capitalize">{location}</h3>
            <p className="text-slate-300">Current Weather</p>
          </div>
          <SunIcon />
        </div>

        <div className="mt-4 flex items-end justify-between">
          <div className="text-3xl font-bold text-white">70°</div>
          <div className="text-sm text-slate-300">Clear skies</div>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-600/50">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-slate-400 text-xs">Humidity</p>
              <p className="text-white font-medium">45%</p>
            </div>
            <div>
              <p className="text-slate-400 text-xs">Wind</p>
              <p className="text-white font-medium">5 mph</p>
            </div>
            <div>
              <p className="text-slate-400 text-xs">Feels Like</p>
              <p className="text-white font-medium">72°</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

