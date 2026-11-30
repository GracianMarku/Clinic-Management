Clinic Management System
A full-stack clinic management application designed to manage daily clinic operations, patient records, 
appointments, and medical history, with AI-powered patient history summaries.

Features
- Patient, appointment, and visit management
- Prescriptions and patient allergies
- Document upload, preview, and download
- User management and role-based access control
- AI-powered patient history summaries
- Dashboard and multilingual support (English and Albanian)

Technologies:
Backend	C#, .NET 8, ASP.NET Core Web API
Frontend	React, TypeScript, Vite, Tailwind CSS, shadcn/ui
Database	SQL Server, Entity Framework Core
Authentication	ASP.NET Core Identity, JWT
Libraries	FluentValidation, AutoMapper, Axios, TanStack Query, i18next
AI	OpenAI API
Infrastructure and Tools	Docker, Microsoft Azure, Swagger, Git, GitHub


Backend Architecture
The backend is designed using a layered architecture to separate responsibilities and improve maintainability.
Controllers → Services → Repositories → Database
- Controller Layer — handles HTTP requests and responses.
- Service Layer — implements business logic and validation.
- Repository Pattern — separates database operations from business logic.
- Unit of Work — coordinates repositories and database changes.
- DTOs and AutoMapper — manage data transfer and object mapping.
- Dependency Injection — manages dependencies between application components.
- FluentValidation and Exception Middleware — provide input validation and centralized error handling.
Authentication & Authorization
The backend uses JWT authentication and role-based authorization with four roles: Admin, Doctor, Receptionist, and Patient. 
Resource-level access checks restrict access to authorized patient records and clinical operations.

AI Integration
The OpenAI API generates summaries from existing patient history, including visits, prescriptions, allergies, 
and appointments, to support doctors in reviewing medical records.

Project Status
This is an ongoing personal and academic software engineering project. Core clinic modules are implemented, backend authorization has been integration-tested 
with synthetic SQL Server data, and frontend role-based permissions and the patient portal are in development.

Docker and Azure are used as part of the project's deployment and infrastructure learning process. 
The application is intended for development and demonstration with synthetic patient data, not production clinical use.
