# React Weaver

Full-stack starter that ships a production-ready ASP.NET Core API with a modern React front-end, wired together with Identity, EF Core, and a PostgreSQL dev database.

<!--#if (false) -->
## Template Quickstart

1. Clone the repo

```bash
git clone https://github.com/t-rosa/ReactWeaver.git
```

2. Install the template

```bash
cd ReactWeaver
```

```bash
dotnet new install .
```

3. Scaffold a new project

```bash
dotnet new react-weaver -o MyProject
```

NuGet and npm packages are restored automatically (npm asks for confirmation, or pass `--allow-scripts yes`). Use `--no-restore` to opt out.

Use `--empty` to scaffold without the WeatherForecasts sample.

### Maintaining the template

Sample code is wrapped in `//#if (!empty)` markers, including in generated files (`ApplicationDbContextModelSnapshot.cs`, `src/lib/api/{endpoints,models}/index.ts`). Re-add them after `dotnet ef migrations add` or `npm run openapi`; the Template workflow fails otherwise.

<!--#endif -->
## Prerequisites

- [Git](https://git-scm.com/)
- [Docker](https://www.docker.com/)
- [Node.js](https://nodejs.org)
- [.NET](https://dotnet.microsoft.com/en-us/download)
  - Tools .NET
    - [Entity Framework Core](https://learn.microsoft.com/en-us/ef/core/cli/dotnet)

### Recommended

- [GitHub CLI](https://cli.github.com/)
- [pgAdmin](https://www.pgadmin.org/)

## Getting started

1. Initialize git

<!--#if (false) -->
```bash
rm -rf .git
```

<!--#endif -->
```bash
git init
```

2. Launch the database

```bash
docker compose up -d
```

3. Build the app

```bash
dotnet publish ReactWeaver.Server -o ReactWeaver.Server/bin/Production
```

4. Launch the app

```bash
dotnet run --project ReactWeaver.Server
```

5. You can login with email "admin@react-weaver.com" and password "Admin123!"

- Enable SMTP (Gmail)

```bash
dotnet user-secrets set "SmtpOptions:Username" "value" --project ReactWeaver.Server
```

```bash
dotnet user-secrets set "SmtpOptions:Password" "value" --project ReactWeaver.Server
```

- Enable File Storage

Find node ID.

```bash
docker exec -it react-weaver.garage ./garage status
```

Assign capacity.

```bash
docker exec -it react-weaver.garage ./garage layout assign node_id -z z1 -c 1G
```

Apply layout.

```bash
docker exec -it react-weaver.garage ./garage layout apply --version 1
```

Import the S3 key already configured in appsettings.Development.json.

```bash
docker exec -it react-weaver.garage ./garage key import --yes -n react-weaver GKc7fd0de26f45b2fcc2f8a1d1 4928390da1c52eec7749f78bec875ec29455e71892fae2dda14830ad6b47e327
```

Create a new bucket

```bash
docker exec -it react-weaver.garage ./garage bucket create uploads
```

Add permissions to the bucket.

```bash
docker exec -it react-weaver.garage ./garage bucket allow uploads --key react-weaver --read --write --owner
```

- Execute automated tests:

Run the server end-to-end commands from the root, `ReactWeaver` directory.

```bash
dotnet test ReactWeaver.Tests
```

Run the client and end-to-end commands from the `ReactWeaver.Client` directory.

```bash
cd ReactWeaver.Client
npm run test
npx playwright test
```

## Debug

- VSCode

```json
// .vscode/launch.json
{
  "configurations": [
    {
      "name": "Server",
      "type": "dotnet",
      "request": "launch",
      "projectPath": "${workspaceFolder}/ReactWeaver.Server/ReactWeaver.Server.csproj"
    },
    {
      "name": "Dev Preview",
      "runtimeArgs": ["run-script", "preview"],
      "runtimeExecutable": "npm",
      "skipFiles": ["<node_internals>/**"],
      "type": "node",
      "request": "launch",
      "cwd": "${workspaceFolder}/ReactWeaver.Client"
    },
    {
      "name": "Dev Client",
      "runtimeArgs": ["run-script", "dev"],
      "runtimeExecutable": "npm",
      "skipFiles": ["<node_internals>/**"],
      "type": "node",
      "request": "launch",
      "cwd": "${workspaceFolder}/ReactWeaver.Client"
    },
    {
      "name": "Browser",
      "request": "launch",
      "type": "msedge",
      "url": "https://localhost:7000",
      "webRoot": "${workspaceFolder}/ReactWeaver.Client"
    }
  ],
  "compounds": [
    {
      "name": "Debug Preview",
      "configurations": ["Server", "Dev Preview", "Browser"],
      "presentation": {
        "hidden": false,
        "group": "",
        "order": 1
      },
      "stopAll": true
    },
    {
      "name": "Debug Dev",
      "configurations": ["Server", "Dev Client", "Browser"],
      "presentation": {
        "hidden": false,
        "group": "",
        "order": 1
      },
      "stopAll": true
    }
  ]
}
```

## Deployment

```bash
rm -rf ReactWeaver.Server/bin/Publish && dotnet publish ReactWeaver.Server -t:PublishContainer -p ContainerArchiveOutputPath=../server.tar.gz -o ReactWeaver.Server/bin/Publish
```

## Migrations

From ReactWeaver.Server

- Add a new migration

```bash
dotnet ef migrations add MigrationName
```

- Delete the most recent migration that was not applied

```bash
dotnet ef migrations remove
```

- Revert the last migration

```bash
dotnet ef database update PreviousMigrationName
```

```bash
dotnet ef migrations remove
```

## Technologies

### Server

- [ASP NET Core](https://dotnet.microsoft.com/apps/aspnet)
- [EFCore](https://learn.microsoft.com/en-us/ef/core/)
- [Identity](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/identity)
- [FluentValidation](https://fluentvalidation.net/)
- [XUnit](https://xunit.net/)
- [Testcontainers](https://testcontainers.com/)
- [FluentAssertion](https://fluentassertions.com/)
- [Bogus](https://github.com/bchavez/Bogus)

---

### Client

- [Vite](https://vitejs.dev/)
- [React](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Tanstack/Router](https://tanstack.com/router/)
- [Tanstack/Query](https://tanstack.com/query/)
- [Tanstack/Table](https://tanstack.com/table/)
- [ReactHookForm](https://react-hook-form.com/)
- [Orval](https://orval.dev/)
- [Paraglide](https://paraglidejs.com/)
- [Phosphor](https://phosphoricons.com/)
- [Tailwind](https://tailwindcss.com/)
- [Shadcn/ui](https://ui.shadcn.com/)
- [Zod](https://zod.dev/)
- [Oxlint](https://oxc.rs/docs/guide/usage/linter.html)
- [Oxfmt](https://oxc.rs/docs/guide/usage/formatter.html)
- [Vitest](https://vitest.dev/)
- [Playwright](https://playwright.dev/)

### Services

- [Garage](https://garagehq.deuxfleurs.fr/)
