using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using ReactWeaver.Server.Modules.Users;
//#if (!empty)
using ReactWeaver.Server.Modules.WeatherForecasts;
//#endif

namespace ReactWeaver.Server.Database;

public sealed class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : IdentityDbContext<User>(options)
{
    //#if (!empty)
    public DbSet<WeatherForecast> WeatherForecasts { get; set; }

    //#endif
    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.HasDefaultSchema(Schemas.Application);

        builder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);
    }
}
