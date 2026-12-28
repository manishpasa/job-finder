from django.db.models import Count, Q
from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from jobs.models import Job
from jobs.serializers import JobSerializer

from .models import Application
from .serializers import (
    ApplicationSerializer,
    ApplicationStatusSerializer,
)
from .permissions import IsJobSeeker, IsJobProvider

class ApplyForJobAPIView(generics.CreateAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated, IsJobSeeker]

    def perform_create(self, serializer):
        job = serializer.validated_data.get("job")

        if Application.objects.filter(
            job=job,
            seeker=self.request.user
        ).exists():
            raise ValidationError("You have already applied for this job.")

        if not job.is_active:
            raise ValidationError("This job is no longer active.")

        serializer.save(seeker=self.request.user)


class MyApplicationsAPIView(generics.ListAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated, IsJobSeeker]

    def get_queryset(self):
        return Application.objects.filter(
            seeker=self.request.user
        ).select_related("job", "seeker")


class JobApplicantsAPIView(generics.ListAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated, IsJobProvider]

    def get_queryset(self):
        job_id = self.kwargs["job_id"]

        return Application.objects.filter(
            job_id=job_id,
            job__provider=self.request.user
        ).select_related("job", "seeker")


class UpdateApplicationStatusAPIView(generics.UpdateAPIView):
    serializer_class = ApplicationStatusSerializer
    permission_classes = [IsAuthenticated, IsJobProvider]
    http_method_names = ["patch", "options", "head"]

    def get_queryset(self):
        return Application.objects.filter(
            job__provider=self.request.user
        ).select_related("job", "seeker")
        

class ProviderDashboardAPIView(APIView):
    permission_classes = [IsAuthenticated, IsJobProvider]

    def get(self, request):

        # Only jobs belonging to the logged-in provider.
        jobs = Job.objects.filter(
            provider=request.user
        ).annotate(
            total_applicants=Count("applications"),
            shortlisted_candidates=Count(
                "applications",
                filter=Q(
                    applications__status=Application.Status.SHORTLISTED
                )
            )
        ).order_by("-created_at")

        total_jobs = jobs.count()
        active_jobs = jobs.filter(is_active=True).count()

        # Applications belonging to this provider's jobs.
        applications = Application.objects.filter(
            job__provider=request.user
        ).select_related("job", "seeker")

        application_stats = applications.aggregate(
            total=Count("id"),
            shortlisted=Count(
                "id",
                filter=Q(status=Application.Status.SHORTLISTED)
            )
        )

        # Latest five jobs.
        recent_jobs = []

        for job in jobs[:5]:
            job_data = dict(JobSerializer(job).data)

            job_data["total_applicants"] = job.total_applicants
            job_data["shortlisted_candidates"] = (
                job.shortlisted_candidates
            )

            recent_jobs.append(job_data)

        # Latest five applicants.
        recent_applicants = ApplicationSerializer(
            applications.order_by("-applied_at")[:5],
            many=True
        ).data

        return Response({
            "statistics": {
                "total_jobs": total_jobs,
                "active_jobs": active_jobs,
                "inactive_jobs": total_jobs - active_jobs,
                "total_applicants": application_stats["total"] or 0,
                "shortlisted_candidates": (
                    application_stats["shortlisted"] or 0
                ),
            },
            "recent_jobs": recent_jobs,
            "recent_applicants": recent_applicants,
        })
