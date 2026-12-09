# Contributing Guidelines
## Student Management System

Welcome to the Student Management System project! We appreciate your contribution.

This document explains the development workflow, coding standards, Git conventions and pull request process that every contributor must follow.

Our goal is to maintain clean, organized, scalable and maintainable code.

---

## 1. Project Overview

The Student Management System is designed to manage student information and academic activities through three main user roles:

- Admin
- Faculty
- Student

### Technology Stack

**Frontend**
- React.js
- JavaScript
- CSS

**Backend**
- Node.js
- Express.js
- Supabase PostgreSQL
- Supabase Authentication

**DevOps**
- Git and GitHub
- Jenkins
- SonarQube
- Docker
- Docker Hub
- Kubernetes
- AWS EC2
- Prometheus
- Grafana

---

## 2. Repository Structure

The project is organized into separate development areas.

```text
student-management-system/
│
├── frontend/
│
├── backend/
│
├── devops/
│
├── CONTRIBUTING.md
└── README.md
```

Contributors should work only in their assigned areas unless permission is given to modify another module.

---

## 3. Branching Strategy

We follow a feature-branch workflow.

### Main Branches

- `main` – Stable and tested code.
- `develop` – Integrated development code.

### Feature Branches

Every new feature or bug fix must have its own branch.

Naming conventions:

```text
feature/frontend-login
feature/frontend-dashboard
feature/backend-auth
feature/backend-student-registration
feature/backend-course-management

fix/login-validation
fix/api-response
fix/database-connection

docs/update-readme
```

Never directly push changes to the `main` branch.

Do not directly push to `develop` unless the project lead explicitly permits it.

---

## 4. Development Workflow

Follow these steps before starting any task.

### Step 1: Clone the Repository

```bash
git clone <repository-url>
cd student-management-system
```

### Step 2: Get the Latest Changes

```bash
git checkout develop
git pull origin develop
```

### Step 3: Create Your Feature Branch

```bash
git checkout -b feature/your-feature-name
```

### Step 4: Implement Your Feature

- Work only on your assigned task.
- Follow the existing folder structure.
- Write readable and reusable code.
- Test your changes locally.
- Avoid modifying another contributor's work without coordination.

### Step 5: Check Your Changes

```bash
git status
git diff
```

### Step 6: Commit Your Changes

```bash
git add .
git commit -m "feat: add login functionality"
```

### Step 7: Push Your Branch

```bash
git push -u origin feature/your-feature-name
```

### Step 8: Create a Pull Request

- Open GitHub.
- Create a Pull Request from your feature branch into `develop`.
- Add a meaningful title and description.
- Mention the feature implemented.
- Include testing details.
- Request a review from the project lead.

Do not merge your own Pull Request without approval.

---

## 5. Commit Message Convention

Use meaningful and consistent commit messages.

Format:

```text
type: short description
```

Examples:

```text
feat: add student login API
feat: create admin dashboard
fix: resolve login validation issue
fix: correct student registration API
docs: update project documentation
test: add authentication test cases
refactor: improve API structure
chore: update dependencies
```

Commit only related changes together.

Avoid messages such as:

```text
update
changes
final
working
test
```

---

## 6. Frontend Contribution Rules

Frontend contributors must:

- Use reusable React components.
- Follow the agreed UI design and Figma prototype.
- Maintain a consistent naming convention.
- Keep API calls separate from UI components where practical.
- Use environment variables for API URLs.
- Handle loading, success and error states.
- Validate user inputs.
- Avoid hardcoding API responses.
- Test pages and components before raising a PR.

Suggested structure:

```text
frontend/
├── src/
│   ├── components/
│   ├── pages/
│   ├── layouts/
│   ├── services/
│   ├── hooks/
│   ├── context/
│   ├── assets/
│   └── App.jsx
├── public/
├── package.json
└── .env.example
```

---

## 7. Backend Contribution Rules

Backend contributors must:

- Use Node.js and Express.js.
- Follow modular architecture.
- Separate routes, controllers, services and middleware.
- Use Supabase PostgreSQL as the database.
- Validate incoming API requests.
- Follow consistent REST API conventions.
- Implement proper error handling.
- Use authentication and role-based authorization where required.
- Test APIs using Postman.
- Write automated tests for implemented functionality.

Suggested structure:

```text
backend/
├── src/
│   ├── config/
│   ├── routes/
│   ├── controllers/
│   ├── services/
│   ├── middleware/
│   ├── validators/
│   └── server.js
├── tests/
├── .env.example
├── package.json
└── Dockerfile
```

---

## 8. DevOps Contribution Rules

DevOps contributors must:

- Maintain Jenkins pipeline configurations.
- Maintain Dockerfiles and Docker-related configurations.
- Maintain Kubernetes deployment and service YAML files.
- Keep deployment configurations organized.
- Configure monitoring using Prometheus and Grafana.
- Document deployment and infrastructure steps.
- Test changes before merging.

All DevOps configuration files should be maintained inside the `devops/` directory.

Never commit:
- AWS access keys.
- Supabase service-role keys.
- Database passwords.
- Jenkins credentials.
- Private SSH keys.
- `.env` files containing actual secrets.

Use GitHub secrets, Jenkins credentials and appropriate environment variables.

**Security note:** Never expose secrets in commit messages, screenshots, logs or Pull Requests.

---

## 9. Code Quality Standards

Every contributor must follow these rules:

1. Write clean and readable code.
2. Use meaningful names for variables, functions and files.
3. Avoid duplicate code.
4. Do not commit unused files.
5. Remove debugging statements before submitting PRs.
6. Do not commit `node_modules`.
7. Update documentation when functionality changes.
8. Test your implementation before pushing.
9. Do not introduce unnecessary dependencies.
10. Do not overwrite another contributor's code without coordination.

---

## 10. Pull Request Guidelines

Every Pull Request must include:

**Title:** A short description of the change.

**Description:**
- What feature was implemented?
- Why was it implemented?
- Which files or modules were changed?
- How was it tested?

**Example:**

```text
Title: feat: implement student login API

Description:
- Integrated Supabase Authentication.
- Added login endpoint.
- Added input validation.
- Tested API using Postman.

Testing:
- Valid credentials
- Invalid credentials
- Missing input fields
```

### Before merging

- Code must be reviewed.
- No unresolved merge conflicts.
- Relevant tests must pass.
- Required CI checks must pass.
- Project lead approval is required.

---

## 11. Team Collaboration Rules

- Communicate before modifying shared files.
- Inform the team when starting a major feature.
- Do not work directly on another contributor's active branch.
- Pull the latest `develop` changes regularly.
- Report blockers early.
- Keep task status updated.
- Coordinate frontend and backend API contracts before integration.

---

## 12. Important Rules

- Never push directly to `main`.
- Never commit secrets or credentials.
- Never merge unreviewed code.
- Never delete or modify another contributor's work without discussion.
- Always create a feature branch.
- Always test before raising a Pull Request.
- Always keep the project documentation updated.

---

## 13. Contribution Process Summary

```text
Clone Repository
       |
       v
Pull Latest Develop
       |
       v
Create Feature Branch
       |
       v
Implement Feature
       |
       v
Test Changes
       |
       v
Commit and Push
       |
       v
Create Pull Request
       |
       v
Code Review
       |
       v
Approval and CI Checks
       |
       v
Merge into Develop
       |
       v
Stable Release into Main
```

Thank you for contributing to the Student Management System!

Let's build a secure, scalable and maintainable application together.