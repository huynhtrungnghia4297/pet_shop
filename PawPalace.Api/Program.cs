using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using PawPalace.Api.Data;
using PawPalace.Api.DTOs.Common;
using PawPalace.Api.Middleware;
using PawPalace.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// 1. Memory Cache for Tenant lookup caching
builder.Services.AddMemoryCache();

// 2. Master Database Context (pawpalace_master)
var masterConnectionString = builder.Configuration.GetConnectionString("MasterConnection")
    ?? throw new InvalidOperationException("Thiếu cấu hình ConnectionStrings:MasterConnection.");

builder.Services.AddDbContext<MasterDbContext>(options =>
    options.UseNpgsql(masterConnectionString));

// 3. Multi-Tenant Resolution Services, Business Services & Per-Request ShopDbContext
builder.Services.AddScoped<ITenantProvider, TenantProvider>();
builder.Services.AddScoped<ITenantResolverService, TenantResolverService>();
builder.Services.AddScoped<IPetCrmSyncService, PetCrmSyncService>();
builder.Services.AddSingleton<IJwtTokenService, JwtTokenService>();
builder.Services.AddDbContext<ShopDbContext>();

// 4. JWT Bearer Authentication & AdminWrite Policy
var jwtSecret = builder.Configuration["Jwt:SecretKey"]
    ?? "PawPalace_SuperSecret_JWT_SigningKey_2026_MultiTenant_Min32Chars!";
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "PawPalace.Api";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "PawPalace.Frontend";
var requireAdminAuth = builder.Configuration.GetValue<bool>("Jwt:RequireAdminAuth", defaultValue: true);

builder.Services.AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
            ClockSkew = TimeSpan.FromMinutes(1)
        };

        options.Events = new JwtBearerEvents
        {
            OnChallenge = async context =>
            {
                context.HandleResponse();
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                context.Response.ContentType = "application/json; charset=utf-8";
                var payload = ApiResponse<object?>.Fail("Phiên đăng nhập đã hết hạn hoặc chưa đăng nhập. Vui lòng đăng nhập lại.");
                await context.Response.WriteAsJsonAsync(payload, new JsonSerializerOptions
                {
                    PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
                    DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
                });
            },
            OnForbidden = async context =>
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                context.Response.ContentType = "application/json; charset=utf-8";
                var payload = ApiResponse<object?>.Fail("Bạn không có quyền quản trị để thực hiện thao tác này.");
                await context.Response.WriteAsJsonAsync(payload, new JsonSerializerOptions
                {
                    PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
                    DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
                });
            }
        };
    });

builder.Services.AddAuthorizationBuilder()
    .AddPolicy("AdminWrite", policy =>
    {
        if (requireAdminAuth)
        {
            policy.RequireAuthenticatedUser()
                .RequireRole("admin", "SuperAdmin", "ShopAdmin");
        }
        else
        {
            policy.RequireAssertion(_ => true);
        }
    });

// 5. CORS (Cho phép Frontend Next.js http://localhost:3000 + header X-Tenant-Id + Authorization)
var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? ["http://localhost:3000"];

builder.Services.AddCors(options =>
{
    options.AddPolicy("PawPalaceFrontend", policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyMethod()
            .AllowAnyHeader()
            .AllowCredentials()
            .WithExposedHeaders(TenantResolutionMiddleware.TenantHeaderName, "X-Total-Count");
    });
});

// 6. Controllers + Standard camelCase JSON + snake_case Enum Serialization + ApiResponse<T> validation envelope
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
        options.JsonSerializerOptions.DictionaryKeyPolicy = JsonNamingPolicy.CamelCase;
        options.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
        options.JsonSerializerOptions.Converters.Add(
            new JsonStringEnumConverter(JsonNamingPolicy.SnakeCaseLower));
    });

builder.Services.Configure<ApiBehaviorOptions>(options =>
{
    options.InvalidModelStateResponseFactory = context =>
    {
        var errors = context.ModelState.Values
            .SelectMany(v => v.Errors)
            .Select(e => string.IsNullOrWhiteSpace(e.ErrorMessage) ? "Dữ liệu không hợp lệ." : e.ErrorMessage)
            .ToList();

        var response = ApiResponse<object?>.Fail("Dữ liệu đầu vào không hợp lệ.", errors);
        return new BadRequestObjectResult(response);
    };
});

// 7. Swagger / OpenAPI (kèm X-Tenant-Id header & JWT Bearer Authorize button)
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "PawPalace Multi-Tenant API",
        Version = "v1",
        Description = "ASP.NET Core 9 Multi-Tenant Web API (PostgreSQL Database-per-Tenant) đồng bộ với PawPalace.Frontend."
    });
    options.OperationFilter<TenantHeaderOperationFilter>();

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Nhập JWT token nhận được từ POST /api/auth/login (không cần gõ chữ Bearer)."
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

// 8. Auto-migrate Master DB, register default tenant 'demo-shop', migrate & seed Shop DB
await DbInitializer.InitializeAsync(app.Services);

// 9. Global Exception Handler wrapping errors in ApiResponse<T>
app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        var exception = context.Features.Get<IExceptionHandlerFeature>()?.Error;
        context.Response.StatusCode = StatusCodes.Status500InternalServerError;
        context.Response.ContentType = "application/json; charset=utf-8";

        var message = app.Environment.IsDevelopment() && exception is not null
            ? $"Lỗi hệ thống: {exception.Message}"
            : "Đã xảy ra lỗi không mong muốn. Vui lòng thử lại sau.";

        var payload = ApiResponse<object?>.Fail(message);
        await context.Response.WriteAsJsonAsync(payload, new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
        });
    });
});

// 10. Swagger UI
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "PawPalace API v1");
        options.RoutePrefix = "swagger";
    });
}

app.UseCors("PawPalaceFrontend");

// Resolve tenant from X-Tenant-Id before authentication & controllers
app.UseMiddleware<TenantResolutionMiddleware>();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
