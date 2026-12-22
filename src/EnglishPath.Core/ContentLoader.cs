using System.Globalization;
using System.Text.RegularExpressions;

namespace EnglishPath.Core;

/// <summary>Thrown when content files are invalid. Lists every problem, not just the first one.</summary>
public sealed class ContentException(IReadOnlyList<string> errors)
    : Exception("Invalid content:" + Environment.NewLine + string.Join(Environment.NewLine, errors))
{
    public IReadOnlyList<string> Errors { get; } = errors;
}

/// <summary>Builds a <see cref="CourseCatalog"/> from the <c>content/</c> folder.</summary>
public static partial class ContentLoader
{
    public const string UnitFileName = "_unit.md";

    public static CourseCatalog Load(string contentPath)
    {
        var errors = new List<string>();
        var units = new List<Unit>();
        var lessons = new List<Lesson>();

        foreach (var folder in Folders(Path.Combine(contentPath, "units")))
        {
            var unit = ReadUnit(folder, errors);
            if (unit is null)
            {
                continue;
            }

            units.Add(unit);
            foreach (var file in Directory.EnumerateFiles(folder, "*.md").Order(StringComparer.Ordinal))
            {
                if (Path.GetFileName(file) != UnitFileName && ReadLesson(file, unit, errors) is { } lesson)
                {
                    lessons.Add(lesson);
                }
            }
        }

        var grammar = ReadPages(Path.Combine(contentPath, "grammar"), "grammar", errors, (slug, matter, name) =>
            new GrammarTopic(slug, matter.Get("title"), matter.Get("level"), matter.Get("summary"),
                Number(matter, "order", name, errors), matter.Body));
        var guides = ReadPages(Path.Combine(contentPath, "guides"), "guides", errors, (slug, matter, name) =>
            new Guide(slug, matter.Get("title"), matter.Get("summary"), Number(matter, "order", name, errors), matter.Body));

        var verbs = VerbLoader.Load(contentPath, errors);

        errors.AddRange(units.GroupBy(u => u.Number).Where(g => g.Count() > 1)
            .Select(g => $"units: number {g.Key} is used by {string.Join(" and ", g.Select(u => u.Slug))}"));
        errors.AddRange(lessons.GroupBy(l => (l.Unit, l.Number)).Where(g => g.Count() > 1)
            .Select(g => $"{g.Key.Unit.Slug}: lesson number {g.Key.Number} is used more than once"));
        var grammarSlugs = grammar.Select(g => g.Slug).ToHashSet();
        errors.AddRange(units.SelectMany(u => u.GrammarSlugs.Where(s => !grammarSlugs.Contains(s))
            .Select(s => $"units/{u.Slug}/{UnitFileName}: grammar page '{s}' does not exist")));

        return errors.Count == 0
            ? new CourseCatalog(units, lessons, grammar, guides, verbs)
            : throw new ContentException(errors);
    }

    public static bool IsValidSlug(string slug) => SlugPattern().IsMatch(slug);

    private static Unit? ReadUnit(string folder, List<string> errors)
    {
        var slug = Path.GetFileName(folder);
        var name = $"units/{slug}/{UnitFileName}";
        var file = Path.Combine(folder, UnitFileName);
        if (!File.Exists(file))
        {
            errors.Add($"{name}: missing. Every unit folder needs one");
            return null;
        }

        if (Read(file, name, errors) is not { } matter)
        {
            return null;
        }

        var before = errors.Count;
        CheckSlug(slug, name, errors);
        Require(matter, ["title", "level", "summary"], name, errors);
        var number = Number(matter, "number", name, errors);
        CheckWidgets(matter.Body, name, errors);
        return errors.Count == before
            ? new Unit(slug, number, matter.Get("title"), matter.Get("level"), matter.Get("summary"),
                matter.GetList("grammar"), matter.Body, Widgets.ParseVocabulary(matter.Body), matter.Get("icon"))
            : null;
    }

    private static Lesson? ReadLesson(string file, Unit unit, List<string> errors)
    {
        var slug = Path.GetFileNameWithoutExtension(file);
        var name = $"units/{unit.Slug}/{slug}.md";
        if (Read(file, name, errors) is not { } matter)
        {
            return null;
        }

        var before = errors.Count;
        CheckSlug(slug, name, errors);
        Require(matter, ["title", "summary"], name, errors);
        var number = Number(matter, "number", name, errors);
        var minutes = Number(matter, "minutes", name, errors);
        CheckWidgets(matter.Body, name, errors);
        return errors.Count == before
            ? new Lesson(slug, unit, number, matter.Get("title"), minutes, matter.Get("summary"), matter.Body)
            : null;
    }

    private static List<T> ReadPages<T>(string folder, string label, List<string> errors,
        Func<string, FrontMatter, string, T> create)
    {
        var pages = new List<T>();
        if (!Directory.Exists(folder))
        {
            return pages;
        }

        foreach (var file in Directory.EnumerateFiles(folder, "*.md").Order(StringComparer.Ordinal))
        {
            var slug = Path.GetFileNameWithoutExtension(file);
            var name = $"{label}/{slug}.md";
            if (Read(file, name, errors) is not { } matter)
            {
                continue;
            }

            var before = errors.Count;
            CheckSlug(slug, name, errors);
            Require(matter, ["title", "summary"], name, errors);
            CheckWidgets(matter.Body, name, errors);
            var page = create(slug, matter, name);
            if (errors.Count == before)
            {
                pages.Add(page);
            }
        }

        return pages;
    }

    private static IEnumerable<string> Folders(string path) =>
        Directory.Exists(path) ? Directory.EnumerateDirectories(path).Order(StringComparer.Ordinal) : [];

    private static FrontMatter? Read(string file, string name, List<string> errors)
    {
        try
        {
            return FrontMatter.Parse(File.ReadAllText(file));
        }
        catch (FormatException exception)
        {
            errors.Add($"{name}: {exception.Message}");
            return null;
        }
    }

    private static void CheckWidgets(string body, string name, List<string> errors)
    {
        foreach (var (type, text) in Widgets.Find(body))
        {
            errors.AddRange(Widgets.Validate(type, text).Select(problem => $"{name}: {type} block {problem}"));
        }
    }

    private static int Number(FrontMatter matter, string key, string name, List<string> errors)
    {
        if (int.TryParse(matter.Get(key), CultureInfo.InvariantCulture, out var value) && value >= 0)
        {
            return value;
        }

        errors.Add($"{name}: '{key}' must be a whole number");
        return 0;
    }

    private static void Require(FrontMatter matter, string[] keys, string name, List<string> errors) =>
        errors.AddRange(keys.Where(k => string.IsNullOrWhiteSpace(matter.Get(k))).Select(k => $"{name}: '{k}' is required"));

    private static void CheckSlug(string slug, string name, List<string> errors)
    {
        if (!IsValidSlug(slug))
        {
            errors.Add($"{name}: names may only use lowercase letters, digits and hyphens");
        }
    }

    [GeneratedRegex(@"\A[a-z0-9]+(-[a-z0-9]+)*\z")]
    private static partial Regex SlugPattern();
}
