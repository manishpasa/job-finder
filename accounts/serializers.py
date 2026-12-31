
from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import serializers
from cv_builder.serializers import (
    EducationSerializer,
    WorkExperienceSerializer,
    SkillSerializer,
    CertificationSerializer,
)
from .models import JobSeekerProfile, JobProviderProfile

from cv_builder.models import (
    CVProfile,
    Education,
    WorkExperience,
    Skill,
    Certification,
)

User = get_user_model()
# --------------------------------------------------
# PERSON NAME VALIDATION
# Supports Unicode names, including Nepali.
# --------------------------------------------------

def validate_person_name(value):
    import unicodedata

    value = value.strip()

    if not value:
        return value

    allowed_separators = {" ", "-", "'", "’"}

    has_letter = False

    for character in value:
        category = unicodedata.category(character)

        if category.startswith("L"):
            has_letter = True

        elif category.startswith("M"):
            continue

        elif character in allowed_separators:
            continue

        else:
            raise serializers.ValidationError(
                "Names cannot contain numbers or special characters."
            )

    if not has_letter:
        raise serializers.ValidationError(
            "Please enter a valid name."
        )

    return value
class PersonNameValidationMixin:

    def validate_first_name(self, value):
        return validate_person_name(value)

    def validate_middle_name(self, value):
        return validate_person_name(value)

    def validate_last_name(self, value):
        return validate_person_name(value)


# --------------------------------------------------
# EXISTING REGISTRATION SERIALIZER
# Keep this for backward compatibility.
# --------------------------------------------------

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    class Meta:
        model = User
        fields = ["id", "username", "email", "password", "role"]
        read_only_fields = ["id"]

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "This email is already registered."
            )
        return value

    def validate_role(self, value):
        if value not in [
            User.Role.JOB_SEEKER,
            User.Role.JOB_PROVIDER,
        ]:
            raise serializers.ValidationError(
                "You can register only as a Job Seeker or Job Provider."
            )
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


# --------------------------------------------------
# EXISTING PROFILE SERIALIZERS
# --------------------------------------------------

class JobSeekerProfileSerializer(PersonNameValidationMixin, serializers.ModelSerializer):
    class Meta:
        model = JobSeekerProfile
        fields = [
            "full_name",
            "phone",
            "address",
            "headline",
            "career_objective",
            "total_experience_years",
            "first_name",
            "middle_name",
            "last_name",
            "date_of_birth",
            "gender",
            "marital_status",
            "district",
            "municipality",
            "city_tole",
            "is_fresher",
        ]


class JobProviderProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = JobProviderProfile
        fields = [
            "company_name",
            "company_description",
            "website",
            "social_media_link",
            "address",
            "phone",
        ]


# --------------------------------------------------
# COMPLETE REGISTRATION INPUT SERIALIZERS
# --------------------------------------------------

class RegistrationAccountSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(
        write_only=True,
        min_length=8
    )
    role = serializers.ChoiceField(
        choices=[
            User.Role.JOB_SEEKER,
            User.Role.JOB_PROVIDER,
        ]
    )

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "This email is already registered."
            )
        return value


class RegistrationPersonalSerializer(PersonNameValidationMixin, serializers.Serializer):
    first_name = serializers.CharField(max_length=100)
    middle_name = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True
    )
    last_name = serializers.CharField(max_length=100)

    date_of_birth = serializers.DateField()
    gender = serializers.CharField(max_length=20)
    marital_status = serializers.CharField(
        max_length=20,
        required=False,
        allow_blank=True
    )

    phone = serializers.CharField(max_length=20)
    district = serializers.CharField(max_length=100)
    municipality = serializers.CharField(max_length=150)
    city_tole = serializers.CharField(max_length=150)
    is_fresher = serializers.BooleanField(required=False)

class RegistrationCompanySerializer(serializers.Serializer):
    company_name = serializers.CharField(max_length=200)
    email = serializers.EmailField(required=False)
    phone = serializers.CharField(max_length=20)
    address = serializers.CharField(max_length=255)

    website = serializers.URLField(
        required=False,
        allow_blank=True
    )
    social_media_link = serializers.URLField(
        required=False,
        allow_blank=True
    )
    company_description = serializers.CharField(
        required=False,
        allow_blank=True
    )


# --------------------------------------------------
# COMPLETE REGISTRATION SERIALIZER
# --------------------------------------------------

class CompleteRegistrationSerializer(serializers.Serializer):

    account = RegistrationAccountSerializer()
    personal = RegistrationPersonalSerializer(required=False)
    company = RegistrationCompanySerializer(required=False)
    education = EducationSerializer(
        many=True,
        required=False
    )

    experience = WorkExperienceSerializer(
        many=True,
        required=False
    )

    skills = SkillSerializer(
        many=True,
        required=False
    )

    certifications = CertificationSerializer(
        many=True,
        required=False
    )
    def validate(self, data):
        role = data["account"]["role"]

        if role == User.Role.JOB_SEEKER:
            if "personal" not in data:
                raise serializers.ValidationError({
                    "personal": "Personal information is required."
                })

            if "company" in data:
                raise serializers.ValidationError({
                    "company": "Company information is not required for job seekers."
                })

        elif role == User.Role.JOB_PROVIDER:
            if "company" not in data:
                raise serializers.ValidationError({
                    "company": "Company information is required."
                })

            if "personal" in data:
                raise serializers.ValidationError({
                    "personal": "Personal information is not required for job providers."
                })

            if any(data.get(key) for key in [
                "education",
                "experience",
                "skills",
                "certifications",
            ]):
                raise serializers.ValidationError(
                    "CV information is only available for job seekers."
                )

            company_email = data["company"].get("email")
            account_email = data["account"]["email"]

            if company_email and company_email.lower() != account_email.lower():
                raise serializers.ValidationError({
                    "company": {
                        "email": "Company email must match the account email."
                    }
                })

        return data

    @transaction.atomic
    def create(self, validated_data):

        account_data = validated_data.pop("account")

        role = account_data["role"]

        # Create the user with a properly hashed password.
        user = User.objects.create_user(**account_data)

        # ------------------------------------------
        # JOB SEEKER REGISTRATION
        # ------------------------------------------

        if role == User.Role.JOB_SEEKER:

            personal = validated_data["personal"]

            education_data = validated_data.get("education", [])
            experience_data = validated_data.get("experience", [])
            skills_data = validated_data.get("skills", [])
            certifications_data = validated_data.get(
                "certifications", []
            )

            full_name = " ".join(
                part for part in [
                    personal["first_name"],
                    personal.get("middle_name", ""),
                    personal["last_name"],
                ]
                if part
            )

            address = ", ".join([
                personal["city_tole"],
                personal["municipality"],
                personal["district"],
                "Nepal",
            ])

            JobSeekerProfile.objects.create(
                user=user,
                full_name=full_name,
                first_name=personal["first_name"],
                middle_name=personal.get("middle_name", ""),
                last_name=personal["last_name"],
                date_of_birth=personal["date_of_birth"],
                gender=personal["gender"],
                marital_status=personal.get("marital_status", ""),
                phone=personal["phone"],
                district=personal["district"],
                municipality=personal["municipality"],
                city_tole=personal["city_tole"],
                address=address,
                is_fresher=personal.get(
                    "is_fresher",
                    not bool(experience_data)
                ),
            )

            # Create the CV profile for existing CV APIs.
            cv_profile = CVProfile.objects.create(
                user=user,
                full_name=full_name,
                email=user.email,
                phone=personal["phone"],
                address=address,
            )

            # Save education records.
            for item in education_data:
                Education.objects.create(
                    cv_profile=cv_profile,
                    **item
                )

            # Save work experience records.
            for item in experience_data:
                WorkExperience.objects.create(
                    cv_profile=cv_profile,
                    **item
                )

            # Save skills.
            for item in skills_data:
                Skill.objects.create(
                    cv_profile=cv_profile,
                    **item
                )

            # Save certifications.
            for item in certifications_data:
                Certification.objects.create(
                    cv_profile=cv_profile,
                    **item
                )

        # ------------------------------------------
        # JOB PROVIDER REGISTRATION
        # ------------------------------------------

        elif role == User.Role.JOB_PROVIDER:

            company = validated_data["company"].copy()

            # Company email is the account email.
            company.pop("email", None)

            JobProviderProfile.objects.create(
                user=user,
                **company
            )

        return user
