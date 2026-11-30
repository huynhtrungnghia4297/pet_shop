namespace PawPalace.Api.DTOs.Common;

/// <summary>
/// Standard ASP.NET Core Web API response envelope (camelCase JSON serialization)
/// Matches PawPalace.Frontend/src/types/index.ts -> ApiResponse&lt;T&gt;
/// </summary>
public class ApiResponse<T>
{
    public bool Success { get; set; }
    public T? Data { get; set; }
    public string Message { get; set; } = string.Empty;
    public List<string>? Errors { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;

    public static ApiResponse<T> Ok(T data, string message = "Thành công") => new()
    {
        Success = true,
        Data = data,
        Message = message,
        Timestamp = DateTime.UtcNow
    };

    public static ApiResponse<T> Fail(string message, List<string>? errors = null) => new()
    {
        Success = false,
        Data = default,
        Message = message,
        Errors = errors,
        Timestamp = DateTime.UtcNow
    };
}
