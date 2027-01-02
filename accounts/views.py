
from django.contrib.auth import get_user_model
from rest_framework import generics
from rest_framework.authtoken.models import Token
from rest_framework.authtoken.views import ObtainAuthToken
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import JobSeekerProfile, JobProviderProfile
from .permissions import IsJobSeeker, IsJobProvider
from .serializers import (
    CompleteRegistrationSerializer,
    JobSeekerProfileSerializer,
    JobProviderProfileSerializer,
)
import logging

from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core.mail import send_mail
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.contrib.auth.tokens import default_token_generator

from rest_framework import serializers, status
User = get_user_model()


class RegisterAPIView(generics.CreateAPIView):
    serializer_class = CompleteRegistrationSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.save()

        return Response(
            {
                "message": "Registration completed successfully. Please log in.",
                "user_id": user.id,
                "username": user.username,
                "email": user.email,
                "role": user.role,
            },
            status=201,
        )

class LoginAPIView(ObtainAuthToken):
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = self.serializer_class(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data["user"]
        token, _ = Token.objects.get_or_create(user=user)

        return Response({
            "token": token.key,
            "user_id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role,
        })


class CurrentUserAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        return Response({
            "user_id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role,
        })


class JobSeekerProfileAPIView(generics.RetrieveUpdateAPIView):
    serializer_class = JobSeekerProfileSerializer
    permission_classes = [IsAuthenticated, IsJobSeeker]

    def get_object(self):
        profile, _ = JobSeekerProfile.objects.get_or_create(
            user=self.request.user
        )
        return profile


class JobProviderProfileAPIView(generics.RetrieveUpdateAPIView):
    serializer_class = JobProviderProfileSerializer
    permission_classes = [IsAuthenticated, IsJobProvider]

    def get_object(self):
        profile, _ = JobProviderProfile.objects.get_or_create(
            user=self.request.user,
            defaults={"company_name": ""},
        )
        return profile
# =========================================
# PASSWORD RESET
# =========================================

logger = logging.getLogger(__name__)


class PasswordResetRequestAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email", "").strip()

        email_field = serializers.EmailField()
        email = email_field.run_validation(email)

        user = User.objects.filter(
            email__iexact=email,
            is_active=True
        ).first()

        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)

            reset_link = (
                f"{settings.FRONTEND_URL}/reset-password.html"
                f"?uid={uid}&token={token}"
            )

            try:
                send_mail(
                    subject="Reset Your Nepal Job Finder Password",
                    message=(
                        f"Hello {user.username},\n\n"
                        "We received a request to reset your password.\n\n"
                        f"Use the following link to reset it:\n{reset_link}\n\n"
                        "This link expires in 30 minutes and can only "
                        "be used once.\n\n"
                        "If you did not request this, ignore this email."
                    ),
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[user.email],
                    fail_silently=False,
                )

            except Exception:
                logger.exception("Password reset email could not be sent.")

        return Response({
            "message": (
                "If an account with that email exists, "
                "a password reset link has been sent."
            )
        }, status=status.HTTP_200_OK)


class PasswordResetConfirmAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        uid = request.data.get("uid")
        token = request.data.get("token")
        password = request.data.get("password")
        confirm_password = request.data.get("confirm_password")

        if not all([uid, token, password, confirm_password]):
            return Response(
                {"error": "All fields are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if password != confirm_password:
            return Response(
                {"error": "Passwords do not match."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(
                pk=user_id,
                is_active=True
            )
        except (ValueError, TypeError, OverflowError, User.DoesNotExist):
            return Response(
                {"error": "Invalid or expired reset link."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not default_token_generator.check_token(user, token):
            return Response(
                {"error": "Invalid or expired reset link."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            validate_password(password, user=user)
        except Exception as error:
            return Response(
                {"error": list(error.messages)},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.set_password(password)
        user.save(update_fields=["password"])

        return Response({
            "message": "Your password has been reset successfully."
        }, status=status.HTTP_200_OK)