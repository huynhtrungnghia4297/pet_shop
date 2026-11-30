namespace PawPalace.Api.Services;

public sealed class TenantProvider : ITenantProvider
{
    public TenantContext? CurrentTenant { get; private set; }

    public bool HasTenant => CurrentTenant is not null;

    public string GetConnectionString()
    {
        if (CurrentTenant is null || string.IsNullOrWhiteSpace(CurrentTenant.ConnectionString))
        {
            throw new InvalidOperationException(
                "Tenant context has not been resolved for the current request.");
        }

        return CurrentTenant.ConnectionString;
    }

    public void SetTenant(TenantContext tenant)
    {
        CurrentTenant = tenant ?? throw new ArgumentNullException(nameof(tenant));
    }
}
