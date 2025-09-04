import { Button } from "@/components/ui/button";
import { RefreshCw, Maximize2, Download } from "lucide-react";
import PreviewWindow from "./preview-window";
import type { Preview } from "@shared/schema";

interface MultiPreviewPanelProps {
  previews: Preview[];
  completedCount: number;
  totalCount: number;
}

export default function MultiPreviewPanel({ previews, completedCount, totalCount }: MultiPreviewPanelProps) {
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  // Ensure we always show 4 preview slots
  const previewSlots = [
    { type: 'hero-focused', name: 'Hero-Focused' },
    { type: 'feature-grid', name: 'Feature Grid' },
    { type: 'social-proof', name: 'Social Proof' },
    { type: 'minimalist', name: 'Minimalist' }
  ];

  const getPreviewForType = (type: string) => {
    return previews.find(p => p.type === type) || null;
  };

  return (
    <div className="w-full lg:w-2/5 glass-card border-t lg:border-t-0 lg:border-l border-border/50 flex flex-col min-h-0 backdrop-blur-xl">
      {/* Preview Header */}
      <div className="p-3 lg:p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="font-semibold text-foreground text-sm lg:text-base">Live Previews</h2>
            <p className="text-xs lg:text-sm text-muted-foreground">4 concurrent UI generations</p>
          </div>
          <div className="flex items-center space-x-1">
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex" data-testid="button-refresh-previews">
              <RefreshCw className="w-4 h-4 text-muted-foreground" />
            </Button>
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex" data-testid="button-maximize-previews">
              <Maximize2 className="w-4 h-4 text-muted-foreground" />
            </Button>
            <Button variant="ghost" size="sm" data-testid="button-download-previews">
              <Download className="w-3 lg:w-4 h-3 lg:h-4 text-muted-foreground" />
            </Button>
          </div>
        </div>
      </div>

      {/* Preview Grid */}
      <div className="flex-1 p-3 lg:p-4 min-h-0">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:gap-4 h-full">
          {previewSlots.map((slot) => {
            const preview = getPreviewForType(slot.type);
            return (
              <PreviewWindow
                key={slot.type}
                preview={preview}
                name={slot.name}
                type={slot.type}
              />
            );
          })}
        </div>
      </div>

      {/* Preview Actions */}
      <div className="p-3 lg:p-4 border-t border-border bg-secondary/50">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
          <div className="flex items-center space-x-2">
            <span className="text-xs text-muted-foreground" data-testid="text-preview-progress">
              {completedCount}/{totalCount} Complete
            </span>
            <div className="w-16 lg:w-20 bg-border rounded-full h-1">
              <div 
                className="bg-primary h-1 rounded-full transition-all duration-300" 
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              size="sm"
              disabled={completedCount === 0}
              data-testid="button-compare-all"
              className="text-xs lg:text-sm"
            >
              <span className="hidden sm:inline">Compare All</span>
              <span className="sm:hidden">Compare</span>
            </Button>
            <Button 
              size="sm"
              disabled={completedCount === 0}
              data-testid="button-export-best"
              className="text-xs lg:text-sm"
            >
              <span className="hidden sm:inline">Export Best</span>
              <span className="sm:hidden">Export</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
