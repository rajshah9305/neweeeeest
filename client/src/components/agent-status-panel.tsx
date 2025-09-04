import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Users, Play, FolderOpen, Save } from "lucide-react";
import AgentStatusCard from "./agent-status-card";
import type { Agent } from "@shared/schema";

interface AgentStatusPanelProps {
  agents: Agent[];
  isLoading: boolean;
  onStartGeneration: (prompt: string) => void;
}

export default function AgentStatusPanel({ agents, isLoading, onStartGeneration }: AgentStatusPanelProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleQuickStart = () => {
    if (isGenerating) return;
    setIsGenerating(true);
    onStartGeneration("Generate 4 different landing page designs for a SaaS productivity tool. Make them modern, clean, and conversion-focused with clear CTAs.");
    setTimeout(() => setIsGenerating(false), 1000); // Reset after brief delay
  };

  return (
    <div className="w-full lg:w-80 glass-card border-b lg:border-b-0 lg:border-r border-border/50 flex flex-col max-h-96 lg:max-h-full backdrop-blur-xl">
      {/* Agent Orchestra Header */}
      <div className="p-3 lg:p-4 border-b border-border/50">
        <h2 className="font-semibold text-sm text-foreground flex items-center">
          <Users className="w-4 h-4 mr-2 text-primary float-animation" />
          <span className="gradient-text">Agent Orchestra</span>
        </h2>
        <p className="text-xs text-muted-foreground mt-1" data-testid="text-agents-status">
          {agents.length} specialized CrewAI agents
        </p>
      </div>

      {/* Agent Status List - Scrollable on mobile */}
      <div className="flex-1 overflow-y-auto p-3 lg:p-4 custom-scrollbar">
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="p-3 border border-border rounded-lg animate-pulse">
                <div className="flex items-center space-x-2 mb-2">
                  <div className="w-8 h-8 bg-muted rounded-lg flex-shrink-0"></div>
                  <div className="space-y-1 min-w-0">
                    <div className="w-16 h-3 bg-muted rounded"></div>
                    <div className="w-24 h-2 bg-muted rounded"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-3">
            {agents.map((agent) => (
              <AgentStatusCard key={agent.id} agent={agent} />
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions - Horizontal on mobile/tablet, vertical on desktop */}
      <div className="p-3 lg:p-4 border-t border-border/50">
        <h3 className="font-medium text-sm text-foreground mb-3 gradient-text">Quick Actions</h3>
        <div className="flex lg:flex-col gap-2">
          <Button 
            className={`flex-1 lg:w-full justify-start text-xs lg:text-sm hover-lift ${isGenerating ? 'btn-premium' : 'glass-card border-border/50'}`}
            onClick={handleQuickStart}
            disabled={isGenerating}
            data-testid="button-start-generation"
          >
            <Play className="w-3 lg:w-4 h-3 lg:h-4 mr-1 lg:mr-2" />
            <span className="hidden sm:inline">{isGenerating ? 'Orchestrating...' : 'Start Generation'}</span>
            <span className="sm:hidden">Start</span>
          </Button>
          <Button 
            className="flex-1 lg:w-full justify-start text-xs lg:text-sm hover-lift glass-card border-border/50"
            data-testid="button-load-template"
          >
            <FolderOpen className="w-3 lg:w-4 h-3 lg:h-4 mr-1 lg:mr-2" />
            <span className="hidden sm:inline">Load Template</span>
            <span className="sm:hidden">Load</span>
          </Button>
          <Button 
            className="flex-1 lg:w-full justify-start text-xs lg:text-sm hover-lift glass-card border-border/50"
            data-testid="button-export-project"
          >
            <Save className="w-3 lg:w-4 h-3 lg:h-4 mr-1 lg:mr-2" />
            <span className="hidden sm:inline">Export Project</span>
            <span className="sm:hidden">Export</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
