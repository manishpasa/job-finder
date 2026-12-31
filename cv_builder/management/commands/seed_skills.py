from django.core.management.base import BaseCommand
from cv_builder.models import SkillCatalogue


SKILLS = {
    "Programming": [
        "Python", "Java", "JavaScript", "TypeScript", "PHP",
        "C", "C++", "C#", "Ruby", "Go", "Rust", "Kotlin",
        "Swift", "R", "Dart", "Scala", "Perl"
    ],

    "Web Development": [
        "HTML", "CSS", "React", "Angular", "Vue.js",
        "Next.js", "Node.js", "Express.js", "Django",
        "Flask", "FastAPI", "Laravel", "WordPress",
        "Bootstrap", "Tailwind CSS", "REST API", "GraphQL"
    ],

    "Database": [
        "SQL", "PostgreSQL", "MySQL", "SQLite",
        "MongoDB", "Redis", "Oracle Database",
        "Microsoft SQL Server", "Database Design"
    ],

    "IT and Networking": [
        "Linux", "Windows Server", "AWS", "Microsoft Azure",
        "Google Cloud", "Docker", "Kubernetes", "Git",
        "GitHub", "CI/CD", "Networking", "Cybersecurity",
        "System Administration", "DevOps"
    ],

    "Design": [
        "UI Design", "UX Design", "Figma", "Adobe Photoshop",
        "Adobe Illustrator", "Adobe XD", "Canva",
        "Graphic Design", "Wireframing", "Prototyping",
        "Typography", "Video Editing"
    ],

    "Business and Management": [
        "Business Analysis", "Project Management",
        "Product Management", "Strategic Planning",
        "Business Development", "Operations Management",
        "Team Management", "Agile Methodology", "Scrum"
    ],

    "Marketing": [
        "Digital Marketing", "SEO", "SEM",
        "Social Media Marketing", "Content Marketing",
        "Email Marketing", "Google Analytics",
        "Google Ads", "Facebook Ads", "Copywriting",
        "Brand Management", "Market Research"
    ],

    "Finance and Accounting": [
        "Accounting", "Financial Analysis", "Bookkeeping",
        "Taxation", "Auditing", "Financial Reporting",
        "Budgeting", "Payroll Management",
        "Microsoft Excel", "Tally"
    ],

    "Administration": [
        "Data Entry", "Office Management",
        "Administrative Support", "Documentation",
        "Record Keeping", "Microsoft Word",
        "Microsoft PowerPoint", "Customer Support"
    ],

    "Communication": [
        "Communication", "Public Speaking",
        "Negotiation", "Presentation Skills",
        "Teamwork", "Leadership", "Interpersonal Skills",
        "Conflict Resolution", "Critical Thinking",
        "Problem Solving", "Time Management"
    ],

    "Hospitality and Tourism": [
        "Customer Service", "Hotel Management",
        "Restaurant Management", "Food Preparation",
        "Housekeeping", "Front Desk Operations",
        "Tour Guiding", "Travel Planning",
        "Food Safety", "Event Management"
    ],

    "Engineering and Construction": [
        "AutoCAD", "Revit", "Civil Engineering",
        "Structural Engineering", "Electrical Engineering",
        "Mechanical Engineering", "Quantity Surveying",
        "Construction Management", "Surveying",
        "SolidWorks", "Building Information Modeling"
    ],

    "Education": [
        "Teaching", "Curriculum Development",
        "Lesson Planning", "Classroom Management",
        "Training", "Educational Assessment",
        "Online Teaching", "Academic Writing"
    ],

    "Healthcare": [
        "Patient Care", "First Aid",
        "Medical Records Management", "Nursing",
        "Phlebotomy", "Healthcare Administration",
        "Clinical Documentation"
    ],

    "Data and Analytics": [
        "Data Analysis", "Data Science",
        "Machine Learning", "Artificial Intelligence",
        "Deep Learning", "Power BI", "Tableau",
        "Microsoft Excel", "Pandas", "NumPy",
        "Data Visualization", "Statistics"
    ],
}


class Command(BaseCommand):
    help = "Populate and update the shared skill catalogue."

    def handle(self, *args, **options):
        created_count = 0
        updated_count = 0

        for category, skill_names in SKILLS.items():
            for name in skill_names:
                skill, created = SkillCatalogue.objects.update_or_create(
                    normalized_name=name.strip().casefold(),
                    defaults={
                        "name": name.strip(),
                        "category": category,
                    }
                )

                if created:
                    created_count += 1
                else:
                    updated_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Skill catalogue updated successfully! "
                f"Created: {created_count}, Updated: {updated_count}"
            )
        )