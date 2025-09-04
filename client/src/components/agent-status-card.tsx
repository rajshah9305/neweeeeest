import { DraftingCompass, Palette, Code2, Monitor, ShieldCheck, Download } from "lucide-react";
import type { Agent } from "@shared/schema";

interface AgentStatusCardProps {
  agent: Agent;
}

const agentIcons = {
  "Architect": DraftingCompass,
  "Style Curator": Palette,
  "Code Generator": Code2,
  "Previewer": Monitor,
  "QA Tester": ShieldCheck,
  "Exporter": Download,
};

const agentColors = {
  "Architect": "blue",
  "Style Curator": "purple", 
  "Code Generator": "green",
  "Previewer": "indigo",
  "QA Tester": "red",
  "Exporter": "teal",
};

const statusColors = {
  active: "green",
  queued: "amber",
  idle: "gray",
  complete: "blue",
};

export default function AgentStatusCard({ agent }: AgentStatusCardProps) {
  const IconComponent = agentIcons[agent.name as keyof typeof agentIcons] || Monitor;
  const color = agentColors[agent.name as keyof typeof agentColors] || "gray";
  const statusColor = statusColors[agent.status as keyof typeof statusColors] || "gray";
  
  const isActive = agent.status === 'active';
  
  return (
    <div className={isActive ? "gradient-border" : "p-2 lg:p-3 border border-border rounded-lg"}>
      <div className={isActive ? "p-2 lg:p-3" : ""}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2 min-w-0">
            <div className={`w-6 lg:w-8 h-6 lg:h-8 bg-${color}-100 rounded-lg flex items-center justify-center flex-shrink-0`}>
              <IconComponent className={`w-3 lg:w-4 h-3 lg:h-4 text-${color}-600`} />
            </div>
            <div className="min-w-0">
              <h3 className="font-medium text-xs lg:text-sm text-foreground truncate" data-testid={`text-agent-name-${agent.name.toLowerCase().replace(' ', '-')}`}>
                {agent.name}
              </h3>
              <p className="text-xs text-muted-foreground hidden lg:block truncate">{agent.role}</p>
            </div>
          </div>
          <div className="flex items-center space-x-1 flex-shrink-0">
            <div className={`w-2 h-2 bg-${statusColor}-500 rounded-full ${isActive ? 'animate-pulse' : ''}`}></div>
            <span className={`text-xs text-${statusColor}-600 font-medium capitalize hidden sm:inline`} data-testid={`text-agent-status-${agent.name.toLowerCase().replace(' ', '-')}`}>
              {agent.status}
            </span>
          </div>
        </div>
        
        {agent.currentTask && (
          <div className="text-xs text-muted-foreground mb-2 truncate lg:whitespace-normal" data-testid={`text-agent-task-${agent.name.toLowerCase().replace(' ', '-')}`}>
            {agent.currentTask}
          </div>
        )}
        
        {isActive && agent.progress !== undefined && (
          <div className="mt-2 bg-secondary rounded-md p-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Progress</span>
              <span className="text-primary font-medium" data-testid={`text-agent-progress-${agent.name.toLowerCase().replace(' ', '-')}`}>
                {agent.progress}%
              </span>
            </div>
            <div className="mt-1 w-full bg-border rounded-full h-1.5 lg:h-1">
              <div 
                className="bg-primary h-1.5 lg:h-1 rounded-full transition-all duration-300" 
                style={{ width: `${agent.progress}%` }}
              ></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
