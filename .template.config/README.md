# React Weaver

Full-stack `dotnet new` template: an ASP.NET Core API with Identity, EF Core and PostgreSQL, and a React + Vite + TypeScript front-end, wired together and ready to run.

## Install

```bash
dotnet new install ReactWeaver.Templates
```

## Create a project

```bash
dotnet new react-weaver -n MyProject
```

`dotnet new` asks whether to install dependencies (`dotnet restore` + `npm install`).

| Option | Description |
| --- | --- |
| `-n`, `--name <name>` | Project name, used for the solution, projects, namespaces, containers and database. |
| `-e`, `--empty` | Excludes the WeatherForecasts sample (API, migration, tests and UI). |
| `--no-restore` | Skips dependency installation. |
| `--allow-scripts yes` | Installs dependencies without asking. |

Requires the .NET 11 SDK, Node.js and Docker. The generated `README.md` explains how to run, debug and deploy the project.

Source, issues and full documentation: https://github.com/t-rosa/ReactWeaver
