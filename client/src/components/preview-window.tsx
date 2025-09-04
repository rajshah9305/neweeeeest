import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ExternalLink, Code, Clock } from "lucide-react";
import MonacoEditor from "./ui/monaco-editor";
import type { Preview } from "@shared/schema";

interface PreviewWindowProps {
  preview: Preview | null;
  name: string;
  type: string;
}

export default function PreviewWindow({ preview, name, type }: PreviewWindowProps) {
  const [showCode, setShowCode] = useState(false);
  
  const status = preview?.status || 'queued';
  const statusColors = {
    complete: 'green',
    generating: 'amber',
    queued: 'gray',
    error: 'red'
  };
  
  const statusColor = statusColors[status as keyof typeof statusColors] || 'gray';
  const generationTime = preview?.generationTime ? `${(preview.generationTime / 1000).toFixed(1)}s` : '--';

  const handleExternalLink = () => {
    if (preview?.previewHtml) {
      const newWindow = window.open();
      if (newWindow) {
        newWindow.document.write(preview.previewHtml);
        newWindow.document.close();
      }
    }
  };

  const handleExportCode = async () => {
    if (preview?.id) {
      try {
        const response = await fetch(`/api/previews/${preview.id}/export`);
        const data = await response.json();
        
        // Create and download zip file (simplified implementation)
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${name.toLowerCase().replace(' ', '-')}-export.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (error) {
        console.error('Failed to export code:', error);
      }
    }
  };

  return (
    <div className="bg-background border border-border rounded-lg overflow-hidden">
      {/* Preview Header */}
      <div className="p-2 bg-secondary border-b border-border flex items-center justify-between">
        <div className="flex items-center space-x-2 min-w-0">
          <div className={`w-2 h-2 bg-${statusColor}-500 rounded-full ${status === 'generating' ? 'animate-pulse' : ''} flex-shrink-0`}></div>
          <span className="text-xs font-medium text-secondary-foreground truncate" data-testid={`text-preview-name-${type}`}>
            {name}
          </span>
        </div>
        <div className="flex items-center space-x-1 flex-shrink-0">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleExternalLink}
            disabled={!preview?.previewHtml}
            data-testid={`button-external-link-${type}`}
            className="h-6 w-6 p-0"
          >
            <ExternalLink className="w-3 h-3 text-muted-foreground" />
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setShowCode(!showCode)}
            disabled={!preview?.generatedCode}
            data-testid={`button-show-code-${type}`}
            className="h-6 w-6 p-0"
          >
            <Code className="w-3 h-3 text-muted-foreground" />
          </Button>
        </div>
      </div>

      {/* Preview Content */}
      <div className="h-32 sm:h-40 lg:h-48 overflow-y-auto">
        {showCode && preview?.generatedCode ? (
          <MonacoEditor
            value={preview.generatedCode}
            language="typescript"
            height="192px"
            options={{
              readOnly: true,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              fontSize: 11,
              lineNumbers: 'off'
            }}
          />
        ) : status === 'complete' && preview?.previewHtml ? (
          <iframe
            srcDoc={preview.previewHtml}
            className="w-full h-full border-none"
            sandbox="allow-scripts"
            title={`Preview: ${name}`}
          />
        ) : status === 'generating' ? (
          <div className="p-4 h-full flex items-center justify-center">
            <div className="text-center space-y-2">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="text-xs text-muted-foreground" data-testid={`text-preview-generating-${type}`}>
                Generating {name.toLowerCase()}...
              </p>
            </div>
          </div>
        ) : status === 'error' ? (
          <div className="p-4 h-full flex items-center justify-center">
            <div className="text-center space-y-2">
              <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                <span className="text-red-600 text-xs">!</span>
              </div>
              <p className="text-xs text-red-600">Generation failed</p>
            </div>
          </div>
        ) : (
          <div className="p-4 h-full flex items-center justify-center bg-muted/20">
            <div className="text-center space-y-2">
              <Clock className="w-8 h-8 text-muted-foreground mx-auto" />
              <p className="text-xs text-muted-foreground" data-testid={`text-preview-queued-${type}`}>
                Queued for generation
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Preview Footer */}
      <div className="p-2 bg-secondary border-t border-border">
        <div className="flex items-center justify-between text-xs">
          <span className={`text-${statusColor}-600 font-medium capitalize`} data-testid={`text-preview-status-${type}`}>
            {status}
          </span>
          <span className="text-muted-foreground">{generationTime}</span>
        </div>
      </div>
    </div>
  );
}
