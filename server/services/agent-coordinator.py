#!/usr/bin/env python3
import asyncio
import json
from typing import Dict, List, Any
from crewai import Agent, Task, Crew
from .cerebras_client import CerebrasClient

class AgentCoordinator:
    """Coordinates communication between CrewAI agents"""
    
    def __init__(self):
        self.cerebras_client = CerebrasClient()
        self.active_agents = {}
        
    def create_specialized_agent(self, role: str, goal: str, backstory: str) -> Agent:
        """Create a specialized agent with Cerebras LLM"""
        return Agent(
            role=role,
            goal=goal,
            backstory=backstory,
            llm=self.cerebras_client.get_llm(),
            verbose=True,
            respect_context_window=True,
            allow_delegation=True
        )
    
    async def coordinate_task_execution(self, tasks: List[Task], agents: List[Agent]) -> Dict[str, Any]:
        """Coordinate execution of tasks across multiple agents"""
        
        crew = Crew(
            agents=agents,
            tasks=tasks,
            verbose=True,
            process="hierarchical",  # Use hierarchical process for better coordination
            manager_llm=self.cerebras_client.get_llm()
        )
        
        # Execute tasks with coordination
        result = crew.kickoff()
        
        return {
            'status': 'completed',
            'result': result,
            'agents_used': [agent.role for agent in agents],
            'tasks_completed': len(tasks)
        }
    
    def create_ui_generation_tasks(self, prompt: str, preview_type: str) -> List[Task]:
        """Create coordinated tasks for UI generation"""
        
        # Define task dependencies and coordination
        tasks = [
            Task(
                description=f"Analyze prompt '{prompt}' and create UI architecture for {preview_type}",
                expected_output="Detailed UI architecture specification",
                agent=None  # Will be assigned during crew creation
            ),
            Task(
                description=f"Create visual design system for {preview_type} based on architecture",
                expected_output="Complete style guide and design tokens",
                agent=None
            ),
            Task(
                description=f"Generate React/Next.js code for {preview_type} design",
                expected_output="Production-ready component code",
                agent=None
            ),
            Task(
                description=f"Create live preview HTML for {preview_type}",
                expected_output="Standalone HTML for live rendering",
                agent=None
            )
        ]
        
        return tasks
