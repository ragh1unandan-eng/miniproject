from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
import os
import json
import requests
from datetime import datetime, timedelta

# Determine which AI provider to use.
# This service uses Google Generative Language API (Text-Bison) via the GOOGLE_API_KEY.
GOOGLE_API_KEY = os.getenv('GOOGLE_API_KEY')


def call_google_text_bison(prompt_text, temperature=0.7, max_output_tokens=512):
    """Call Google Generative Language API (text-bison-001) with an API key."""
    if not GOOGLE_API_KEY:
        raise RuntimeError('GOOGLE_API_KEY not configured')

    url = f"https://generativelanguage.googleapis.com/v1beta2/models/text-bison-001:generateText?key={GOOGLE_API_KEY}"
    payload = {
        "prompt": {"text": prompt_text},
        "temperature": temperature,
        "maxOutputTokens": max_output_tokens,
    }
    resp = requests.post(url, json=payload, timeout=30)
    resp.raise_for_status()
    data = resp.json()
    # response format: { 'candidates': [ {'output': '...'} ], ... }
    if 'candidates' in data and len(data['candidates']) > 0:
        return data['candidates'][0].get('output', '')
    # fallback to raw text if available
    return data.get('output', '')


# Note: this service uses Google Generative Language (text-bison) via the
# `GOOGLE_API_KEY`.


@api_view(['POST'])
def prioritize_tasks(request):
    """AI-powered task prioritization"""
    try:
        tasks = request.data.get('tasks', [])
        
        if not tasks:
            return Response({'error': 'No tasks provided'}, status=status.HTTP_400_BAD_REQUEST)

        # Build prompt for prioritization
        prompt = f"""Analyze the following tasks and assign priority scores (0-100) based on:
1. Deadline urgency
2. Task dependencies
3. Project deadlines
4. Current status

Tasks:
{json.dumps(tasks, indent=2)}

Return a JSON array with taskId and score for each task."""

        # Use Google Generative API (text-bison). Require GOOGLE_API_KEY to be configured.
        if not GOOGLE_API_KEY:
            return Response({'error': 'GOOGLE_API_KEY not configured'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        system_text = "You are a task prioritization expert. Return only valid JSON."
        combined = f"System: {system_text}\n\nUser: {prompt}"
        text = call_google_text_bison(combined, temperature=0.3, max_output_tokens=1024)
        result = json.loads(text)
        
        return Response({
            'priorities': result,
            'timestamp': datetime.now().isoformat()
        })
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
def summarize_project(request):
    """Generate AI summary of project progress"""
    try:
        project = request.data.get('project', {})
        tasks = request.data.get('tasks', [])

        completed = sum(1 for t in tasks if t.get('status') == 'done')
        in_progress = sum(1 for t in tasks if t.get('status') == 'in_progress')
        todo = sum(1 for t in tasks if t.get('status') == 'todo')

        prompt = f"""Generate a concise, natural language summary of this project:

Project: {project.get('name', 'Unknown')}
Description: {project.get('description', 'N/A')}
Progress: {project.get('progress', 0)}%
Start Date: {project.get('startDate', 'N/A')}
End Date: {project.get('endDate', 'N/A')}

Tasks Status:
- Completed: {completed}
- In Progress: {in_progress}
- To Do: {todo}

Provide a 2-3 sentence summary highlighting key achievements, current focus, and upcoming priorities."""

        if not GOOGLE_API_KEY:
            return Response({'error': 'GOOGLE_API_KEY not configured'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        system_text = "You are a project management assistant. Provide clear, concise summaries."
        combined = f"System: {system_text}\n\nUser: {prompt}"
        summary = call_google_text_bison(combined, temperature=0.7, max_output_tokens=512)

        return Response({
            'summary': summary,
            'stats': {
                'completed': completed,
                'in_progress': in_progress,
                'todo': todo,
                'total': len(tasks)
            },
            'timestamp': datetime.now().isoformat()
        })
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
def assistant_chat(request):
    """AI assistant chat interface"""
    try:
        message = request.data.get('message', '')
        context = request.data.get('context', {})

        system_prompt = """You are a helpful task management assistant. You help users with:
- Deadline reminders
- Task prioritization advice
- Project timeline forecasting
- Team activity insights
- Motivation and productivity tips

Be friendly, concise, and actionable."""

        user_prompt = f"""User message: {message}

Context:
- User ID: {context.get('userId', 'N/A')}
- Recent tasks: {json.dumps(context.get('tasks', []), indent=2)}

Provide a helpful response."""

        if not GOOGLE_API_KEY:
            return Response({'error': 'GOOGLE_API_KEY not configured'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        combined = f"System: {system_prompt}\n\nUser: {user_prompt}"
        text = call_google_text_bison(combined, temperature=0.7, max_output_tokens=512)
        reply_text = text

        return Response({
            'response': reply_text,
            'timestamp': datetime.now().isoformat()
        })
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
def smart_schedule(request):
    """AI-powered smart scheduling"""
    try:
        tasks = request.data.get('tasks', [])
        start_date = request.data.get('startDate')
        end_date = request.data.get('endDate')

        if not tasks:
            return Response({'error': 'No tasks provided'}, status=status.HTTP_400_BAD_REQUEST)

        prompt = f"""Create an optimal schedule for these tasks:

Tasks:
{json.dumps(tasks, indent=2)}

Available time: {start_date} to {end_date}

Consider:
- Task priorities
- Estimated hours
- Dependencies
- Deadlines

Return a JSON array with taskId, startTime, endTime, and suggestedDuration for each task."""

        if not GOOGLE_API_KEY:
            return Response({'error': 'GOOGLE_API_KEY not configured'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        system_text = "You are a scheduling expert. Return only valid JSON."
        combined = f"System: {system_text}\n\nUser: {prompt}"
        text = call_google_text_bison(combined, temperature=0.3, max_output_tokens=1024)
        schedule = json.loads(text)

        return Response({
            'schedule': schedule,
            'timestamp': datetime.now().isoformat()
        })
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
def generate_motivational(request):
    """Generate AI motivational notification"""
    try:
        user = request.data.get('user', {})
        recent_tasks = request.data.get('recentTasks', [])

        completed = sum(1 for t in recent_tasks if t.get('status') == 'done')
        
        prompt = f"""Generate a short, motivational message for a user:

Username: {user.get('username', 'User')}
Points: {user.get('points', 0)}
Level: {user.get('level', 1)}
Recent completed tasks: {completed}

Create a 1-2 sentence motivational message. Be encouraging and positive."""

        if not GOOGLE_API_KEY:
            return Response({'error': 'GOOGLE_API_KEY not configured'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        system_text = "You are a motivational coach. Be positive and encouraging."
        combined = f"System: {system_text}\n\nUser: {prompt}"
        message = call_google_text_bison(combined, temperature=0.8, max_output_tokens=256)

        return Response({
            'title': 'Keep Going! 🚀',
            'message': message,
            'timestamp': datetime.now().isoformat()
        })
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

