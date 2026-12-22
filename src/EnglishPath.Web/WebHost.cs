using EnglishPath.Core;
using EnglishPath.Web.Components;

namespace EnglishPath.Web;

/// <summary>Builds the web app. Shared by the normal run and the static export.</summary>
public static class WebHost
{
    public static WebApplication Build(string[] args, Action<WebApplicationBuilder>? configure = null)
    {
        var builder = WebApplication.CreateBuilder(args);
        var contentPath = ContentLocator.Find(builder.Environment.ContentRootPath);

        builder.Services.AddRazorComponents();
        builder.Services.Configure<SiteOptions>(builder.Configuration.GetSection("Site"));

        if (builder.Environment.IsDevelopment())
        {
            // Re-read the files on every request: save a lesson, refresh, see it.
            builder.Services.AddScoped(_ => ContentLoader.Load(contentPath));
        }
        else
        {
            builder.Services.AddSingleton(ContentLoader.Load(contentPath));
        }

        configure?.Invoke(builder);

        var app = builder.Build();
        app.UseStatusCodePagesWithReExecute("/not-found", createScopeForStatusCodePages: true);
        app.UseStaticFiles();
        app.UseRouting();
        app.UseAntiforgery();

        // The browser uses these to find the next lesson and to build the flashcards.
        app.MapGet("/course.json", (CourseCatalog catalog) => catalog.Lessons.Select(l => new
        {
            l.Id,
            l.Title,
            l.Minutes,
            Url = $"units/{l.Id}/",
            Unit = l.Unit.Slug,
            UnitNumber = l.Unit.Number,
            UnitTitle = l.Unit.Title
        }));
        app.MapGet("/vocab.json", (CourseCatalog catalog) => catalog.Units.SelectMany(u => u.Vocabulary.Select(v => new
        {
            v.Term,
            v.Meaning,
            v.Example,
            Unit = u.Slug,
            UnitNumber = u.Number
        })));
        app.MapGet("/verbs.json", (CourseCatalog catalog) => catalog.Verbs.Select(v => new
        {
            v.Base,
            v.Past,
            v.Participle,
            v.Meaning,
            v.Slug,
            v.Memory,
            Regular = v.IsRegular
        }));
        app.MapRazorComponents<App>();

        return app;
    }
}
