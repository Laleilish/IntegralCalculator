from django.urls import path

from . import views

app_name = 'integral_app'

urlpatterns = [
    path('', views.calculate_integral, name='home'),
]
