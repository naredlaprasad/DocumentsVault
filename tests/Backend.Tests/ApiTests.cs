using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Xunit;

namespace Backend.Tests;

public class ApiTests : IClassFixture<TestAppFactory>
{
    private readonly TestAppFactory _factory;
    public ApiTests(TestAppFactory factory) => _factory = factory;

    private record AuthResponse(string Token, string Email, bool IsPremium);
    private record DocDto(int Id, string Name, string Category, string? Number,
        DateTime ExpiryDate, string? Notes, int DaysUntilExpiry, string Status);

    private static object NewDoc(string name = "Passport", int daysFromNow = 100) => new
    {
        name,
        category = "Passport",
        number = "X123",
        expiryDate = DateTime.UtcNow.AddDays(daysFromNow),
        notes = (string?)null
    };

    private async Task<HttpClient> AuthedClient(string email)
    {
        var client = _factory.CreateClient();
        var res = await client.PostAsJsonAsync("/api/auth/register",
            new { email, password = "secret123" });
        res.EnsureSuccessStatusCode();
        var auth = await res.Content.ReadFromJsonAsync<AuthResponse>();
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", auth!.Token);
        return client;
    }

    [Fact]
    public async Task Register_ReturnsToken()
    {
        var client = _factory.CreateClient();
        var res = await client.PostAsJsonAsync("/api/auth/register",
            new { email = "a@test.com", password = "secret123" });
        res.EnsureSuccessStatusCode();
        var auth = await res.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.False(string.IsNullOrEmpty(auth!.Token));
    }

    [Fact]
    public async Task Register_DuplicateEmail_Conflicts()
    {
        var client = _factory.CreateClient();
        await client.PostAsJsonAsync("/api/auth/register",
            new { email = "dup@test.com", password = "secret123" });
        var res = await client.PostAsJsonAsync("/api/auth/register",
            new { email = "dup@test.com", password = "secret123" });
        Assert.Equal(HttpStatusCode.Conflict, res.StatusCode);
    }

    [Fact]
    public async Task Login_WrongPassword_Unauthorized()
    {
        var client = _factory.CreateClient();
        await client.PostAsJsonAsync("/api/auth/register",
            new { email = "log@test.com", password = "secret123" });
        var res = await client.PostAsJsonAsync("/api/auth/login",
            new { email = "log@test.com", password = "wrongpass" });
        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
    }

    [Fact]
    public async Task Documents_RequireAuth()
    {
        var client = _factory.CreateClient();
        var res = await client.GetAsync("/api/documents");
        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
    }

    [Fact]
    public async Task CreateAndList_Works()
    {
        var client = await AuthedClient("crud@test.com");
        var create = await client.PostAsJsonAsync("/api/documents", NewDoc());
        create.EnsureSuccessStatusCode();

        var list = await client.GetFromJsonAsync<List<DocDto>>("/api/documents");
        Assert.Single(list!);
        Assert.Equal("Passport", list![0].Name);
        Assert.Equal("Ok", list[0].Status);
    }

    [Fact]
    public async Task ExpiredDocument_HasExpiredStatus()
    {
        var client = await AuthedClient("exp@test.com");
        await client.PostAsJsonAsync("/api/documents", NewDoc("Old visa", -5));
        var list = await client.GetFromJsonAsync<List<DocDto>>("/api/documents");
        Assert.Equal("Expired", list![0].Status);
    }

    [Fact]
    public async Task SoonDocument_HasSoonStatus()
    {
        var client = await AuthedClient("soon@test.com");
        await client.PostAsJsonAsync("/api/documents", NewDoc("Insurance", 10));
        var list = await client.GetFromJsonAsync<List<DocDto>>("/api/documents");
        Assert.Equal("Soon", list![0].Status);
    }

    [Fact]
    public async Task FreeTier_LimitedToTenDocuments()
    {
        var client = await AuthedClient("limit@test.com");
        for (int i = 0; i < 10; i++)
        {
            var ok = await client.PostAsJsonAsync("/api/documents", NewDoc($"Doc {i}"));
            ok.EnsureSuccessStatusCode();
        }
        var eleventh = await client.PostAsJsonAsync("/api/documents", NewDoc("One too many"));
        Assert.Equal(HttpStatusCode.PaymentRequired, eleventh.StatusCode);
    }

    [Fact]
    public async Task Update_ChangesDocument()
    {
        var client = await AuthedClient("upd@test.com");
        var created = await (await client.PostAsJsonAsync("/api/documents", NewDoc()))
            .Content.ReadFromJsonAsync<DocDto>();

        var res = await client.PutAsJsonAsync($"/api/documents/{created!.Id}", new
        {
            name = "Renewed passport",
            category = "Passport",
            number = "Y999",
            expiryDate = DateTime.UtcNow.AddDays(200),
            notes = "updated"
        });
        res.EnsureSuccessStatusCode();
        var updated = await res.Content.ReadFromJsonAsync<DocDto>();
        Assert.Equal("Renewed passport", updated!.Name);
    }

    [Fact]
    public async Task Delete_RemovesDocument()
    {
        var client = await AuthedClient("del@test.com");
        var created = await (await client.PostAsJsonAsync("/api/documents", NewDoc()))
            .Content.ReadFromJsonAsync<DocDto>();

        var del = await client.DeleteAsync($"/api/documents/{created!.Id}");
        Assert.Equal(HttpStatusCode.NoContent, del.StatusCode);

        var list = await client.GetFromJsonAsync<List<DocDto>>("/api/documents");
        Assert.Empty(list!);
    }

    [Fact]
    public async Task User_CannotSeeOthersDocuments()
    {
        var alice = await AuthedClient("alice@test.com");
        await alice.PostAsJsonAsync("/api/documents", NewDoc("Alice passport"));

        var bob = await AuthedClient("bob@test.com");
        var bobList = await bob.GetFromJsonAsync<List<DocDto>>("/api/documents");
        Assert.Empty(bobList!);
    }
}
