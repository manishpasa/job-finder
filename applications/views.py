from django.db.models import Count, Q
from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from django.utils import timezone
from jobs.models import Job
from jobs.serializers import JobSerializer
import re

from cv_builder.models import Skill
from matching.views import JobRecommendationsAPIView

from .models import Application
from .serializers import (
    ApplicationSerializer,
    ApplicationStatusSerializer,
    ApplicantDetailsSerializer,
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


        if job.deadline and job.deadline < timezone.localdate():
            raise ValidationError("The application deadline for this job has passed.")
        serializer.save(seeker=self.request.user)


class MyApplicationsAPIView(generics.ListAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated, IsJobSeeker]

    def get_queryset(self):
        return Application.objects.filter(
            seeker=self.request.user
        ).select_related("job", "seeker")



class ApplicantMatchingMixin:

    def calculate_applicant_match(self, application):
        job = application.job
        candidate = application.seeker

        matcher = JobRecommendationsAPIView()

        # Structured job skills.
        structured_skills = list(
            job.skills.filter(is_required=True)
            .select_related("skill")
            .values_list("skill__name", flat=True)
        )

        # Legacy text-based job skills.
        legacy_skills = [
            skill.strip()
            for skill in re.split(
                r"[,;\n|]+",
                job.required_skills or ""
            )
            if skill.strip()
        ]

        required_map = {
            skill.casefold(): skill
            for skill in structured_skills + legacy_skills
        }

        required_skills = list(required_map.values())

        # Candidate skills.
        candidate_skills = Skill.objects.filter(
            cv_profile__user=candidate
        )

        candidate_skill_map = {
            skill.name.strip().casefold(): skill.name.strip()
            for skill in candidate_skills
            if skill.name.strip()
        }

        matched_skills = [
            required_map[name]
            for name in required_map
            if name in candidate_skill_map
        ]

        missing_skills = [
            required_map[name]
            for name in required_map
            if name not in candidate_skill_map
        ]

        # Skills: 50%.
        if required_map:
            skill_percentage = (
                len(matched_skills) / len(required_map)
            ) * 100
        else:
            skill_percentage = 100.0

        skill_percentage = round(skill_percentage, 2)

        # Experience: 30%.
        candidate_experience = matcher.calculate_experience(candidate)
        required_experience = job.min_experience_years

        if required_experience == 0:
            experience_percentage = 100.0
        else:
            experience_percentage = min(
                candidate_experience / required_experience * 100,
                100.0
            )

        experience_percentage = round(experience_percentage, 2)

        # CV and job similarity: 20%.
        candidate_text = matcher.get_candidate_text(candidate)

        job_text = " ".join([
            job.title,
            job.description,
            job.required_skills or "",
            job.category,
            job.location,
            job.employment_type,
            " ".join(required_skills),
        ])

        tfidf_percentage = matcher.calculate_tfidf_similarity(
            candidate_text,
            job_text
        )

        # Final weighted score.
        match_percentage = round(
            skill_percentage * 0.50
            + experience_percentage * 0.30
            + tfidf_percentage * 0.20,
            2
        )

        applicant_data = dict(
            ApplicationSerializer(application).data
        )

        applicant_data.update({
            "match_percentage": match_percentage,
            "skill_match_percentage": skill_percentage,
            "experience_match_percentage": experience_percentage,
            "tfidf_similarity_percentage": tfidf_percentage,
            "candidate_experience_years": candidate_experience,
            "matched_skills": matched_skills,
            "missing_skills": missing_skills,
        })

        return applicant_data

    def get_matched_applicants(self, applications):
        results = [
            self.calculate_applicant_match(application)
            for application in applications
        ]

        return sorted(
            results,
            key=lambda item: item["match_percentage"],
            reverse=True
        )


class JobApplicantsAPIView(
    ApplicantMatchingMixin,
    generics.ListAPIView
):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated, IsJobProvider]

    def get_queryset(self):
        return Application.objects.filter(
            job_id=self.kwargs["job_id"],
            job__provider=self.request.user
        ).select_related(
            "job",
            "seeker"
        )

    def list(self, request, *args, **kwargs):
        applications = self.get_queryset()

        return Response(
            self.get_matched_applicants(applications)
        )


class ProviderAllApplicantsAPIView(
    ApplicantMatchingMixin,
    generics.ListAPIView
):
    serializer_class = ApplicationSerializer
    permission_classes = [IsAuthenticated, IsJobProvider]

    def get_queryset(self):
        return Application.objects.filter(
            job__provider=self.request.user
        ).select_related(
            "job",
            "seeker"
        )

    def list(self, request, *args, **kwargs):
        applications = self.get_queryset()

        return Response(
            self.get_matched_applicants(applications)
        )


class ApplicantDetailsAPIView(generics.RetrieveAPIView):
    serializer_class = ApplicantDetailsSerializer
    permission_classes = [IsAuthenticated, IsJobProvider]

    def get_queryset(self):
        return Application.objects.filter(
            job__provider=self.request.user
        ).select_related(
            "job",
            "seeker",
            "seeker__seeker_profile",
            "seeker__cv_profile",
        ).prefetch_related(
            "seeker__cv_profile__education",
            "seeker__cv_profile__work_experiences",
            "seeker__cv_profile__skills",
            "seeker__cv_profile__certifications",
        )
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
