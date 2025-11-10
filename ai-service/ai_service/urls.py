from django.contrib import admin
from django.urls import path, include
from django.http import HttpResponse


def root_index(request):
    return HttpResponse(
        "<h2>AI Service</h2><p>This service exposes AI endpoints under <code>/api/</code>. See <a href='/api/'>/api/</a></p>",
        content_type="text/html",
    )


urlpatterns = [
    path('', root_index),
    path('admin/', admin.site.urls),
    path('api/', include('ai_api.urls')),
]

