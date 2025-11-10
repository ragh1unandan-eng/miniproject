from django.urls import path
from . import views

urlpatterns = [
    path('prioritize', views.prioritize_tasks, name='prioritize'),
    path('summarize', views.summarize_project, name='summarize'),
    path('assistant/chat', views.assistant_chat, name='assistant_chat'),
    path('schedule', views.smart_schedule, name='schedule'),
    path('notifications/motivational', views.generate_motivational, name='motivational'),
]

