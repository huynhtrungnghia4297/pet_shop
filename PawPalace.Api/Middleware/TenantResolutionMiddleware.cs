using System.Text.Json;
using PawPalace.Api.DTOs.Common;
using PawPalace.Api.Services;

namespace PawPalace.Api.Middleware;

public sealed class TenantResolutionMiddleware
{
    public const string TenantHeaderName = "X-Tenant-Id";
    public const string DefaultDevTenantKey = "demo-shop";

    private static readonly string[] BypassPrefixes =
    {
        "/swagger",
        "/openapi",
        "/favicon.ico"
    };

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    private readonly RequestDelegate _next;
    private readonly IWebHostEnvironment _environment;
    private readonly IConfiguration _configuration;
    private readonly ILogger<TenantResolutionMiddleware> _logger;

    public TenantResolutionMiddleware(
        RequestDelegate next,
        IWebHostEnvironment environment,
        IConfiguration configuration,
        ILogger<TenantResolutionMiddleware> logger)
    {
        _next = next;
        _environment = environment;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task InvokeAsync(
        HttpContext context,
        ITenantResolverService tenantResolver,
        ITenantProvider tenantProvider)
    {
        var path = context.Request.Path.Value ?? string.Empty;
        if (BypassPrefixes.Any(p => path.StartsWith(p, StringComparison.OrdinalIgnoreCase)) ||
            HttpMethods.IsOptions(context.Request.Method))
        {
            await _next(context);
            return;
        }

        string? tenantKey = null;
        if (context.Request.Headers.TryGetValue(TenantHeaderName, out var headerValues))
        {
            tenantKey = headerValues.FirstOrDefault()?.Trim();
        }

        if (string.IsNullOrWhiteSpace(tenantKey))
        {
            if (_environment.IsDevelopment())
            {
                tenantKey = _configuration["MultiTenancy:DefaultTenantKey"] ?? DefaultDevTenantKey;
            }
            else
            {
                await WriteErrorAsync(
                    context,
                    StatusCodes.Status400BadRequest,
                    $"Thiếu header bắt buộc '{TenantHeaderName}'.");
                return;
            }
        }

        var tenant = await tenantResolver.ResolveByKeyAsync(tenantKey, context.RequestAborted);
        if (tenant is null)
        {
            _logger.LogWarning("Tenant '{TenantKey}' không tồn tại.", tenantKey);
            await WriteErrorAsync(
                context,
                StatusCodes.Status404NotFound,
                $"Không tìm thấy cửa hàng (tenant) '{tenantKey}'.");
            return;
        }

        if (!tenant.IsActive)
        {
            _logger.LogWarning("Tenant '{TenantKey}' hiện đang bị vô hiệu hóa.", tenantKey);
            await WriteErrorAsync(
                context,
                StatusCodes.Status403Forbidden,
                $"Cửa hàng '{tenant.ShopName}' hiện đang tạm ngưng hoạt động.");
            return;
        }

        tenantProvider.SetTenant(tenant);
        context.Response.Headers[TenantHeaderName] = tenant.TenantKey;

        await _next(context);
    }

    private static async Task WriteErrorAsync(HttpContext context, int statusCode, string message)
    {
        context.Response.StatusCode = statusCode;
        context.Response.ContentType = "application/json; charset=utf-8";
        var payload = ApiResponse<object?>.Fail(message);
        await context.Response.WriteAsync(JsonSerializer.Serialize(payload, JsonOptions));
    }
}
