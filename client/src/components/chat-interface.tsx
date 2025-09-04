import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Paperclip, MoreHorizontal, Cpu, User, DraftingCompass, Palette, Info } from "lucide-react";
import type { ChatMessage } from "@shared/schema";

interface ChatInterfaceProps {
  messages: ChatMessage[];
  onSendMessage: (message: string) => void;
  isConnected: boolean;
  lastWebSocketMessage: any;
}

export default function ChatInterface({ messages, onSendMessage, isConnected, lastWebSocketMessage }: ChatInterfaceProps) {
  const [inputMessage, setInputMessage] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, lastWebSocketMessage]);

  const handleSendMessage = () => {
    if (!inputMessage.trim() || isStreaming) return;
    
    setIsStreaming(true);
    onSendMessage(inputMessage.trim());
    setInputMessage("");
    
    // Reset streaming state after delay
    setTimeout(() => setIsStreaming(false), 2000);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getMessageIcon = (sender: string, senderName?: string) => {
    if (sender === 'user') return User;
    if (sender === 'system') return Cpu;
    if (senderName === 'Architect Agent') return DraftingCompass;
    if (senderName === 'Style Curator') return Palette;
    return Cpu;
  };

  const getMessageStyles = (sender: string) => {
    if (sender === 'user') {
      return {
        container: "flex items-start space-x-3 flex-row-reverse",
        content: "flex-1 min-w-0 text-right",
        bubble: "bg-primary text-primary-foreground inline-block",
        icon: "bg-accent text-accent-foreground"
      };
    }
    
    return {
      container: "flex items-start space-x-3",
      content: "flex-1 min-w-0",
      bubble: sender === 'system' ? "bg-secondary text-secondary-foreground" : "bg-card border border-border",
      icon: sender === 'system' ? "bg-primary text-primary-foreground" : "bg-blue-100 text-blue-600"
    };
  };

  // Mock initial messages if none exist
  const displayMessages = messages.length === 0 ? [
    {
      id: '1',
      sender: 'system',
      senderName: 'System',
      content: 'CrewAI Studio initialized successfully. 6 specialized agents are ready for orchestration. Cerebras Inference API connected with ultra-low latency.',
      createdAt: new Date(),
      projectId: '',
      metadata: null
    }
  ] : messages;

  return (
    <div className="flex-1 flex flex-col min-w-0 glass-card backdrop-blur-xl">
      {/* Chat Header */}
      <div className="p-3 lg:p-4 border-b border-border bg-card">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="font-semibold text-foreground text-sm lg:text-base">AI Orchestration Chat</h2>
            <p className="text-xs lg:text-sm text-muted-foreground hidden sm:block">Collaborate with CrewAI agents to generate elite UI designs</p>
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex" data-testid="button-chat-options">
              <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
            </Button>
          </div>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-3 lg:p-4 space-y-3 lg:space-y-4">
        {displayMessages.map((message) => {
          const IconComponent = getMessageIcon(message.sender, message.senderName || undefined);
          const styles = getMessageStyles(message.sender);
          
          return (
            <div key={message.id} className={styles.container}>
              <div className={`w-7 lg:w-8 h-7 lg:h-8 ${styles.icon} rounded-full flex items-center justify-center flex-shrink-0`}>
                <IconComponent className="w-3 lg:w-4 h-3 lg:h-4" />
              </div>
              <div className={styles.content}>
                <div className="flex items-center space-x-2 mb-1">
                  {message.sender === 'user' ? (
                    <>
                      <span className="text-xs text-muted-foreground">
                        {message.createdAt ? new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '2:15 PM'}
                      </span>
                      <span className="font-medium text-sm text-foreground">You</span>
                    </>
                  ) : (
                    <>
                      <span className="font-medium text-sm text-foreground">
                        {message.senderName || 'System'}
                      </span>
                      {message.metadata && typeof message.metadata === 'object' && 'status' in message.metadata && (
                        <span className={`text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full`}>
                          {(message.metadata as any).status}
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {message.createdAt ? new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '2:15 PM'}
                      </span>
                    </>
                  )}
                </div>
                <div className={`${styles.bubble} rounded-lg p-3 text-sm`} data-testid={`message-${message.sender}-${message.id}`}>
                  {message.content}
                  
                  {message.senderName === 'Architect Agent' && (
                    <div className="mt-3 p-2 bg-blue-50 rounded text-blue-700 text-xs">
                      <Info className="w-3 h-3 inline mr-1" />
                      Passing structured requirements to Style Curator...
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Streaming Indicator */}
        {isStreaming && (
          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
              <Palette className="w-4 h-4 text-purple-600" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-1">
                <span className="font-medium text-sm text-foreground">Style Curator</span>
                <span className="text-xs text-purple-600 bg-purple-100 px-2 py-0.5 rounded-full">generating</span>
                <span className="text-xs text-muted-foreground">now</span>
              </div>
              <div className="bg-card border border-border rounded-lg p-3">
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                  <span data-testid="text-streaming-indicator">Curating color palettes and typography...</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Chat Input */}
      <div className="p-4 border-t border-border bg-card">
        <div className="flex items-center space-x-2">
          <div className="flex-1 relative">
            <Input 
              type="text" 
              placeholder="Describe your UI requirements or ask agents to refine designs..." 
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              className="pr-12"
              disabled={isStreaming}
              data-testid="input-chat-message"
            />
            <Button 
              variant="ghost" 
              size="sm" 
              className="absolute right-3 top-1/2 transform -translate-y-1/2"
              data-testid="button-attach-file"
            >
              <Paperclip className="w-4 h-4" />
            </Button>
          </div>
          <Button 
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || isStreaming}
            data-testid="button-send-message"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
        <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
          <span>Press Enter to send • Shift+Enter for new line</span>
          <span>Powered by Cerebras llama-4-maverick-17b</span>
        </div>
      </div>
    </div>
  );
}
