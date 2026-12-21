namespace EnglishPath.Core;

/// <summary>A folder under <c>content/units/</c>, described by its <c>_unit.md</c> file.</summary>
public sealed record Unit(
    string Slug,
    int Number,
    string Title,
    string Level,
    string Summary,
    IReadOnlyList<string> GrammarSlugs,
    string Body,
    IReadOnlyList<VocabItem> Vocabulary,
    string Icon = "");

/// <summary>One Markdown file inside a unit folder.</summary>
public sealed record Lesson(string Slug, Unit Unit, int Number, string Title, int Minutes, string Summary, string Body)
{
    /// <summary>Stable identifier, also used in URLs and to store progress: <c>unit/lesson</c>.</summary>
    public string Id => $"{Unit.Slug}/{Slug}";
}

public sealed record GrammarTopic(string Slug, string Title, string Level, string Summary, int Order, string Body);

/// <summary>A page about the course itself, such as the syllabus or the list of resources.</summary>
public sealed record Guide(string Slug, string Title, string Summary, int Order, string Body);

public sealed record VocabItem(string Term, string Meaning, string Example);
