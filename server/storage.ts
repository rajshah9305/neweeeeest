import { type Agent, type InsertAgent, type Project, type InsertProject, type Preview, type InsertPreview, type ChatMessage, type InsertChatMessage } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Agents
  getAgent(id: string): Promise<Agent | undefined>;
  getAgents(): Promise<Agent[]>;
  createAgent(agent: InsertAgent): Promise<Agent>;
  updateAgent(id: string, updates: Partial<Agent>): Promise<Agent | undefined>;
  
  // Projects
  getProject(id: string): Promise<Project | undefined>;
  getProjects(): Promise<Project[]>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: string, updates: Partial<Project>): Promise<Project | undefined>;
  
  // Previews
  getPreview(id: string): Promise<Preview | undefined>;
  getPreviewsByProject(projectId: string): Promise<Preview[]>;
  createPreview(preview: InsertPreview): Promise<Preview>;
  updatePreview(id: string, updates: Partial<Preview>): Promise<Preview | undefined>;
  
  // Chat Messages
  getChatMessage(id: string): Promise<ChatMessage | undefined>;
  getChatMessagesByProject(projectId: string): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
}

export class MemStorage implements IStorage {
  private agents: Map<string, Agent>;
  private projects: Map<string, Project>;
  private previews: Map<string, Preview>;
  private chatMessages: Map<string, ChatMessage>;

  constructor() {
    this.agents = new Map();
    this.projects = new Map();
    this.previews = new Map();
    this.chatMessages = new Map();
    
    // Initialize default agents
    this.initializeAgents();
  }

  private async initializeAgents() {
    const defaultAgents = [
      { name: "Architect", role: "UI/UX Structure", status: "idle", progress: 0, currentTask: null },
      { name: "Style Curator", role: "Colors & Typography", status: "idle", progress: 0, currentTask: null },
      { name: "Code Generator", role: "Production Code", status: "idle", progress: 0, currentTask: null },
      { name: "Previewer", role: "Live Rendering", status: "idle", progress: 0, currentTask: null },
      { name: "QA Tester", role: "Quality Assurance", status: "idle", progress: 0, currentTask: null },
      { name: "Exporter", role: "Code Export", status: "idle", progress: 0, currentTask: null },
    ];

    for (const agent of defaultAgents) {
      await this.createAgent(agent);
    }
  }

  // Agents
  async getAgent(id: string): Promise<Agent | undefined> {
    return this.agents.get(id);
  }

  async getAgents(): Promise<Agent[]> {
    return Array.from(this.agents.values());
  }

  async createAgent(insertAgent: InsertAgent): Promise<Agent> {
    const id = randomUUID();
    const agent: Agent = { 
      ...insertAgent, 
      id, 
      progress: insertAgent.progress || 0,
      status: insertAgent.status || 'idle',
      currentTask: insertAgent.currentTask || null,
      createdAt: new Date() 
    };
    this.agents.set(id, agent);
    return agent;
  }

  async updateAgent(id: string, updates: Partial<Agent>): Promise<Agent | undefined> {
    const agent = this.agents.get(id);
    if (!agent) return undefined;
    
    const updatedAgent = { ...agent, ...updates };
    this.agents.set(id, updatedAgent);
    return updatedAgent;
  }

  // Projects
  async getProject(id: string): Promise<Project | undefined> {
    return this.projects.get(id);
  }

  async getProjects(): Promise<Project[]> {
    return Array.from(this.projects.values());
  }

  async createProject(insertProject: InsertProject): Promise<Project> {
    const id = randomUUID();
    const now = new Date();
    const project: Project = { 
      ...insertProject, 
      id, 
      description: insertProject.description || null,
      status: insertProject.status || 'active',
      createdAt: now,
      updatedAt: now
    };
    this.projects.set(id, project);
    return project;
  }

  async updateProject(id: string, updates: Partial<Project>): Promise<Project | undefined> {
    const project = this.projects.get(id);
    if (!project) return undefined;
    
    const updatedProject = { ...project, ...updates, updatedAt: new Date() };
    this.projects.set(id, updatedProject);
    return updatedProject;
  }

  // Previews
  async getPreview(id: string): Promise<Preview | undefined> {
    return this.previews.get(id);
  }

  async getPreviewsByProject(projectId: string): Promise<Preview[]> {
    return Array.from(this.previews.values()).filter(preview => preview.projectId === projectId);
  }

  async createPreview(insertPreview: InsertPreview): Promise<Preview> {
    const id = randomUUID();
    const preview: Preview = { 
      ...insertPreview, 
      id, 
      status: insertPreview.status || 'queued',
      projectId: insertPreview.projectId || null,
      generatedCode: insertPreview.generatedCode || null,
      previewHtml: insertPreview.previewHtml || null,
      generationTime: insertPreview.generationTime || null,
      createdAt: new Date() 
    };
    this.previews.set(id, preview);
    return preview;
  }

  async updatePreview(id: string, updates: Partial<Preview>): Promise<Preview | undefined> {
    const preview = this.previews.get(id);
    if (!preview) return undefined;
    
    const updatedPreview = { ...preview, ...updates };
    this.previews.set(id, updatedPreview);
    return updatedPreview;
  }

  // Chat Messages
  async getChatMessage(id: string): Promise<ChatMessage | undefined> {
    return this.chatMessages.get(id);
  }

  async getChatMessagesByProject(projectId: string): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values())
      .filter(message => message.projectId === projectId)
      .sort((a, b) => a.createdAt!.getTime() - b.createdAt!.getTime());
  }

  async createChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const id = randomUUID();
    const message: ChatMessage = { 
      ...insertMessage, 
      id, 
      projectId: insertMessage.projectId || null,
      senderName: insertMessage.senderName || null,
      metadata: insertMessage.metadata || null,
      createdAt: new Date() 
    };
    this.chatMessages.set(id, message);
    return message;
  }
}

export const storage = new MemStorage();
