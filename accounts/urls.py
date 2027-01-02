from django.urls import path

from .views import (
    RegisterAPIView,
    LoginAPIView,
    CurrentUserAPIView,
    JobSeekerProfileAPIView,
    JobProviderProfileAPIView,
    PasswordResetRequestAPIView,
    PasswordResetConfirmAPIView,
)

urlpatterns = [
    path("register/", RegisterAPIView.as_view(), name="register"),
    path("login/", LoginAPIView.as_view(), name="login"),
    path("me/", CurrentUserAPIView.as_view(), name="current-user"),

    path(
        "profile/seeker/",
        JobSeekerProfileAPIView.as_view(),
        name="seeker-profile",
    ),
    path(
        "profile/provider/",
        JobProviderProfileAPIView.as_view(),
        name="provider-profile",
    ),

    # Password reset
    path(
        "password-reset/",
        PasswordResetRequestAPIView.as_view(),
        name="password-reset",
    ),
    path(
        "password-reset/confirm/",
        PasswordResetConfirmAPIView.as_view(),
        name="password-reset-confirm",
    ),
]