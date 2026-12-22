namespace EnglishPath.Core;

/// <summary>Everything in <c>content/</c>, in course order. Immutable once loaded.</summary>
public sealed class CourseCatalog(
    IEnumerable<Unit> units,
    IEnumerable<Lesson> lessons,
    IEnumerable<GrammarTopic> grammar,
    IEnumerable<Guide> guides,
    IEnumerable<Verb>? verbs = null)
{
    public IReadOnlyList<Unit> Units { get; } = units.OrderBy(u => u.Number).ToArray();

    public IReadOnlyList<Lesson> Lessons { get; } = lessons.OrderBy(l => l.Unit.Number).ThenBy(l => l.Number).ToArray();

    public IReadOnlyList<GrammarTopic> Grammar { get; } =
        grammar.OrderBy(g => g.Order).ThenBy(g => g.Title, StringComparer.Ordinal).ToArray();

    public IReadOnlyList<Guide> Guides { get; } = guides.OrderBy(g => g.Order).ToArray();

    public IReadOnlyList<Verb> Verbs { get; } = verbs?.ToArray() ?? [];

    public Verb? FindVerb(string slug) => Verbs.FirstOrDefault(v => v.Slug == slug);

    public Unit? FindUnit(string slug) => Units.FirstOrDefault(u => u.Slug == slug);

    public Lesson? FindLesson(string unitSlug, string slug) =>
        Lessons.FirstOrDefault(l => l.Unit.Slug == unitSlug && l.Slug == slug);

    public IEnumerable<Lesson> InUnit(Unit unit) => Lessons.Where(l => l.Unit == unit);

    public GrammarTopic? FindGrammar(string slug) => Grammar.FirstOrDefault(g => g.Slug == slug);

    public Guide? FindGuide(string slug) => Guides.FirstOrDefault(g => g.Slug == slug);

    /// <summary>The lessons before and after this one in the whole course, crossing units.</summary>
    public (Lesson? Previous, Lesson? Next) Neighbours(Lesson lesson)
    {
        var index = Lessons.ToList().IndexOf(lesson);
        return (index > 0 ? Lessons[index - 1] : null, index + 1 < Lessons.Count ? Lessons[index + 1] : null);
    }
}
