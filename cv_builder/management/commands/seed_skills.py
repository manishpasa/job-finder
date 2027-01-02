from django.core.management.base import BaseCommand
from cv_builder.models import SkillCatalogue


SKILLS = {
    "Programming": [
        "Python", "Java", "JavaScript", "TypeScript", "PHP",
        "C", "C++", "C#", "Ruby", "Go", "Rust", "Kotlin",
        "Swift", "R", "Dart", "Scala", "Perl", "MATLAB",
        "Objective-C", "Bash", "PowerShell", "Assembly Language",
        "Solidity", "Lua", "Haskell", "Elixir"
    ],

    "Web Development": [
        "HTML", "CSS", "Sass", "LESS", "React", "Angular",
        "Vue.js", "Next.js", "Nuxt.js", "Node.js", "Express.js",
        "Django", "Flask", "FastAPI", "Laravel", "Symfony",
        "ASP.NET", "Ruby on Rails", "Spring Boot", "WordPress",
        "Joomla", "Drupal", "Bootstrap", "Tailwind CSS",
        "Material UI", "jQuery", "REST API", "GraphQL",
        "WebSockets", "Responsive Web Design", "Progressive Web Apps",
        "Web Accessibility", "Web Performance Optimization"
    ],

    "Mobile App Development": [
        "Android Development", "iOS Development",
        "Flutter", "React Native", "Ionic",
        "Xamarin", "Jetpack Compose", "SwiftUI",
        "Mobile UI Design", "Mobile App Testing",
        "App Store Deployment", "Google Play Deployment"
    ],

    "Database": [
        "SQL", "PostgreSQL", "MySQL", "SQLite",
        "MongoDB", "Redis", "Oracle Database",
        "Microsoft SQL Server", "MariaDB", "Firebase",
        "Cassandra", "DynamoDB", "Elasticsearch",
        "Database Design", "Database Administration",
        "Database Optimization", "Data Modeling",
        "Data Warehousing", "ETL"
    ],

    "IT and Networking": [
        "Linux", "Windows Server", "macOS",
        "AWS", "Microsoft Azure", "Google Cloud",
        "Docker", "Kubernetes", "Git", "GitHub",
        "GitLab", "Bitbucket", "CI/CD",
        "Computer Networking", "Network Administration",
        "Cybersecurity", "System Administration",
        "DevOps", "Virtualization", "VMware",
        "Network Security", "Cloud Computing",
        "Technical Support", "IT Troubleshooting",
        "Active Directory", "Server Management",
        "IT Infrastructure", "Computer Hardware",
        "Computer Maintenance", "Operating Systems"
    ],

    "Software Testing": [
        "Manual Testing", "Automation Testing",
        "Selenium", "Cypress", "Playwright",
        "Postman", "JMeter", "Unit Testing",
        "Integration Testing", "System Testing",
        "Regression Testing", "API Testing",
        "Performance Testing", "Load Testing",
        "Quality Assurance", "Test Case Design",
        "Bug Tracking", "Jest", "Pytest"
    ],

    "Data and Analytics": [
        "Data Analysis", "Data Science", "Machine Learning",
        "Artificial Intelligence", "Deep Learning",
        "Natural Language Processing", "Computer Vision",
        "Power BI", "Tableau", "Microsoft Excel",
        "Pandas", "NumPy", "Matplotlib", "Data Visualization",
        "Statistics", "Predictive Analytics",
        "Business Intelligence", "Big Data",
        "Apache Spark", "Hadoop", "Data Mining",
        "Data Cleaning", "Data Interpretation",
        "Statistical Modeling", "SPSS", "Stata"
    ],

    "Design": [
        "UI Design", "UX Design", "Figma",
        "Adobe Photoshop", "Adobe Illustrator",
        "Adobe XD", "Canva", "Graphic Design",
        "Wireframing", "Prototyping", "Typography",
        "Video Editing", "Motion Graphics",
        "Adobe InDesign", "Adobe Premiere Pro",
        "Adobe After Effects", "CorelDRAW",
        "Brand Identity Design", "Logo Design",
        "Visual Design", "Product Design",
        "3D Design", "Animation", "Photography",
        "Photo Editing", "Illustration"
    ],

    "Business and Management": [
        "Business Analysis", "Project Management",
        "Product Management", "Strategic Planning",
        "Business Development", "Operations Management",
        "Team Management", "Agile Methodology", "Scrum",
        "Kanban", "Risk Management", "Change Management",
        "Stakeholder Management", "Process Improvement",
        "Business Strategy", "Decision Making",
        "Resource Planning", "Performance Management",
        "Entrepreneurship", "Business Planning",
        "Quality Management", "Supply Chain Management"
    ],

    "Marketing": [
        "Digital Marketing", "SEO", "SEM",
        "Social Media Marketing", "Content Marketing",
        "Email Marketing", "Google Analytics",
        "Google Ads", "Facebook Ads", "Copywriting",
        "Brand Management", "Market Research",
        "Marketing Strategy", "Influencer Marketing",
        "Affiliate Marketing", "Lead Generation",
        "Marketing Automation", "Public Relations",
        "Campaign Management", "Online Advertising",
        "Search Engine Marketing", "Customer Acquisition"
    ],

    "Finance and Accounting": [
        "Accounting", "Financial Analysis", "Bookkeeping",
        "Taxation", "Auditing", "Financial Reporting",
        "Budgeting", "Payroll Management", "Tally",
        "Financial Planning", "Cost Accounting",
        "Management Accounting", "Tax Preparation",
        "Bank Reconciliation", "Accounts Payable",
        "Accounts Receivable", "Cash Flow Management",
        "Financial Modeling", "Investment Analysis",
        "Risk Analysis", "Microsoft Dynamics",
        "QuickBooks", "SAP Finance"
    ],

    "Administration and Office": [
        "Data Entry", "Office Management",
        "Administrative Support", "Documentation",
        "Record Keeping", "Microsoft Word",
        "Microsoft PowerPoint", "Microsoft Outlook",
        "Microsoft Office", "Google Workspace",
        "Document Management", "Filing",
        "Calendar Management", "Scheduling",
        "Email Management", "Office Coordination",
        "Report Preparation", "Reception",
        "Inventory Management", "Procurement"
    ],

    "Communication and Soft Skills": [
        "Communication", "Public Speaking",
        "Negotiation", "Presentation Skills",
        "Teamwork", "Leadership", "Interpersonal Skills",
        "Conflict Resolution", "Critical Thinking",
        "Problem Solving", "Time Management",
        "Adaptability", "Creativity",
        "Decision Making", "Attention to Detail",
        "Emotional Intelligence", "Active Listening",
        "Collaboration", "Work Ethic",
        "Organization Skills", "Analytical Thinking",
        "Multitasking", "Customer Relationship Management"
    ],

    "Sales and Customer Service": [
        "Sales", "Customer Service", "Retail Sales",
        "B2B Sales", "B2C Sales", "Sales Management",
        "Negotiation Skills", "Lead Qualification",
        "Customer Relationship Management",
        "CRM Software", "Salesforce",
        "HubSpot", "Client Relationship Management",
        "Customer Retention", "Telemarketing",
        "Cold Calling", "Upselling", "Cross-selling",
        "Complaint Handling", "After-Sales Support"
    ],

    "Human Resources": [
        "Human Resource Management", "Recruitment",
        "Talent Acquisition", "Employee Relations",
        "Training and Development", "Performance Appraisal",
        "HR Administration", "HR Planning",
        "Payroll Administration", "Workforce Planning",
        "Interviewing", "Onboarding",
        "Employee Engagement", "Labor Law",
        "Compensation and Benefits", "HR Information Systems"
    ],

    "Hospitality and Tourism": [
        "Hotel Management", "Restaurant Management",
        "Food Preparation", "Housekeeping",
        "Front Desk Operations", "Tour Guiding",
        "Travel Planning", "Food Safety",
        "Event Management", "Food and Beverage Service",
        "Hotel Reservation Management", "Guest Relations",
        "Customer Experience", "Barista Skills",
        "Bartending", "Culinary Arts",
        "Kitchen Management", "Tourism Management",
        "Ticketing", "Travel Agency Operations"
    ],

    "Engineering and Construction": [
        "AutoCAD", "Revit", "Civil Engineering",
        "Structural Engineering", "Electrical Engineering",
        "Mechanical Engineering", "Quantity Surveying",
        "Construction Management", "Land Surveying",
        "SolidWorks", "Building Information Modeling",
        "ETABS", "STAAD.Pro", "SketchUp",
        "Primavera P6", "MS Project",
        "Site Supervision", "Estimation and Costing",
        "Project Scheduling", "Architecture",
        "Interior Design", "HVAC Design",
        "Electrical Installation", "Plumbing"
    ],

    "Education and Training": [
        "Teaching", "Curriculum Development",
        "Lesson Planning", "Classroom Management",
        "Training", "Educational Assessment",
        "Online Teaching", "Academic Writing",
        "Student Counseling", "Tutoring",
        "Early Childhood Education", "Special Education",
        "Educational Technology", "Research",
        "Instructional Design", "Learning Management Systems"
    ],

    "Healthcare": [
        "Patient Care", "First Aid",
        "Medical Records Management", "Nursing",
        "Phlebotomy", "Healthcare Administration",
        "Clinical Documentation", "Medical Laboratory",
        "Medical Imaging", "Pharmacy",
        "Public Health", "Emergency Care",
        "Health Education", "Patient Counseling",
        "Infection Control", "Dental Care",
        "Physiotherapy", "Nutrition and Dietetics"
    ],

    "Agriculture and Environment": [
        "Agriculture", "Agronomy", "Horticulture",
        "Animal Husbandry", "Livestock Management",
        "Poultry Farming", "Aquaculture",
        "Organic Farming", "Agricultural Extension",
        "Soil Science", "Irrigation Management",
        "Forestry", "Environmental Management",
        "Environmental Impact Assessment",
        "Waste Management", "Climate Change Adaptation",
        "Biodiversity Conservation", "Sustainable Agriculture"
    ],

    "Law and Compliance": [
        "Legal Research", "Legal Drafting",
        "Contract Management", "Corporate Law",
        "Employment Law", "Compliance Management",
        "Regulatory Affairs", "Risk and Compliance",
        "Legal Documentation", "Case Management",
        "Dispute Resolution", "Mediation"
    ],

    "Media and Communication": [
        "Content Writing", "Technical Writing",
        "Journalism", "News Reporting",
        "Editing and Proofreading", "Translation",
        "Interpretation", "Script Writing",
        "Creative Writing", "Storytelling",
        "Video Production", "Audio Editing",
        "Podcast Production", "Broadcasting",
        "Social Media Content Creation"
    ],

    "Logistics and Transportation": [
        "Logistics Management", "Supply Chain Management",
        "Warehouse Management", "Fleet Management",
        "Transportation Planning", "Shipping and Receiving",
        "Import and Export", "Customs Documentation",
        "Inventory Control", "Distribution Management",
        "Delivery Coordination", "Route Planning"
    ],

    "Manufacturing and Production": [
        "Production Planning", "Production Management",
        "Quality Control", "Quality Inspection",
        "Lean Manufacturing", "Six Sigma",
        "Industrial Engineering", "Machine Operation",
        "Equipment Maintenance", "Preventive Maintenance",
        "Welding", "Fabrication", "CNC Machining",
        "Assembly Operations", "Workplace Safety"
    ],

    "Security and Safety": [
        "Occupational Health and Safety",
        "Workplace Safety", "Risk Assessment",
        "Fire Safety", "Emergency Response",
        "Security Operations", "Access Control",
        "Safety Inspection", "Disaster Management"
    ],

    "Research and Development": [
        "Scientific Research", "Research Methodology",
        "Data Collection", "Survey Design",
        "Academic Research", "Laboratory Skills",
        "Experimental Design", "Technical Documentation",
        "Report Writing", "Literature Review"
    ],
}


class Command(BaseCommand):
    help = "Populate and update the shared skill catalogue."

    def handle(self, *args, **options):
        created_count = 0
        updated_count = 0

        for category, skill_names in SKILLS.items():
            for name in skill_names:
                normalized_name = name.strip().casefold()

                skill, created = SkillCatalogue.objects.update_or_create(
                    normalized_name=normalized_name,
                    defaults={
                        "name": name.strip(),
                        "category": category,
                    }
                )

                if created:
                    created_count += 1
                else:
                    updated_count += 1

        total_count = SkillCatalogue.objects.count()

        self.stdout.write(
            self.style.SUCCESS(
                "Skill catalogue updated successfully! "
                f"Created: {created_count}, "
                f"Updated: {updated_count}, "
                f"Total skills in database: {total_count}"
            )
        )