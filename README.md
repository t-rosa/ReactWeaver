# React Weaver

Full-stack starter that ships a production-ready ASP.NET Core API with a modern React front-end, wired together with Identity, EF Core, and a PostgreSQL dev database.

<!--#if (false) -->

## Template Quickstart

1. Install the template from NuGet

```bash
dotnet new install ReactWeaver.Templates
```

Run `dotnet new update` later to get new versions.

2. Scaffold a new project

```bash
dotnet new react-weaver -o MyProject
```

`dotnet new` asks whether to install dependencies (`dotnet restore` + `npm install`). Pass `--allow-scripts yes` to accept without the prompt, or `--no-restore` to skip it.

#### Options

Template options:

| Option          | Description                                                                      | Default |
| --------------- | -------------------------------------------------------------------------------- | ------- |
| `-e`, `--empty` | Excludes the WeatherForecasts sample (API, migration, tests and UI).             | `false` |
| `--no-restore`  | Skips dependency installation (`dotnet restore` + `npm install`) after creation. | `false` |

`dotnet new` options:

| Option                              | Description                                                     | Default        |
| ----------------------------------- | --------------------------------------------------------------- | -------------- |
| `-o`, `--output <output>`           | Folder where the project is created.                            | Current folder |
| `--allow-scripts <No\|Prompt\|Yes>` | Whether the dependency installation runs: ask, always or never. | `Prompt`       |
| `--dry-run`                         | Shows what would be created without writing anything.           | `false`        |
| `--force`                           | Overwrites existing files in the output folder.                 | `false`        |
| `--no-update-check`                 | Skips the check for a newer template version.                   | `false`        |

Example: a project named `AcmeStore`, without the sample, dependencies installed without prompting.

```bash
dotnet new react-weaver -n AcmeStore -o AcmeStore --empty --allow-scripts yes
```

### Maintaining the template

Test local changes by packing and installing the template from the repository:

```bash
dotnet pack .template.config
dotnet new uninstall ReactWeaver.Templates
dotnet new install .template.config/bin/Release/ReactWeaver.Templates.0.0.0-local.nupkg
```

The package contains exactly what git would ship (tracked and untracked files, minus `.gitignore`). Re-run the three commands after each change (`uninstall` reports "not found" the first time). Don't update with `install --force`: reinstalling the same version registers it twice and `dotnet new react-weaver` then fails with "Sequence contains more than one matching element". Avoid `dotnet new install .`: the engine scans `node_modules`, which makes every `dotnet new` very slow.

Sample code is wrapped in `//#if (!empty)` markers, including in generated files (`ApplicationDbContextModelSnapshot.cs`, `src/lib/api/{endpoints,models}/index.ts`). Re-add them after `dotnet ef migrations add` or `npm run openapi`; the Template workflow fails otherwise.

To release, push a tag such as `v1.2.0`: the Publish workflow tests the template, packs it with that version and pushes it to NuGet through Trusted Publishing (repository variable `NUGET_USER` = nuget.org username).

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

```bash
git init
```

2. Launch the database

```bash
docker compose up -d
```

3. Launch the app

```bash
dotnet run --project ReactWeaver.Server
```

4. You can login with email "admin@react-weaver.com" and password "Admin123!"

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

## VS Code

1. Open the root folder and install the recommended extensions when prompted (`.vscode/extensions.json`).
2. Run the task `docker: up` (_Terminal > Run Task_).
3. Press F5 with **Full stack**: it starts the server, Vite in its own terminal and Chrome on `https://localhost:50000`. Stop any Vite already running first. **Full stack (preview)** does the same against a production build.

No Chrome? Point the browser configs at any Chromium browser (Edge, Brave, Chromium…) once in your user settings: `"debug.javascript.defaultRuntimeExecutable": { "pwa-chrome": "<path to the browser executable>" }`. For other browsers (Firefox, Safari), use **Full stack (no browser)**: it opens your default browser when Vite is ready, without client-side breakpoints.

Tasks: `build`, `build: client`, `docker: up`, `openapi`, `ef: add migration`, `test: server`, `test: client`.

In VS Code the server runs without SpaProxy, so the server and Vite restart independently. Visual Studio and `dotnet run` still use SpaProxy (`Properties/launchSettings.json`).

If the browser warns about the certificate, run `dotnet dev-certs https --trust`.

To use the project's TypeScript 7 in the editor, add to your user settings `"js/ts.tsdk.path"`: `ReactWeaver.Client/node_modules/@tsrs/win32-x64` on Windows, `ReactWeaver.Client/node_modules/tsrs/tsdk` on macOS/Linux.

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
