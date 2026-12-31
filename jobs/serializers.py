
from django.db import transaction
from rest_framework import serializers

from .models import Job, JobSkill
from cv_builder.models import SkillCatalogue


class JobSerializer(serializers.ModelSerializer):

    provider_username = serializers.CharField(
        source="provider.username",
        read_only=True
    )

    skill_ids = serializers.PrimaryKeyRelatedField(
        queryset=SkillCatalogue.objects.all(),
        many=True,
        required=False,
        write_only=True
    )

    selected_skills = serializers.SerializerMethodField()

    class Meta:
        model = Job
        fields = [
            "id",
            "provider",
            "provider_username",
            "title",
            "company_name",
            "description",
            "required_skills",
            "skill_ids",
            "selected_skills",
            "category",
            "location",
            "employment_type",
            "salary",
            "deadline",
            "vacancies",
            "min_experience_years",
            "is_active",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "provider",
            "provider_username",
            "company_name",
            "created_at",
            "selected_skills",
        ]

    def get_selected_skills(self, obj):
        return [
            {
                "id": job_skill.skill.id,
                "name": job_skill.skill.name,
                "category": job_skill.skill.category,
                "is_required": job_skill.is_required,
            }
            for job_skill in obj.skills.select_related("skill").all()
        ]

    def validate_vacancies(self, value):
        if value < 1:
            raise serializers.ValidationError(
                "There must be at least one vacancy."
            )
        return value
    def validate_deadline(self, value):
        from django.utils import timezone

        if value and value < timezone.localdate():
            raise serializers.ValidationError(
                "The application deadline cannot be in the past."
            )

        return value
    @transaction.atomic
    def create(self, validated_data):
        skill_ids = validated_data.pop("skill_ids", [])

        job = Job.objects.create(**validated_data)

        JobSkill.objects.bulk_create([
            JobSkill(
                job=job,
                skill=skill,
                is_required=True
            )
            for skill in skill_ids
        ])

        return job

    @transaction.atomic
    def update(self, instance, validated_data):
        skill_ids = validated_data.pop("skill_ids", None)

        for attribute, value in validated_data.items():
            setattr(instance, attribute, value)

        instance.save()

        if skill_ids is not None:
            instance.skills.all().delete()

            JobSkill.objects.bulk_create([
                JobSkill(
                    job=instance,
                    skill=skill,
                    is_required=True
                )
                for skill in skill_ids
            ])

        return instance
