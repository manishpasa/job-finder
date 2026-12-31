
from django.urls import path

from .views import (
    ApplyForJobAPIView,
    MyApplicationsAPIView,
    JobApplicantsAPIView,
    ProviderAllApplicantsAPIView,
    ApplicantDetailsAPIView,
    UpdateApplicationStatusAPIView,
    ProviderDashboardAPIView,
)

urlpatterns = [
    path("apply/", ApplyForJobAPIView.as_view(), name="apply"),

    path("my/", MyApplicationsAPIView.as_view(), name="my-applications"),

    path(
        "job/<int:job_id>/",
        JobApplicantsAPIView.as_view(),
        name="job-applicants"
    ),

    path(
        "provider-all/",
        ProviderAllApplicantsAPIView.as_view(),
        name="provider-all-applicants"
    ),

    path(
        "<int:pk>/status/",
        UpdateApplicationStatusAPIView.as_view(),
        name="update-application-status"
    ),

    path(
        "provider-dashboard/",
        ProviderDashboardAPIView.as_view(),
        name="provider-dashboard"
    ),

    path(
        "detail/<int:pk>/",
        ApplicantDetailsAPIView.as_view(),
        name="applicant-details"
    ),
]
