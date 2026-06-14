namespace DocVault.Api.DTOs;

// Auth
public record RegisterDto(string Email, string Password);
public record LoginDto(string Email, string Password);
public record AuthResponseDto(string Token, string Email, bool IsPremium);

// Documents
public record DocumentCreateDto(
    string Name,
    string Category,
    string? Number,
    DateTime ExpiryDate,
    string? Notes);

public record DocumentUpdateDto(
    string Name,
    string Category,
    string? Number,
    DateTime ExpiryDate,
    string? Notes);

public record DocumentDto(
    int Id,
    string Name,
    string Category,
    string? Number,
    DateTime ExpiryDate,
    string? Notes,
    int DaysUntilExpiry,
    string Status); // Expired, Soon, Ok
