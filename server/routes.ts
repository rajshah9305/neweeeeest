import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertProjectSchema, insertChatMessageSchema, insertPreviewSchema } from "@shared/schema";
import { z } from "zod";
import WebSocket, { WebSocketServer } from "ws";
import { spawn } from "child_process";
import path from "path";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // WebSocket server for real-time communication
  const wss = new WebSocketServer({ 
    server: httpServer,
    path: '/api/ws'
  });
  
  wss.on('connection', (ws) => {
    console.log('Client connected to WebSocket');
    
    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        if (data.type === 'start_generation') {
          // Start CrewAI orchestration
          await startCrewAIGeneration(data.projectId, data.prompt, ws);
        }
      } catch (error) {
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
      }
    });
    
    ws.on('close', () => {
      console.log('Client disconnected from WebSocket');
    });
  });

  // Agent routes
  app.get("/api/agents", async (req, res) => {
    try {
      const agents = await storage.getAgents();
      res.json(agents);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch agents" });
    }
  });

  app.get("/api/agents/:id", async (req, res) => {
    try {
      const agent = await storage.getAgent(req.params.id);
      if (!agent) {
        return res.status(404).json({ message: "Agent not found" });
      }
      res.json(agent);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch agent" });
    }
  });

  // Project routes
  app.get("/api/projects", async (req, res) => {
    try {
      const projects = await storage.getProjects();
      res.json(projects);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch projects" });
    }
  });

  app.post("/api/projects", async (req, res) => {
    try {
      const projectData = insertProjectSchema.parse(req.body);
      const project = await storage.createProject(projectData);
      res.status(201).json(project);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid project data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create project" });
    }
  });

  app.get("/api/projects/:id", async (req, res) => {
    try {
      const project = await storage.getProject(req.params.id);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      res.json(project);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch project" });
    }
  });

  // Preview routes
  app.get("/api/projects/:projectId/previews", async (req, res) => {
    try {
      const previews = await storage.getPreviewsByProject(req.params.projectId);
      res.json(previews);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch previews" });
    }
  });

  app.post("/api/projects/:projectId/previews", async (req, res) => {
    try {
      const previewData = insertPreviewSchema.parse({
        ...req.body,
        projectId: req.params.projectId
      });
      const preview = await storage.createPreview(previewData);
      res.status(201).json(preview);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid preview data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create preview" });
    }
  });

  // Chat message routes
  app.get("/api/projects/:projectId/messages", async (req, res) => {
    try {
      const messages = await storage.getChatMessagesByProject(req.params.projectId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post("/api/projects/:projectId/messages", async (req, res) => {
    try {
      const messageData = insertChatMessageSchema.parse({
        ...req.body,
        projectId: req.params.projectId
      });
      const message = await storage.createChatMessage(messageData);
      res.status(201).json(message);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid message data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create message" });
    }
  });

  // Start UI generation endpoint
  app.post("/api/projects/:projectId/generate", async (req, res) => {
    try {
      const { prompt } = req.body;
      if (!prompt) {
        return res.status(400).json({ message: "Prompt is required" });
      }

      // Create 4 preview placeholders
      const previewTypes = ['hero-focused', 'feature-grid', 'social-proof', 'minimalist'];
      const previews = [];

      for (const type of previewTypes) {
        const preview = await storage.createPreview({
          projectId: req.params.projectId,
          name: type.charAt(0).toUpperCase() + type.slice(1).replace('-', ' '),
          type,
          status: 'queued',
          generatedCode: null,
          previewHtml: null,
          generationTime: null,
        });
        previews.push(preview);
      }

      // Start background generation process
      startCrewAIGeneration(req.params.projectId, prompt, null);

      res.json({ message: "Generation started", previews });
    } catch (error) {
      res.status(500).json({ message: "Failed to start generation" });
    }
  });

  // Export code endpoint
  app.get("/api/previews/:previewId/export", async (req, res) => {
    try {
      const preview = await storage.getPreview(req.params.previewId);
      if (!preview) {
        return res.status(404).json({ message: "Preview not found" });
      }

      if (!preview.generatedCode) {
        return res.status(400).json({ message: "No generated code available" });
      }

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${preview.name}-export.zip"`);
      
      // In a real implementation, create a zip file with the generated code
      res.json({ code: preview.generatedCode, name: preview.name });
    } catch (error) {
      res.status(500).json({ message: "Failed to export code" });
    }
  });

  async function startCrewAIGeneration(projectId: string, prompt: string, ws: WebSocket | null) {
    try {
      // Spawn Python CrewAI orchestrator
      const pythonProcess = spawn('python3', [
        path.join(process.cwd(), 'server/services/crewai-orchestrator.py'),
        projectId,
        prompt
      ]);

      pythonProcess.stdout.on('data', async (data) => {
        try {
          const output = JSON.parse(data.toString());
          
          // Update agent status
          if (output.type === 'agent_update') {
            const agents = await storage.getAgents();
            const agent = agents.find(a => a.name === output.agent);
            if (agent) {
              await storage.updateAgent(agent.id, {
                status: output.status,
                progress: output.progress,
                currentTask: output.task
              });
            }
          }
          
          // Update preview status
          if (output.type === 'preview_update') {
            const previews = await storage.getPreviewsByProject(projectId);
            const preview = previews.find(p => p.type === output.previewType);
            if (preview) {
              await storage.updatePreview(preview.id, {
                status: output.status,
                generatedCode: output.code,
                previewHtml: output.html,
                generationTime: output.generationTime
              });
            }
          }

          // Send update via WebSocket
          if (ws) {
            ws.send(JSON.stringify(output));
          }
        } catch (parseError) {
          console.error('Failed to parse Python output:', data.toString());
        }
      });

      pythonProcess.stderr.on('data', (data) => {
        console.error('Python process error:', data.toString());
      });

    } catch (error) {
      console.error('Failed to start CrewAI generation:', error);
    }
  }

  return httpServer;
}
