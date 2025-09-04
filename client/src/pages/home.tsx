import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import AgentStatusPanel from "@/components/agent-status-panel";
import ChatInterface from "@/components/chat-interface";
import MultiPreviewPanel from "@/components/multi-preview-panel";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BrainCircuit, Settings, HelpCircle, Cpu, Zap, Activity } from "lucide-react";
import { useWebSocket } from "@/hooks/use-websocket";
import type { Agent, Project, Preview, ChatMessage } from "@shared/schema";

export default function Home() {
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [cerebrasModel, setCerebrasModel] = useState("llama-4-maverick-17b-128e-instruct");
  
  const { isConnected, lastMessage, sendMessage } = useWebSocket();

  // Fetch agents
  const { data: agents = [], isLoading: agentsLoading } = useQuery<Agent[]>({
    queryKey: ['/api/agents'],
  });

  // Fetch projects
  const { data: projects = [] } = useQuery<Project[]>({
    queryKey: ['/api/projects'],
  });

  // Fetch previews for current project
  const { data: previews = [] } = useQuery<Preview[]>({
    queryKey: ['/api/projects', currentProject?.id, 'previews'],
    enabled: !!currentProject?.id,
  });

  // Fetch chat messages for current project
  const { data: messages = [] } = useQuery<ChatMessage[]>({
    queryKey: ['/api/projects', currentProject?.id, 'messages'],
    enabled: !!currentProject?.id,
  });

  // Create default project on load
  useEffect(() => {
    if (projects.length === 0 && !currentProject) {
      // Create a default project
      fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'CrewAI UI Generation Session',
          description: 'Elite UI orchestration with 4 live previews',
          status: 'active'
        })
      }).then(res => res.json()).then(project => {
        setCurrentProject(project);
      });
    } else if (projects.length > 0 && !currentProject) {
      setCurrentProject(projects[0]);
    }
  }, [projects, currentProject]);

  const handleStartGeneration = (prompt: string) => {
    if (!currentProject) return;
    
    // Send message via WebSocket
    sendMessage({
      type: 'start_generation',
      projectId: currentProject.id,
      prompt
    });

    // Also make HTTP request for backup
    fetch(`/api/projects/${currentProject.id}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt })
    });
  };

  const completedPreviews = previews.filter(p => p.status === 'complete').length;
  const totalPreviews = previews.length || 4;

  return (
    <div className="h-screen flex flex-col bg-background text-foreground overflow-hidden neural-bg">
      {/* Top Navigation Bar */}
      <nav className="h-14 glass-card border-b border-border/50 flex items-center justify-between px-3 sm:px-6 relative z-50 backdrop-blur-xl">
        <div className="flex items-center space-x-2 sm:space-x-4 min-w-0">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center flex-shrink-0 float-animation">
              <BrainCircuit className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="font-semibold gradient-text text-sm sm:text-base truncate" data-testid="app-title">CrewAI Studio</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">Elite UI Orchestration Platform</p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-1 sm:space-x-2">
          {/* Cerebras API Status */}
          <div className="flex items-center space-x-1 sm:space-x-2 px-2 sm:px-3 py-1.5 glass-card rounded-xl hover-lift">
            <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isConnected ? 'status-active' : 'bg-red-500'}`} />
            <Cpu className="w-3 h-3 text-primary hidden sm:inline" />
            <span className="text-xs font-medium text-secondary-foreground hidden sm:inline" data-testid="connection-status">
              {isConnected ? 'Cerebras Online' : 'Offline'}
            </span>
            <span className="text-xs text-emerald-400 font-mono hidden lg:inline">15ms</span>
          </div>
          
          {/* Model Selector */}
          <Select value={cerebrasModel} onValueChange={setCerebrasModel}>
            <SelectTrigger className="w-32 sm:w-48 lg:w-64 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="llama-4-maverick-17b-128e-instruct">llama-4-maverick-17b-128e-instruct</SelectItem>
              <SelectItem value="llama3.1-70b">llama3.1-70b</SelectItem>
              <SelectItem value="llama3.1-8b">llama3.1-8b</SelectItem>
            </SelectContent>
          </Select>
          
          {/* Action Buttons */}
          <Button variant="ghost" size="sm" className="hidden sm:inline-flex" data-testid="button-settings">
            <Settings className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" className="hidden sm:inline-flex" data-testid="button-help">
            <HelpCircle className="w-4 h-4" />
          </Button>
        </div>
      </nav>

      {/* Main Layout */}
      <div className="flex flex-col lg:flex-row h-[calc(100vh-3.5rem)]">
        {/* Mobile/Tablet: Stack vertically, Desktop: Side by side */}
        
        {/* Agent Status Panel - Top on mobile/tablet, Left on desktop */}
        <div className="lg:block">
          <AgentStatusPanel 
            agents={agents} 
            isLoading={agentsLoading}
            onStartGeneration={handleStartGeneration}
          />
        </div>

        {/* Chat Interface - Center on all screens */}
        <div className="flex-1 min-h-0">
          <ChatInterface 
            messages={messages}
            onSendMessage={handleStartGeneration}
            isConnected={isConnected}
            lastWebSocketMessage={lastMessage}
          />
        </div>

        {/* Preview Panel - Bottom on mobile/tablet, Right on desktop */}
        <div className="lg:block">
          <MultiPreviewPanel 
            previews={previews}
            completedCount={completedPreviews}
            totalCount={totalPreviews}
          />
        </div>
      </div>

      {/* Advanced Status Bar */}
      <div className="h-8 glass-card border-t border-border/50 flex items-center justify-between px-2 sm:px-4 text-xs backdrop-blur-xl">
        <div className="flex items-center space-x-2 sm:space-x-4">
          <div className="flex items-center space-x-1">
            <Activity className="w-3 h-3 text-emerald-400" />
            <span className="gradient-text font-medium hidden sm:inline">CrewAI Studio v2.1</span>
          </div>
          <span className="hidden sm:inline text-muted-foreground">•</span>
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            <span data-testid="text-agents-count" className="text-emerald-400 font-medium">{agents.length} agents orchestrated</span>
          </div>
          <span className="hidden md:inline text-muted-foreground">•</span>
          <div className="hidden md:flex items-center space-x-1">
            <Zap className="w-3 h-3 text-yellow-400" />
            <span className="text-yellow-400 font-mono">15ms</span>
          </div>
        </div>
        <div className="flex items-center space-x-2 sm:space-x-4">
          <div className="hidden sm:flex items-center space-x-1">
            <div className="w-16 h-1 bg-border rounded-full overflow-hidden">
              <div className="w-3/10 h-full bg-gradient-to-r from-blue-400 to-emerald-400 rounded-full"></div>
            </div>
            <span className="text-blue-400 font-mono text-xs">RAM: 30%</span>
          </div>
          <span className="hidden lg:inline text-muted-foreground">•</span>
          <div className="hidden lg:flex items-center space-x-1">
            <div className="w-12 h-1 bg-border rounded-full overflow-hidden">
              <div className="w-1/8 h-full bg-gradient-to-r from-purple-400 to-pink-400 rounded-full"></div>
            </div>
            <span className="text-purple-400 font-mono">1.2K/32K tokens</span>
          </div>
        </div>
      </div>
    </div>
  );
}
