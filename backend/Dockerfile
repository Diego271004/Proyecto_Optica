FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ["SIGEO.API/SIGEO.API.csproj", "SIGEO.API/"]
COPY ["SIGEO.Application/SIGEO.Application.csproj", "SIGEO.Application/"]
COPY ["SIGEO.Domain/SIGEO.Domain.csproj", "SIGEO.Domain/"]
COPY ["SIGEO.Infrastructure/SIGEO.Infrastructure.csproj", "SIGEO.Infrastructure/"]
RUN dotnet restore "SIGEO.API/SIGEO.API.csproj"
COPY . .
WORKDIR /src/SIGEO.API
RUN dotnet publish "SIGEO.API.csproj" -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
USER app
ENTRYPOINT ["sh", "-c", "dotnet SIGEO.API.dll --urls http://0.0.0.0:${PORT:-8080}"]
