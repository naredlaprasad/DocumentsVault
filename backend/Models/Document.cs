namespace DocVault.Api.Models;

public class Document
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;       // e.g. "Passport"
    public string Category { get; set; } = string.Empty;   // Passport, Visa, License, Insurance, Warranty, Other
    public string? Number { get; set; }                    // optional reference/ID number
    public DateTime ExpiryDate { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public int UserId { get; set; }
    public User? User { get; set; }
}
