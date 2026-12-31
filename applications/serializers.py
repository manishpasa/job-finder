
from datetime import date

from rest_framework import serializers

from .models import Application
from accounts.models import JobSeekerProfile
from cv_builder.models import (
    CVProfile,
    Education,
    WorkExperience,
    Skill,
    Certification,
)


class ApplicationSerializer(serializers.ModelSerializer):

    job_title = serializers.CharField(
        source="job.title",
        read_only=True
    )

    company_name = serializers.CharField(
        source="job.company_name",
        read_only=True
    )

    seeker_username = serializers.CharField(
        source="seeker.username",
        read_only=True
    )

    applicant_name = serializers.SerializerMethodField()
    applicant_age = serializers.SerializerMethodField()
    experience_years = serializers.SerializerMethodField()

    class Meta:
        model = Application
        fields = [
            "id",
            "job",
            "job_title",
            "company_name",
            "seeker",
            "seeker_username",
            "applicant_name",
            "applicant_age",
            "experience_years",
            "cover_letter",
            "status",
            "applied_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "seeker",
            "status",
            "applied_at",
            "updated_at",
        ]

    def get_applicant_name(self, obj):
        profile = getattr(obj.seeker, "seeker_profile", None)

        if profile and profile.full_name:
            return profile.full_name

        return obj.seeker.username

    def get_applicant_age(self, obj):
        profile = getattr(obj.seeker, "seeker_profile", None)

        if not profile or not profile.date_of_birth:
            return None

        today = date.today()
        dob = profile.date_of_birth

        return (
            today.year - dob.year
            - ((today.month, today.day) < (dob.month, dob.day))
        )

    def get_experience_years(self, obj):
        profile = getattr(obj.seeker, "seeker_profile", None)

        if not profile:
            return None

        return profile.total_experience_years


class ApplicationStatusSerializer(serializers.ModelSerializer):

    class Meta:
        model = Application
        fields = ["status"]


class ApplicantDetailsSerializer(serializers.ModelSerializer):

    applicant_name = serializers.SerializerMethodField()
    applicant_age = serializers.SerializerMethodField()
    applicant_email = serializers.EmailField(
        source="seeker.email",
        read_only=True
    )
    applicant_username = serializers.CharField(
        source="seeker.username",
        read_only=True
    )

    personal_info = serializers.SerializerMethodField()
    cv_profile = serializers.SerializerMethodField()
    education = serializers.SerializerMethodField()
    experience = serializers.SerializerMethodField()
    skills = serializers.SerializerMethodField()
    certifications = serializers.SerializerMethodField()

    job_title = serializers.CharField(
        source="job.title",
        read_only=True
    )
    company_name = serializers.CharField(
        source="job.company_name",
        read_only=True
    )

    class Meta:
        model = Application
        fields = [
            "id",
            "job",
            "job_title",
            "company_name",
            "applicant_name",
            "applicant_username",
            "applicant_email",
            "applicant_age",
            "personal_info",
            "cv_profile",
            "education",
            "experience",
            "skills",
            "certifications",
            "cover_letter",
            "status",
            "applied_at",
        ]

    def get_applicant_name(self, obj):
        profile = getattr(obj.seeker, "seeker_profile", None)

        if profile and profile.full_name:
            return profile.full_name

        return obj.seeker.username

    def get_applicant_age(self, obj):
        profile = getattr(obj.seeker, "seeker_profile", None)

        if not profile or not profile.date_of_birth:
            return None

        today = date.today()
        dob = profile.date_of_birth

        return (
            today.year - dob.year
            - ((today.month, today.day) < (dob.month, dob.day))
        )

    def get_personal_info(self, obj):
        profile = getattr(obj.seeker, "seeker_profile", None)

        if not profile:
            return None

        return {
            "full_name": profile.full_name,
            "phone": profile.phone,
            "address": profile.address,
            "headline": profile.headline,
            "career_objective": profile.career_objective,
            "total_experience_years": profile.total_experience_years,
            "gender": profile.gender,
            "marital_status": profile.marital_status,
            "district": profile.district,
            "municipality": profile.municipality,
            "city_tole": profile.city_tole,
            "is_fresher": profile.is_fresher,
        }

    def get_cv_profile(self, obj):
        profile = getattr(obj.seeker, "cv_profile", None)

        if not profile:
            return None

        return {
            "full_name": profile.full_name,
            "email": profile.email,
            "phone": profile.phone,
            "address": profile.address,
            "professional_title": profile.professional_title,
            "career_objective": profile.career_objective,
        }

    def get_education(self, obj):
        profile = getattr(obj.seeker, "cv_profile", None)

        if not profile:
            return []

        return [
            {
                "id": item.id,
                "institution": item.institution,
                "degree": item.degree,
                "field_of_study": item.field_of_study,
                "start_year": item.start_year,
                "end_year": item.end_year,
                "grade": item.grade,
                "description": item.description,
            }
            for item in profile.education.all()
        ]

    def get_experience(self, obj):
        profile = getattr(obj.seeker, "cv_profile", None)

        if not profile:
            return []

        return [
            {
                "id": item.id,
                "job_title": item.job_title,
                "company": item.company,
                "employment_type": item.employment_type,
                "location": item.location,
                "start_date": item.start_date,
                "end_date": item.end_date,
                "is_current": item.is_current,
                "description": item.description,
            }
            for item in profile.work_experiences.all()
        ]

    def get_skills(self, obj):
        profile = getattr(obj.seeker, "cv_profile", None)

        if not profile:
            return []

        return [
            {
                "id": item.id,
                "name": item.name,
                "category": (
                    item.catalogue_skill.category
                    if item.catalogue_skill else ""
                ),
            }
            for item in profile.skills.select_related(
                "catalogue_skill"
            ).all()
        ]

    def get_certifications(self, obj):
        profile = getattr(obj.seeker, "cv_profile", None)

        if not profile:
            return []

        return [
            {
                "id": item.id,
                "name": item.name,
                "issuing_organization": item.issuing_organization,
                "issue_date": item.issue_date,
                "expiry_date": item.expiry_date,
                "credential_id": item.credential_id,
                "credential_url": item.credential_url,
            }
            for item in profile.certifications.all()
        ]
