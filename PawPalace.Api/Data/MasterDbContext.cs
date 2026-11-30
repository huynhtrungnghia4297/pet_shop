using Microsoft.EntityFrameworkCore;
using PawPalace.Api.Entities.Master;

namespace PawPalace.Api.Data;

public class MasterDbContext : DbContext
{
    public MasterDbContext(DbContextOptions<MasterDbContext> options)
        : base(options)
    {
    }

    public DbSet<Tenant> Tenants => Set<Tenant>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Tenant>(entity =>
        {
            entity.ToTable("Tenants");
            entity.HasKey(t => t.Id);

            entity.Property(t => t.TenantKey)
                .IsRequired()
                .HasMaxLength(100);

            entity.Property(t => t.ShopName)
                .IsRequired()
                .HasMaxLength(200);

            entity.Property(t => t.CustomDomain)
                .HasMaxLength(255);

            entity.Property(t => t.ConnectionString)
                .IsRequired()
                .HasMaxLength(1000);

            entity.Property(t => t.IsActive)
                .HasDefaultValue(true);

            entity.Property(t => t.CreatedAt)
                .HasDefaultValueSql("NOW()");

            entity.HasIndex(t => t.TenantKey)
                .IsUnique();

            entity.HasIndex(t => t.CustomDomain)
                .IsUnique()
                .HasFilter("\"CustomDomain\" IS NOT NULL");
        });
    }
}
