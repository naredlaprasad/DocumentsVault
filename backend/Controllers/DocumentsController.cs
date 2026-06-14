using System.Security.Claims;
using DocVault.Api.Data;
using DocVault.Api.DTOs;
using DocVault.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DocVault.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class DocumentsController : ControllerBase
{
    private const int FreeTierLimit = 10; // free users may store up to 10 documents
    private readonly AppDbContext _db;

    public DocumentsController(AppDbContext db) => _db = db;

    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private static DocumentDto ToDto(Document d)
    {
        var days = (int)Math.Ceiling((d.ExpiryDate.Date - DateTime.UtcNow.Date).TotalDays);
        var status = days < 0 ? "Expired" : days <= 30 ? "Soon" : "Ok";
        return new DocumentDto(d.Id, d.Name, d.Category, d.Number, d.ExpiryDate, d.Notes, days, status);
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<DocumentDto>>> GetAll()
    {
        var docs = await _db.Documents
            .Where(d => d.UserId == CurrentUserId)
            .OrderBy(d => d.ExpiryDate)
            .ToListAsync();
        return docs.Select(ToDto).ToList();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<DocumentDto>> GetOne(int id)
    {
        var doc = await _db.Documents
            .FirstOrDefaultAsync(d => d.Id == id && d.UserId == CurrentUserId);
        return doc is null ? NotFound() : ToDto(doc);
    }

    [HttpPost]
    public async Task<ActionResult<DocumentDto>> Create(DocumentCreateDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            return BadRequest("Name is required.");

        var user = await _db.Users.FindAsync(CurrentUserId);
        if (user is null) return Unauthorized();

        var count = await _db.Documents.CountAsync(d => d.UserId == CurrentUserId);
        if (!user.IsPremium && count >= FreeTierLimit)
            return StatusCode(402, // Payment Required
                $"Free plan is limited to {FreeTierLimit} documents. Upgrade to add more.");

        var doc = new Document
        {
            Name = dto.Name.Trim(),
            Category = string.IsNullOrWhiteSpace(dto.Category) ? "Other" : dto.Category.Trim(),
            Number = dto.Number?.Trim(),
            ExpiryDate = dto.ExpiryDate,
            Notes = dto.Notes?.Trim(),
            UserId = CurrentUserId
        };
        _db.Documents.Add(doc);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetOne), new { id = doc.Id }, ToDto(doc));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<DocumentDto>> Update(int id, DocumentUpdateDto dto)
    {
        var doc = await _db.Documents
            .FirstOrDefaultAsync(d => d.Id == id && d.UserId == CurrentUserId);
        if (doc is null) return NotFound();

        doc.Name = dto.Name.Trim();
        doc.Category = string.IsNullOrWhiteSpace(dto.Category) ? "Other" : dto.Category.Trim();
        doc.Number = dto.Number?.Trim();
        doc.ExpiryDate = dto.ExpiryDate;
        doc.Notes = dto.Notes?.Trim();
        await _db.SaveChangesAsync();
        return ToDto(doc);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var doc = await _db.Documents
            .FirstOrDefaultAsync(d => d.Id == id && d.UserId == CurrentUserId);
        if (doc is null) return NotFound();
        _db.Documents.Remove(doc);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
