using Microsoft.OpenApi.Any;
using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace PawPalace.Api.Middleware;

public sealed class TenantHeaderOperationFilter : IOperationFilter
{
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        operation.Parameters ??= new List<OpenApiParameter>();

        if (operation.Parameters.Any(p =>
                p.In == ParameterLocation.Header &&
                string.Equals(p.Name, TenantResolutionMiddleware.TenantHeaderName, StringComparison.OrdinalIgnoreCase)))
        {
            return;
        }

        operation.Parameters.Add(new OpenApiParameter
        {
            Name = TenantResolutionMiddleware.TenantHeaderName,
            In = ParameterLocation.Header,
            Required = false,
            Description = "Tenant identifier (mặc định fallback về 'demo-shop' ở môi trường Development).",
            Schema = new OpenApiSchema
            {
                Type = "string",
                Default = new OpenApiString(TenantResolutionMiddleware.DefaultDevTenantKey)
            }
        });
    }
}
