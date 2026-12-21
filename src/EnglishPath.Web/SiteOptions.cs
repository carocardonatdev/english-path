namespace EnglishPath.Web;

/// <summary>Bound from the <c>Site</c> section of appsettings.json.</summary>
public sealed class SiteOptions
{
    public string Name { get; set; } = "English Path";

    public string Description { get; set; } = "";

    /// <summary>When set, lesson pages link to their source file on GitHub.</summary>
    public string RepositoryUrl { get; set; } = "";

    /// <summary>Path the site is served under. Always <c>/</c> on Cloudflare.</summary>
    public string BasePath { get; set; } = "/";
}
