# CrewAI UI Generation Platform

## Overview

This is a sophisticated real-time UI generation platform that leverages CrewAI multi-agent orchestration to create landing pages and UI components. The system uses specialized AI agents working in parallel to generate four different UI variations simultaneously, with live previews and real-time collaboration features. Built as a full-stack application with React frontend and Express backend, it integrates with Cerebras AI for high-performance language model processing.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript in development mode (no RSC)
- **Build Tool**: Vite with development server integration
- **UI Components**: Radix UI primitives with shadcn/ui component library
- **Styling**: Tailwind CSS with CSS variables for theming
- **State Management**: TanStack Query for server state, React hooks for local state
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Communication**: WebSocket integration for live agent updates

### Backend Architecture
- **Runtime**: Node.js with Express server
- **Language**: TypeScript with ESM modules
- **API Pattern**: RESTful endpoints with WebSocket integration
- **Development**: Hot reload with Vite middleware integration
- **Error Handling**: Centralized error middleware with structured responses

### Multi-Agent System
- **Orchestration**: CrewAI framework with hierarchical process management
- **Agent Roles**: 
  - Architect (UI/UX Structure)
  - Style Curator (Colors & Typography) 
  - Code Generator (Production Code)
  - Previewer (Live Rendering)
- **Coordination**: Python-based agent coordinator with task delegation
- **Communication**: Real-time status updates via WebSocket

### Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM
- **Schema**: Normalized tables for agents, projects, previews, and chat messages
- **Session Storage**: In-memory storage with planned database persistence
- **File Storage**: Generated code and preview HTML stored in database

### Real-time Features
- **WebSocket Server**: Built into Express server for agent communication
- **Live Updates**: Agent status, progress tracking, and task coordination
- **Concurrent Generation**: Multiple UI variants generated simultaneously
- **Chat Interface**: Real-time messaging between user and agent system

### AI Integration
- **Primary LLM**: Cerebras Llama-4 Maverick model integration
- **API Client**: Custom Cerebras SDK wrapper with streaming support
- **Agent LLM**: CrewAI-compatible LLM instances for each specialized agent
- **Performance**: High-speed inference with 32K context window support

## External Dependencies

### AI Services
- **Cerebras AI**: Primary language model provider (llama-4-maverick-17b-128e-instruct)
- **CrewAI Framework**: Multi-agent orchestration and task management
- **Python Runtime**: Agent coordination and AI model interaction

### Database & Infrastructure  
- **PostgreSQL**: Primary database (configured via DATABASE_URL)
- **Neon Database**: Serverless PostgreSQL integration
- **Drizzle Kit**: Database migrations and schema management

### Development Tools
- **Monaco Editor**: In-browser code editing for generated components
- **ESBuild**: Production build optimization
- **PostCSS/Autoprefixer**: CSS processing pipeline

### UI Libraries
- **Radix UI**: Accessible component primitives
- **Tailwind CSS**: Utility-first styling framework
- **Lucide React**: Icon library for UI elements
- **React Hook Form**: Form state management with validation

### Runtime Dependencies
- **WebSocket (ws)**: Real-time communication server
- **Express Session**: Session management with PostgreSQL store
- **Date-fns**: Date manipulation utilities
- **Zod**: Runtime type validation and schema generation